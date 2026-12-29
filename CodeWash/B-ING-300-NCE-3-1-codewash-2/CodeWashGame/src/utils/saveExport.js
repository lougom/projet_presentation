/**
 * Copy of the saved game, for the bug report.
 * The keys come from persistence.js and skillStorage.js, the only files that name them,
 * so a key added there is exported without touching this file.
 */
import {
  KEYS,
  borderColorKey,
  borderEffectKey,
  defaultProfileNames,
} from "./persistence";
import { getStorageKey, LEGACY_STORAGE_KEY } from "./skillStorage";

const PROFILE_IDS = Object.keys(defaultProfileNames()).map(Number);

/** Every key the game may save. */
export const saveKeys = (profileIds = PROFILE_IDS) => [
  ...Object.values(KEYS),
  LEGACY_STORAGE_KEY,
  ...profileIds.flatMap((id) => [
    getStorageKey(id),
    borderEffectKey(id),
    borderColorKey(id),
  ]),
];

/** key -> stored text, for the keys that exist in `storage` (see the contract in storage.js). */
export const exportSave = (storage, profileIds = PROFILE_IDS) =>
  Object.fromEntries(
    saveKeys(profileIds)
      .map((key) => [key, storage.getItem(key)])
      .filter(([, value]) => value !== null && value !== undefined),
  );
