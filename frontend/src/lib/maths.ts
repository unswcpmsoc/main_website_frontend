// Small helpers that the moving pictures share.

/** A whole turn, in radians. */
export const TAU = Math.PI * 2;

/** The longest step of time that is drawn at once, in seconds, so that nothing leaps after a pause. */
export const MAX_STEP = 0.05;

export const clamp = (x: number, min = 0, max = 1) => Math.max(min, Math.min(max, x));
/** The number that lies the share t of the way from a to b. */
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** From 0 to 1 with a soft start and a soft stop. */
export const easeInOut = (t: number) => t * t * (3 - 2 * t);
/** How much of the way to its goal something goes within dt seconds: fast at first, then slower. The same at any frame rate. */
export const catchUp = (dt: number, rate: number) => 1 - Math.exp(-dt * rate);
