import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
    BASE_ASSETS, FRIENDLY_MOBS, HOSTILE_MOBS, BOSS_MOBS, MINIBOSS_MOBS,
    CHEST_BLOCKS, DIFFICULTY_IMAGES, THEMES_LIST, SPELLING_ITEMS, WRITING_WORD_INDEX,
} from './gameData';
import { collectAssetUrls } from '../utils/preloader';

// Guards the GIF -> WebP migration: a path in the code must point to a file in public/.
describe('assets referenced by the game', () => {
    const urls = collectAssetUrls(
        BASE_ASSETS, FRIENDLY_MOBS, HOSTILE_MOBS, BOSS_MOBS, MINIBOSS_MOBS,
        CHEST_BLOCKS, DIFFICULTY_IMAGES, THEMES_LIST, SPELLING_ITEMS, WRITING_WORD_INDEX,
        // writing items store the path under "imagePath"; collectAssetUrls walks every value
    );

    it('finds a reasonable number of assets to preload', () => {
        expect(urls.length).toBeGreaterThan(50);
    });

    it('has no animated GIF left (they were converted to WebP)', () => {
        expect(urls.filter((u) => u.endsWith('.gif'))).toEqual([]);
    });

    it('points only to files that exist in public/', () => {
        const missing = urls.filter((u) => !existsSync(resolve(fileURLToPath(new URL('.', import.meta.url)), '../../public', u)));
        expect(missing).toEqual([]);
    });
});
