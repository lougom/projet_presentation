/**
 * Startup metrics.
 * Records when each phase of the start-up happens, in ms since the page navigation started
 * (performance.now() is already relative to that moment). Values are exposed on
 * `window.__startupMetrics` so a script (scripts/measure-startup.mjs) can read them,
 * and printed once in the console.
 *
 * Phases, in order:
 *  - scriptStart    : main.jsx started executing (JS downloaded and parsed)
 *  - loadingShown   : the loading screen is on screen
 *  - assetsLoaded   : every preloaded asset finished loading (see preloader.js)
 *  - appMounted     : the real game screen is rendered, the player can interact
 */

const metrics = {};

export const markStartup = (phase, now = () => performance.now()) => {
    if (metrics[phase] === undefined) {
        metrics[phase] = Math.round(now());
    }
    if (typeof window !== 'undefined') {
        window.__startupMetrics = { ...metrics };
    }
    return metrics[phase];
};

export const getStartupMetrics = () => ({ ...metrics });

export const resetStartupMetrics = () => {
    Object.keys(metrics).forEach((key) => delete metrics[key]);
};

export const PHASES = ['scriptStart', 'loadingShown', 'assetsLoaded', 'appMounted'];
