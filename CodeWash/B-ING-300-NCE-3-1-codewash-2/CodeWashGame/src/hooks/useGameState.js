import { useState, useEffect } from "react";
import { loadSkills, loadTheme, loadStats } from "../utils/skillStorage";
import { systemStorage } from "../utils/storage";
import {
  loadCurrentProfile,
  loadProfileNames,
  loadParentStatus,
  saveGameState,
  resetProfile,
} from "../utils/persistence";
import { calculateMobHealth } from "../utils/gameUtils";
import { playClick } from "../utils/soundManager";
import {
  PARENT_PRIVILEGE_LEVEL,
  PARENT_PRIVILEGE_DIFFICULTY,
  PARENT_PRIVILEGE_BADGES,
} from "../constants/appConstants";

// Profiles + game data + saving.
// The storage is injected (defaults to the browser's), see utils/storage.js.
// Skills/theme/stats are loaded from the current profile.
export const useGameState = ({ storage = systemStorage } = {}) => {
  const [currentProfile, setCurrentProfile] = useState(() =>
    loadCurrentProfile(storage),
  );
  const [profileNames, setProfileNames] = useState(() =>
    loadProfileNames(storage),
  );
  const [parentStatus, setParentStatus] = useState(() =>
    loadParentStatus(storage),
  );
  const [skills, setSkills] = useState(() => loadSkills(currentProfile, { storage }));
  const [activeTheme, setActiveTheme] = useState(() =>
    loadTheme(currentProfile, { storage }),
  );
  const [stats, setStats] = useState(() => loadStats(currentProfile, { storage }));

  // Save everything whenever it changes
  useEffect(() => {
    saveGameState(storage, {
      profileId: currentProfile,
      skills,
      theme: activeTheme,
      stats,
      profileNames,
      parentStatus,
    });
  }, [storage, skills, currentProfile, activeTheme, profileNames, parentStatus, stats]);

  const handleSwitchProfile = (newId) => {
    if (newId === currentProfile) return;
    playClick();
    const newSkills = loadSkills(newId, { storage });
    const newTheme = loadTheme(newId, { storage });
    setSkills(newSkills);
    setActiveTheme(newTheme);
    setCurrentProfile(newId);
  };

  const handleRenameProfile = (id, newName) => {
    setProfileNames((prev) => ({ ...prev, [id]: newName }));
  };

  const handleParentVerified = (profileId, verified) => {
    setParentStatus((prev) => ({ ...prev, [profileId]: verified }));

    if (verified && profileId === currentProfile) {
      // When parent verification passes, apply parent privileges to all skills
      setSkills((prev) => {
        const updated = {};
        Object.keys(prev).forEach((skillId) => {
          const current = prev[skillId];
          updated[skillId] = {
            ...current,
            level: PARENT_PRIVILEGE_LEVEL,
            difficulty: PARENT_PRIVILEGE_DIFFICULTY,
            earnedBadges: [...PARENT_PRIVILEGE_BADGES],
            mobHealth: calculateMobHealth(
              PARENT_PRIVILEGE_DIFFICULTY,
              PARENT_PRIVILEGE_LEVEL,
            ),
            mobMaxHealth: calculateMobHealth(
              PARENT_PRIVILEGE_DIFFICULTY,
              PARENT_PRIVILEGE_LEVEL,
            ),
          };
        });
        return updated;
      });

      // Force a re-render to ensure UI immediately reflects the new levels
      setTimeout(() => {
        setSkills((current) => ({ ...current }));
      }, 0);
    }
  };

  const handleReset = () => {
    resetProfile(storage, currentProfile);

    window.location.reload();
  };

  return { currentProfile, profileNames, parentStatus, skills, setSkills, activeTheme, setActiveTheme, stats, setStats, handleSwitchProfile, handleRenameProfile, handleParentVerified, handleReset,
  };
};