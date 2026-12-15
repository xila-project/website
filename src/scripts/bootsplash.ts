/*
 * The boot animation of Xila for the web (decision record 0027): a port of
 * the `timeline` module of `libraries/bootsplash/src/lib.rs` in the Core
 * repository, with the same constants and the same integer arithmetic.
 *
 * Core repeats the ripple until the boot ends. The web port plays the intro
 * and one pulse of each arm, then stops at `END`.
 */

/** Fixed-point unit for progress values. */
export const ONE = 1024;
export const SQUARE_FADE = 240;
export const ARM_DELAY = 150;
export const ARM_STAGGER = 100;
export const ARM_DURATION = 450;
export const INTRO = ARM_DELAY + 3 * ARM_STAGGER + ARM_DURATION;
export const PERIOD = 1600;
export const PULSE = PERIOD / 2;
/** Opacity of an arm at the top of its pulse. */
export const PULSE_OPACITY = 180;
/** The last arm ends its pulse: 2900 milliseconds. */
export const END = INTRO + (3 * PERIOD) / 4 + PULSE;

/**
 * Clockwise rank of each arm in the order of the paths of the brand symbol
 * (bottom right, top right, top left, bottom left). Core lists the same
 * ranks in its own order (top left, bottom left, bottom right, top right).
 */
export const CLOCKWISE_RANK = [2, 1, 0, 3] as const;

/** Outward direction of each arm, in the same order. */
export const DIRECTION = [
  [1, 1],
  [1, -1],
  [-1, -1],
  [-1, 1],
] as const;

export interface ArmState {
  /** Outward offset in pixels. */
  offset: number;
  /** Opacity from 0 to 255. */
  opacity: number;
}

export const REST: ArmState = { offset: 0, opacity: 255 };

/** Integer division that truncates toward zero, as in Rust. */
const divide = (dividend: number, divisor: number) =>
  Math.trunc(dividend / divisor);

function progress(time: number, start: number, duration: number) {
  return Math.min(ONE, Math.max(0, divide((time - start) * ONE, duration)));
}

function easeOutCubic(value: number) {
  const remaining = ONE - value;
  return ONE - divide(divide(remaining * remaining, ONE) * remaining, ONE);
}

/** Smooth 0 to 1 to 0 bump with zero slope at both ends. */
function bump(value: number) {
  const parabola = divide(4 * value * (ONE - value), ONE);
  return divide(parabola * parabola, ONE);
}

export function squareOpacity(time: number) {
  return divide(progress(time, 0, SQUARE_FADE) * 255, ONE);
}

/**
 * State of the arm of clockwise rank `rank`, `time` milliseconds after the
 * start, for a symbol of `size` pixels.
 */
export function armState(rank: number, time: number, size: number): ArmState {
  if (time < INTRO) {
    const start = ARM_DELAY + rank * ARM_STAGGER;
    const eased = easeOutCubic(progress(time, start, ARM_DURATION));
    return {
      offset: divide((ONE - eased) * divide(size, 5), ONE),
      opacity: divide(eased * 255, ONE),
    };
  }
  const phase = time - INTRO - divide(rank * PERIOD, 4);
  if (phase < 0 || phase >= PULSE) return REST;
  const amount = bump(divide(phase * ONE, PULSE));
  return {
    offset: divide(amount * Math.max(1, divide(size, 20)), ONE),
    opacity: 255 - divide(amount * (255 - PULSE_OPACITY), ONE),
  };
}
