/**
 * Audio port.
 * `new Audio` is only called here (a test checks it, see architecture.test.js).
 *
 * Contract: `createAudio(src)` returns an audio element, i.e. an object with
 *   volume (number 0..1), src (string), play() (returns a promise, or nothing), pause(),
 *   addEventListener(type, listener)
 * like the browser's HTMLAudioElement, so tests can pass a fake that records what is played.
 * Browsers refuse to play before the user interacted with the page: play() may reject,
 * and the game must keep going (see safePlay).
 */

/** The real audio, used by default at the edges of the app. */
export const systemCreateAudio = (src) => new Audio(src);

/** Start an audio and never throw: a refusal (autoplay rules, missing file) goes to `onError`. */
export const safePlay = (audio, onError = () => {}) => {
    try {
        const result = audio.play();
        if (result && typeof result.catch === 'function') result.catch(onError);
    } catch (error) {
        onError(error);
    }
};
