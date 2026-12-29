import {
  getNewlyUnlockedAchievements,
  getNewTierAchievements,
  isAchievementUnlocked,
} from "../utils/achievementUtils";

import { playAchievement } from "../utils/soundManager";
import React, { useState, useEffect, useCallback } from "react";

export const useAchievements = (stats, skills) => {
  const [achievementToast, setAchievementToast] = useState(null);

  // Achievement toast auto-dismiss
  useEffect(() => {
    if (achievementToast) {
      setTimeout(() => setAchievementToast(null), 6000);
    }
  }, [achievementToast]);

  // Check for achievement unlocks
  const checkAchievements = useCallback(
    (oldStats, newStats, oldSkills, newSkills) => {
      // Check for newly unlocked one-time achievements
      const newlyUnlocked = getNewlyUnlockedAchievements(
        oldStats,
        newStats,
        oldSkills,
        newSkills,
      );

      // Check for tiered achievement progress
      const newTiers = getNewTierAchievements(
        oldStats,
        newStats,
        oldSkills,
        newSkills,
      );

      // Show toast for the first achievement/tier unlocked
      if (newlyUnlocked.length > 0) {
        // Show first newly unlocked achievement
        setAchievementToast({
          achievementId: newlyUnlocked[0],
          tierIndex: null,
        });
        playAchievement();
      } else if (newTiers.length > 0) {
        // Show first new tier
        setAchievementToast({
          achievementId: newTiers[0].achievementId,
          tierIndex: newTiers[0].tierIndex,
        });
        playAchievement();
      }
    },
    [],
  );

  // Calculate unlocked achievements (memoized)
  const unlockedAchievements = React.useMemo(() => {
    const unlocked = [];
    const achievementIds = [
      "speed_demon",
      "world_ender",
      "monster_manual",
      "perfectionist",
      "full_set",
    ];

    achievementIds.forEach((id) => {
      if (isAchievementUnlocked(id, stats, skills)) {
        unlocked.push(id);
      }
    });

    return unlocked;
  }, [stats, skills]);

  return {
    achievementToast,
    checkAchievements,
    unlockedAchievements,
  };
};
