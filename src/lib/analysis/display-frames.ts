/**
 * Which landmarks to draw. A far read keeps a display copy taken before pan blanking, because a zoom-in looks like a pan to the
 * blanking check even though the batter was read cleanly. Everything that measures (scores, contact, shot, view, bat) keeps
 * using `frames`. A clip with no display copy, or one that is out of step, draws from `frames` as before. Never invents joints.
 */
export function displayFramesOf<T>(data: { frames: T[]; display?: T[] | null }): T[] {
  return data.display && data.display.length === data.frames.length ? data.display : data.frames;
}
