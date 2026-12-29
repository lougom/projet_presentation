/**
 * Clock port.
 * `Date` is only read here (a test checks it, see architecture.test.js).
 * Game logic receives a `now` function (returns a Date) as a parameter,
 * so tests can pass a fixed date.
 */

/** The real clock, used by default at the edges of the app. */
export const systemClock = () => new Date();

/** Current time in milliseconds since 1970. */
export const systemNowMs = () => Date.now();

/** Today's date as YYYY-MM-DD (UTC). */
export const todayISO = (now = systemClock) => now().toISOString().split('T')[0];
