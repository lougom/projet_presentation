import React, { useEffect } from 'react';
import App from './App.jsx';
import LoadingScreen from './components/ui/LoadingScreen';
import { useAssetPreload } from './hooks/useAssetPreload';
import { collectAssetUrls } from './utils/preloader';
import { markStartup } from './utils/startupMetrics';
import {
    BASE_ASSETS, FRIENDLY_MOBS, HOSTILE_MOBS, BOSS_MOBS, MINIBOSS_MOBS,
    CHEST_BLOCKS, DIFFICULTY_IMAGES, THEMES_LIST,
} from './constants/gameData';

// Computed once: the images the game shows right after start (mobs, items, badges, themes, difficulty icons).
const PRELOAD_URLS = collectAssetUrls(
    BASE_ASSETS, FRIENDLY_MOBS, HOSTILE_MOBS, BOSS_MOBS, MINIBOSS_MOBS,
    CHEST_BLOCKS, DIFFICULTY_IMAGES, THEMES_LIST,
);

const Mounted = () => {
    useEffect(() => {
        markStartup('appMounted');
    }, []);
    return <App />;
};

/** Shows the loading screen until the assets are preloaded, then the game. */
const AppLoader = () => {
    const { percent, done, total, ready } = useAssetPreload(PRELOAD_URLS);
    return ready ? <Mounted /> : <LoadingScreen percent={percent} done={done} total={total} />;
};

export default AppLoader;
