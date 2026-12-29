/**
 * Persistence of everything the app saves besides the skills themselves
 * (see skillStorage.js): current profile, profile names, parent status,
 * cosmetics and the phantom cooldown.
 * Every storage key and every stored format lives here. All functions take the storage as
 * their first parameter (see the contract in storage.js), none reads localStorage directly.
 */
import { getStorageKey, LEGACY_STORAGE_KEY } from "./skillStorage";
import { readJSON, writeJSON } from "./storage";

export const KEYS = {
  currentProfile: "currentProfile_v1",
  profileNames: "heroProfileNames_v1",
  parentStatus: "heroParentStatus_v1",
  phantomLastSpawn: "phantomEvent_lastSpawn_v1",
  language: "language_v1",
};
export const borderEffectKey = (profileId) => `borderEffect_p${profileId}`;
export const borderColorKey = (profileId) => `borderColor_p${profileId}`;

export const DEFAULT_BORDER = "solid";
export const DEFAULT_BORDER_COLOR = "#FFD700";

export const defaultProfileNames = () => ({
  1: "Player 1",
  2: "Player 2",
  3: "Player 3",
});
export const defaultParentStatus = () => ({ 1: false, 2: false, 3: false });

/** Current profile id, 1 when nothing (or something unreadable) is saved. */
export const loadCurrentProfile = (storage) => {
  const id = parseInt(storage.getItem(KEYS.currentProfile), 10);
  return Number.isInteger(id) && id > 0 ? id : 1;
};

export const loadProfileNames = (storage) =>
  readJSON(storage, KEYS.profileNames, null) ?? defaultProfileNames();
export const loadParentStatus = (storage) =>
  readJSON(storage, KEYS.parentStatus, null) ?? defaultParentStatus();

/** Save the state of the current profile and the data shared by all profiles. */
export const saveGameState = (
  storage,
  { profileId, skills, theme, stats, profileNames, parentStatus },
) => {
  writeJSON(storage, getStorageKey(profileId), { skills, theme, stats });
  storage.setItem(KEYS.currentProfile, String(profileId));
  writeJSON(storage, KEYS.profileNames, profileNames);
  writeJSON(storage, KEYS.parentStatus, parentStatus);
};

/** Forget the progress of a profile, un-verify its parent and give its name back. */
export const resetProfile = (storage, profileId) => {
  storage.removeItem(getStorageKey(profileId));
  if (profileId === 1) storage.removeItem(LEGACY_STORAGE_KEY);

  writeJSON(storage, KEYS.parentStatus, {
    ...loadParentStatus(storage),
    [profileId]: false,
  });
  writeJSON(storage, KEYS.profileNames, {
    ...loadProfileNames(storage),
    [profileId]: `Player ${profileId}`,
  });
};

export const loadCosmetics = (storage, profileId) => ({
  border: storage.getItem(borderEffectKey(profileId)) || DEFAULT_BORDER,
  color: storage.getItem(borderColorKey(profileId)) || DEFAULT_BORDER_COLOR,
});

export const saveCosmetics = (storage, profileId, { border, color }) => {
  storage.setItem(borderEffectKey(profileId), border);
  storage.setItem(borderColorKey(profileId), color);
};

/** When the last phantom appeared, in ms since 1970 (0 if never). */
export const loadPhantomLastSpawn = (storage) =>
  parseInt(storage.getItem(KEYS.phantomLastSpawn) || "0", 10) || 0;
export const savePhantomLastSpawn = (storage, timeMs) =>
  storage.setItem(KEYS.phantomLastSpawn, String(timeMs));

/** Language chosen in the language menu (a code such as "fr"), or null when it was never chosen. */
export const loadLanguage = (storage) => storage.getItem(KEYS.language);
export const saveLanguage = (storage, code) =>
  storage.setItem(KEYS.language, code);
