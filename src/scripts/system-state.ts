/** The time of one step, in milliseconds. */
export const STEP_TIME = 1900;
/** The share of a step in which the signal moves along its route. */
export const TRAVEL = 0.45;

type Sequence = { steps: readonly unknown[] };

export function stepCount(acts: readonly Sequence[]) {
  return acts.reduce((sum, act) => sum + act.steps.length, 0);
}

/** The sequence, the step and the progress in the step at a position in steps. */
export function locate(acts: readonly Sequence[], position: number) {
  let rest = Math.max(0, position);
  for (const [act, { steps }] of acts.entries()) {
    if (rest < steps.length)
      return { act, step: Math.floor(rest), progress: rest % 1 };
    rest -= steps.length;
  }
  const act = acts.length - 1;
  return { act, step: acts[act].steps.length - 1, progress: 1 };
}

/** The part of the route that the signal covers: slow at both ends. */
export function ease(share: number) {
  return share < 0.5 ? 4 * share ** 3 : 1 - (2 - 2 * share) ** 3 / 2;
}
