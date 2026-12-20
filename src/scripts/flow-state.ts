// Rules of the flow player that do not need a document. The player in
// flow-player.ts applies them to the elements, and tests/flow-state.test.mjs
// checks them.
export type ItemState = "active" | "done" | "pending";

export const STEP_DELAY = 5000;

/** Moves to a step and wraps at both ends of the operation. */
export function wrapStep(index: number, count: number) {
  return (index + count) % count;
}

/**
 * A block (`stop`) is active when it is the target of the current step.
 * An arrow (`edge`) is active when it carries the current step. Earlier items
 * are done and later items are pending.
 */
export function itemState(
  { stop, edge }: { stop?: string; edge?: string },
  current: number,
  target: string | undefined,
): ItemState {
  if (stop === target || Number(edge) === current) return "active";
  return Number(stop ?? edge) < current ? "done" : "pending";
}

/** The playback advances only while the figure is on screen and in use. */
export function advances(state: {
  playing: boolean;
  visible: boolean;
  hidden: boolean;
}) {
  return state.playing && state.visible && !state.hidden;
}

/** Reduced motion never starts the playback. */
export function togglePlaying(playing: boolean, reducedMotion: boolean) {
  return !playing && !reducedMotion;
}
