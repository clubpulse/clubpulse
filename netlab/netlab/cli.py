"""netlab analyse | calibrate | synth | serve"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

from . import calibrate as cal_mod
from .config import DEFAULT_POINT_ORDER
from .pipeline import analyse_clip, first_frame, make_detector, summary_text, write_outputs


def _parse_points(text: str) -> list[tuple[float, float]]:
    try:
        return [tuple(float(v) for v in pair.split(",")) for pair in text.split(";") if pair.strip()]  # type: ignore[misc]
    except ValueError as e:
        raise SystemExit("--points must look like 'x,y;x,y;x,y;x,y'") from e


def _xyz(text: str, flag: str) -> list[float]:
    parts = [p.strip() for p in text.split(",")]
    if len(parts) != 3:
        raise SystemExit(f"{flag} must look like 'x,y,z' in metres")
    try:
        return [float(v) for v in parts]
    except ValueError as e:
        raise SystemExit(f"{flag} must look like 'x,y,z' in metres") from e


def cmd_calibrate(a: argparse.Namespace) -> int:
    import cv2

    img = cv2.imread(a.frame)
    if img is None:
        print(f"Could not open {a.frame}", file=sys.stderr)
        return 2
    h, w = img.shape[:2]
    names = a.names.split(",") if a.names else DEFAULT_POINT_ORDER
    try:
        pts = _parse_points(a.points) if a.points else cal_mod.pick_points(a.frame, names)
        cal = cal_mod.calibrate(pts, cal_mod.world_for(names), (w, h))
    except cal_mod.CalibrationError as e:
        print(f"Calibration rejected: {e}", file=sys.stderr)
        return 1
    if a.camera_position or a.camera_target:
        if not (a.camera_position and a.camera_target and a.focal_px):
            print("error: camera pose needs --camera-position, --camera-target and --focal-px together", file=sys.stderr)
            return 2
        from .synth import Camera, camera_to_mapping

        cam = Camera.look_at(_xyz(a.camera_position, "--camera-position"), _xyz(a.camera_target, "--camera-target"), a.focal_px, (w, h))
        cal.camera = camera_to_mapping(cam, a.camera_end)
        cal.camera_end = a.camera_end
    cal_mod.save(cal, a.out)
    for msg in cal.warnings:
        print(f"warning: {msg}", file=sys.stderr)
    print(f"Saved {a.out}" + ("" if cal.rms_m is None else f" (check: {cal.rms_m * 100:.0f} cm average on the pitch)"))
    return 0


def cmd_analyse(a: argparse.Namespace) -> int:
    from .tuning import load_tuning

    try:
        cal = cal_mod.load(a.calib)
        tuning = load_tuning(a.tune) if a.tune else None
        detector = make_detector(a.detector, a.weights, tuple(int(c) for c in a.classes.split(",")) if a.classes else None)
        handedness = a.handedness or ("LHB" if a.left_handed else None)
        result = analyse_clip(
            a.clip, cal, a.fps, detector, left_handed=a.left_handed, bowler_kind=a.bowler, index=a.index,
            handedness=handedness, camera_end=a.camera_end, tuning=tuning, detector_name=a.detector,
        )
    except (cal_mod.CalibrationError, RuntimeError, ValueError, OSError) as e:
        print(f"error: {e}", file=sys.stderr)
        return 2
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    frame0 = first_frame(a.clip, out / "frame0.png")
    write_outputs(result, out, frame0)
    for msg in result.warnings:
        print(f"warning: {msg}", file=sys.stderr)
    d = result.story.delivery
    print(summary_text(result))
    if a.json:
        print(result.story.model_dump_json(indent=2))
    if d.pace_kmh is None and d.pitch_point_m is None:
        return 1
    return 0


def cmd_synth(a: argparse.Namespace) -> int:
    from . import synth

    end = a.camera_end or "behind_bowler"
    cam = synth.behind_batter_camera() if end == "behind_batter" else synth.behind_bowler_camera()
    d = synth.Delivery(bounce_xy=(a.x, a.y), horizontal_speed_ms=a.kmh / 3.6)
    flight = synth.simulate(d, a.fps)
    synth.render_clip(a.out, cam, flight, a.fps)
    names = DEFAULT_POINT_ORDER + ["striker_stumps", "bowler_stumps"]
    px, world = synth.calibration_points(cam, names)
    cal = cal_mod.calibrate(px, world, cam.size)
    cal.camera = synth.camera_to_mapping(cam, end)
    cal.camera_end = end
    calib_path = Path(a.out).with_suffix(".calib.json")
    cal_mod.save(cal, calib_path)
    print(f"Wrote {a.out} and {calib_path}. True bounce ({a.x}, {a.y}) m, release speed {flight.release_speed_kmh:.0f} km/h, "
          f"average speed to bounce {flight.mean_speed_kmh:.0f} km/h.")
    return 0


def cmd_tune(a: argparse.Namespace) -> int:
    from .tuning import write_template

    write_template(a.out)
    print(f"Wrote {a.out}. Edit the numbers for this net, then pass the file to netlab analyse --tune.")
    return 0


def cmd_serve(a: argparse.Namespace) -> int:
    import uvicorn

    uvicorn.run("netlab.api:app", host="127.0.0.1", port=a.port)  # local only, on purpose
    return 0


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(prog="netlab", description="SHIFTUP Net Lab prototype (internal testing only).")
    sub = p.add_subparsers(dest="cmd", required=True)

    c = sub.add_parser("calibrate", help="mark the pitch corners on one frame and save a calibration")
    c.add_argument("frame", help="a frame (png/jpg) from the clip")
    c.add_argument("--out", default="calib.json")
    c.add_argument("--points", help="pixels 'x,y;x,y;...' in the point order, instead of clicking")
    c.add_argument("--names", help=f"comma list; default {','.join(DEFAULT_POINT_ORDER)}. Add striker_stumps,bowler_stumps for an error check")
    c.add_argument("--camera-end", choices=["behind_bowler", "behind_batter"], default="behind_bowler")
    c.add_argument("--camera-position", help="camera position in pitch metres, 'x,y,z'")
    c.add_argument("--camera-target", help="point the camera looks at, 'x,y,z' in pitch metres")
    c.add_argument("--focal-px", type=float, help="focal length in pixels, with --camera-position")
    c.set_defaults(fn=cmd_calibrate)

    an = sub.add_parser("analyse", help="analyse one delivery clip")
    an.add_argument("clip")
    an.add_argument("--calib", required=True)
    an.add_argument("--fps", type=float, help="the fps the clip was FILMED at. Optional: read from the file if left out, but slow-mo files can report the wrong rate")
    an.add_argument("--out", default="out")
    an.add_argument("--detector", choices=["yolo", "rtmdet", "blob", "bright"], default="yolo")
    an.add_argument("--weights", help="YOLO weights (default yolov8n.pt)")
    an.add_argument("--classes", help="YOLO class ids, e.g. 0 for our fine-tuned 'ball' (default 32, COCO sports ball)")
    an.add_argument("--left-handed", action="store_true", help="the batter is left-handed (flips the line bands and the wagon wheel)")
    an.add_argument("--handedness", choices=["RHB", "LHB"], help="batter handedness. Overrides --left-handed. Default RHB")
    an.add_argument("--camera-end", choices=["behind_bowler", "behind_batter"], help="which end the phone is at. Default: the calibration file, or behind the bowler")
    an.add_argument("--tune", help="tuning JSON from `netlab tune --init` for this net's bands, pace, strike window and simulated ground")
    an.add_argument("--bowler", choices=["pace", "spin"], default="pace")
    an.add_argument("--index", type=int, default=0, help="ball number in the session")
    an.add_argument("--json", action="store_true", help="print the full story JSON as well as the summary")
    an.set_defaults(fn=cmd_analyse)

    s = sub.add_parser("synth", help="make a synthetic test clip and its calibration")
    s.add_argument("out", help="output .avi path")
    s.add_argument("--x", type=float, default=0.12)
    s.add_argument("--y", type=float, default=6.4)
    s.add_argument("--kmh", type=float, default=122.0, help="horizontal speed to the bounce")
    s.add_argument("--fps", type=float, default=240.0)
    s.add_argument("--camera-end", choices=["behind_bowler", "behind_batter"], default="behind_bowler")
    s.set_defaults(fn=cmd_synth)

    t = sub.add_parser("tune", help="write a tuning file for a real net (no clip is read)")
    t.add_argument("--init", action="store_true", help="write the template")
    t.add_argument("--out", default="tuning.json")
    t.set_defaults(fn=cmd_tune)

    v = sub.add_parser("serve", help="run the local API on 127.0.0.1")
    v.add_argument("--port", type=int, default=8765)
    v.set_defaults(fn=cmd_serve)

    args = p.parse_args(argv)
    return int(args.fn(args))


if __name__ == "__main__":
    raise SystemExit(main())
