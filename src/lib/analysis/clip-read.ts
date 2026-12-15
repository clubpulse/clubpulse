// How much of an uploaded clip the technique screen reads.
// A single clip is the first three minutes. A bulk session is advertised as up to 18 balls, so it is
// read for a minute a ball. Anything past that window is not marked, and the screen says so.

/** Balls a bulk film is advertised to mark. */
export const BULK_BALL_LIMIT = 18;

/** A single uploaded clip is read from the start up to this long. */
export const SINGLE_CLIP_READ_MS = 180_000;

/** One minute a ball, so 18 balls fit in the bulk read. */
export const BULK_READ_MS = BULK_BALL_LIMIT * 60_000;

const FRAME_STEP_SEC = 1 / 30;
const SINGLE_SEEK_FRAMES = 2400;
/** Bulk seeking stays near ten frames a second so a longer session does not skip whole deliveries. */
const BULK_SEEK_FPS = 10;

export function readWindowMs(bulk: boolean): number {
  return bulk ? BULK_READ_MS : SINGLE_CLIP_READ_MS;
}

/** True when the file continues past the moment we stopped reading. */
export function videoWasCut(durationSec: number, readUntilSec: number): boolean {
  return Number.isFinite(durationSec) && durationSec > readUntilSec + 0.25;
}

/** Step between frames when a clip is read by seeking. Never wider than a thirtieth of a second for a short clip. */
export function seekStepSeconds(endSec: number, bulk: boolean): number {
  const budget = bulk ? Math.max(SINGLE_SEEK_FRAMES, Math.ceil(endSec * BULK_SEEK_FPS)) : SINGLE_SEEK_FRAMES;
  if (!(endSec > 0) || !Number.isFinite(endSec)) return FRAME_STEP_SEC;
  return Math.max(FRAME_STEP_SEC, endSec / budget);
}

/** What to tell the player when the read stopped early or found more balls than we mark. */
export function clipReadNotice(input: { bulk: boolean; cutShort: boolean; ballsFound: number }): string | null {
  const minutes = Math.round(readWindowMs(input.bulk) / 60_000);
  if (input.cutShort && input.ballsFound > BULK_BALL_LIMIT) {
    return `Only the first ${minutes} minutes were read, and that part had more than ${BULK_BALL_LIMIT} balls. The first ${BULK_BALL_LIMIT} are marked.`;
  }
  if (input.ballsFound > BULK_BALL_LIMIT) {
    return `That clip had more than ${BULK_BALL_LIMIT} balls. The first ${BULK_BALL_LIMIT} are marked.`;
  }
  if (input.cutShort) {
    return input.bulk
      ? `Only the first ${minutes} minutes of this session were read, so later balls were not marked. Bulk film covers up to ${BULK_BALL_LIMIT} balls. Upload the rest as another video.`
      : `Only the first ${minutes} minutes of that video were read. The rest was not analysed.`;
  }
  return null;
}
