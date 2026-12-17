/**
 * One framing prompt at a time, from the live pose or the key frame of an upload.
 * The size cuts are the same ones the score already uses: under 25% of the picture is too far
 * to read, and under 36% is still not a close enough net shot.
 */
import { FAR_SMALL_PLAYER_PX, detectView, playerSize, wholeBodyVisible, type Landmark, type View } from '@/lib/analysis/pose-metrics';

export const FRAMING_MIN = 0.25;
export const FRAMING_CLOSE = 0.36;

export function framingPrompt(lm: Landmark[] | null | undefined, chosen: View): string | null {
  if (!lm || !wholeBodyVisible(lm)) return 'Move so your whole body is in view';
  const size = playerSize(lm);
  if (size < FRAMING_CLOSE) return 'Step closer';
  // One live frame is enough. The clip check wants three so a single odd frame cannot switch the score.
  const detected = detectView([lm, lm, lm], 1000, 1000);
  if (detected.confident && detected.view !== chosen) {
    return chosen === 'side' ? 'Turn the phone sideways' : 'Face the camera';
  }
  return null;
}

/** Under this many pixels tall in the source, the batter is too small for every number to be trusted */
export const SMALL_PLAYER_PX = FAR_SMALL_PLAYER_PX;

/** The far-clip filming tip, always under this label */
export const RECOMMENDED_LABEL = 'Recommended settings';
export const FAR_ADVICE = `${RECOMMENDED_LABEL}: 4K at 60 fps, keep the whole player in frame.`;
export const SMALL_START_MESSAGE = 'The batter is very small at the start of this clip, so that part is not scored.';
export const SMALL_PLAYER_MESSAGE = 'The batter is very small in this clip, so some numbers are shown as ranges or left out.';

/**
 * For a clip filmed from far away the share of the frame is the wrong test: a batter 11% of a 4K picture is
 * still 300 pixels tall. This judges the player's height in source pixels, and says what to do about it.
 */
export function farClipNotice(clip: { playerPx: number; videoHeightPx: number; fps: number }): { tooSmall: boolean; advice: string | null } {
  const tooSmall = clip.playerPx > 0 && clip.playerPx < SMALL_PLAYER_PX;
  const lowQuality = Math.max(clip.videoHeightPx, 0) < 1080 || clip.fps < 50;
  const small = clip.playerPx > 0 && clip.playerPx < 400;
  return { tooSmall, advice: small && lowQuality ? FAR_ADVICE : null };
}
