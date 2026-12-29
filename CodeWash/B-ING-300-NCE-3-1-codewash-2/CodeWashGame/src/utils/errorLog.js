/**
 * Error log: keeps the last errors and warnings of the session, so a bug report can include them.
 * `installErrorLog` is called once at start-up (main.jsx). It records console.error, console.warn,
 * uncaught errors and unhandled promise rejections, and still lets them reach the console.
 */
import { systemClock } from "./clock";

export const DEFAULT_LOG_LIMIT = 200;

/** Any logged value as readable text. An Error keeps its stack. */
export const formatLogValue = (value) => {
  if (value instanceof Error)
    return value.stack || `${value.name}: ${value.message}`;
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return String(value); // circular object
  }
};

/** A log that keeps only the `limit` most recent entries. */
export const createErrorLog = ({
  limit = DEFAULT_LOG_LIMIT,
  now = systemClock,
} = {}) => {
  const entries = [];
  return {
    add(level, values) {
      entries.push({
        time: now().toISOString(),
        level,
        message: values.map(formatLogValue).join(" "),
      });
      if (entries.length > limit) entries.shift();
    },
    entries: () => entries.map((entry) => ({ ...entry })),
  };
};

/**
 * Starts recording into `log`. `target` receives the `error` and `unhandledrejection` events
 * (the window, in the app). Returns a function that stops recording and puts the console back.
 */
export const installErrorLog = (
  log,
  { target = globalThis, logger = globalThis.console } = {},
) => {
  const originals = { error: logger.error, warn: logger.warn };
  for (const level of Object.keys(originals)) {
    logger[level] = (...values) => {
      log.add(level, values);
      originals[level].apply(logger, values);
    };
  }
  const onError = (event) =>
    log.add("uncaught", [event.error ?? event.message]);
  const onRejection = (event) => log.add("unhandled rejection", [event.reason]);
  target.addEventListener("error", onError);
  target.addEventListener("unhandledrejection", onRejection);

  return () => {
    Object.assign(logger, originals);
    target.removeEventListener("error", onError);
    target.removeEventListener("unhandledrejection", onRejection);
  };
};

/** The log of the running game. */
export const appErrorLog = createErrorLog();
