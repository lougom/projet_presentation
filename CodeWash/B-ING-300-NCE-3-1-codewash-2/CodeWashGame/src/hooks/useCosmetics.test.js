// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { renderHook, act, cleanup } from '@testing-library/react';
import { useCosmetics } from './useCosmetics';
import { borderEffectKey, borderColorKey } from '../utils/persistence';
import { createMemoryStorage } from '../test/helpers';

// Characterization tests: they pin how the border cosmetics are loaded and saved today (useCosmetics.js).

afterEach(cleanup);

const mount = (initial = {}, profileId = 1) => {
    const storage = createMemoryStorage(initial);
    const hook = renderHook(({ profile }) => useCosmetics(profile, { storage }), { initialProps: { profile: profileId } });
    return { storage, hook, get state() { return hook.result.current; } };
};

describe('useCosmetics', () => {
    it('with nothing saved: a solid gold border, saved right away', () => {
        const c = mount();
        expect(c.state.selectedBorder).toBe('solid');
        expect(c.state.borderColor).toBe('#FFD700');
        expect(c.storage.dump()).toEqual({ [borderEffectKey(1)]: 'solid', [borderColorKey(1)]: '#FFD700' });
    });

    it('loads the border saved for the profile', () => {
        const c = mount({ [borderEffectKey(2)]: 'rainbow', [borderColorKey(2)]: '#00FF00' }, 2);
        expect(c.state.selectedBorder).toBe('rainbow');
        expect(c.state.borderColor).toBe('#00FF00');
    });

    it('saves every change under the keys of the profile', () => {
        const c = mount();
        act(() => c.state.setSelectedBorder('glow'));
        act(() => c.state.setBorderColor('#123456'));

        expect(c.storage.getItem(borderEffectKey(1))).toBe('glow');
        expect(c.storage.getItem(borderColorKey(1))).toBe('#123456');
    });

    it('KNOWN ISSUE: on a profile switch the border is not reloaded, it is saved into the new profile', () => {
        // Current behaviour, already there in App.jsx before the split. Kept on purpose:
        // fixing it must be a visible change of this test.
        const c = mount({ [borderEffectKey(1)]: 'glow', [borderEffectKey(2)]: 'rainbow' }, 1);

        c.hook.rerender({ profile: 2 });

        expect(c.state.selectedBorder).toBe('glow');
        expect(c.storage.getItem(borderEffectKey(2))).toBe('glow'); // was 'rainbow'
    });
});
