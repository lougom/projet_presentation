import React, { useState, useEffect, useRef, useCallback } from "react";
import { useVoiceRecognition } from "./hooks/useVoiceRecognition";
import {
  Menu,
  Sparkles,
  Gift,
  Maximize,
  Minimize,
  Settings,
  Bug,
} from "lucide-react";

// Modules
import GlobalStyles from "./components/ui/GlobalStyles";
import SafeImage from "./components/ui/SafeImage";
import PixelHeart from "./components/ui/PixelHeart";
import ResetModal from "./components/modals/ResetModal";
import BugReportModal from "./components/modals/BugReportModal";
import SettingsDrawer from "./components/drawers/SettingsDrawer";
import CosmeticsDrawer from "./components/drawers/CosmeticsDrawer";
import MenuDrawer from "./components/drawers/MenuDrawer";
import SkillCard from "./components/skills/SkillCard";
import PhantomEvent from "./components/PhantomEvent";
import AchievementToast from "./components/ui/AchievementToast";
import LanguageMenu from "./components/ui/LanguageMenu";
import { useTranslation } from "./hooks/useTranslation";
import { skillTextById } from "./i18n/gameText";

// Utils & Constants
import { getAuraForSkill } from "./utils/auraUtils";
import { getProfileStats } from "./utils/skillStorage";
import { getMobForSkill, calculateMobHealth } from "./utils/gameUtils";
import { THEME_CONFIG, SKILL_DATA, HOSTILE_MOBS } from "./constants/gameData";
import { playClick, playLevelUp, playNotification } from "./utils/soundManager";

// Import hooks
import { useFullscreen, toggleFullscreen } from "./hooks/useFullscreen";
import { useAudio } from "./hooks/useAudio";
import { useLoginTracker } from "./hooks/useLoginTracker";
import { usePanels } from "./hooks/usePanels";
import { useCarousel } from "./hooks/useCarousel";
import { useCosmetics } from "./hooks/useCosmetics";
import { useAchievements } from "./hooks/useAchievements";
import { useBattle } from "./hooks/useBattle";
import { useGameState } from "./hooks/useGameState";

// Import action button

const App = () => {
  const { t } = useTranslation();
  const battleRef = useRef({});
  const challengeDataRef = useRef(null);
  const { bgmVol, setBgmVol, sfxVol, setSfxVolState, startBGM } = useAudio();
  const { isFullscreen } = useFullscreen();
  const {
    currentProfile,
    profileNames,
    parentStatus,
    skills,
    setSkills,
    activeTheme,
    setActiveTheme,
    stats,
    setStats,
    handleSwitchProfile,
    handleRenameProfile,
    handleParentVerified,
    handleReset,
  } = useGameState();

  const { selectedBorder, setSelectedBorder, borderColor, setBorderColor } =
    useCosmetics(currentProfile);

  useLoginTracker(stats, setStats);
  const [lootBox, setLootBox] = useState(null);

  const {
    isMenuOpen,
    setIsMenuOpen,
    isSettingsOpen,
    setIsSettingsOpen,
    isCosmeticsOpen,
    setIsCosmeticsOpen,
    openSettings,
    openCosmetics,
    openMenu,
    isResetOpen,
    setIsResetOpen,
    isBugReportOpen,
    setIsBugReportOpen,
  } = usePanels();
  const { achievementToast, checkAchievements, unlockedAchievements } =
    useAchievements(stats, skills);

  // Calculate unlocked borders based on earned badges (memoized)
  const unlockedBorders = React.useMemo(() => {
    const unlockedBadges = new Set();
    // Tier to badge name mapping
    const tierToBadge = [
      "Wood",
      "Stone",
      "Gold",
      "Iron",
      "Emerald",
      "Diamond",
      "Netherite",
      "Obsidian",
    ];

    Object.values(skills).forEach((skill) => {
      if (skill.earnedBadges && Array.isArray(skill.earnedBadges)) {
        skill.earnedBadges.forEach((tier) => {
          // Convert tier number to badge name (tier 1 = Wood = index 0)
          if (tier >= 1 && tier <= 8) {
            unlockedBadges.add(tierToBadge[tier - 1]);
          }
        });
      }
      // Check for Star badge (level 180+) - this is awarded separately
      if (skill.level >= 180) {
        unlockedBadges.add("Star");
      }
    });
    return Array.from(unlockedBadges);
  }, [skills]);

  // Helper function to set difficulty for a specific skill
  const setSkillDifficulty = (skillId, newDiff) => {
    setSkills((prev) => {
      const current = prev[skillId];
      const newMobMaxHealth = calculateMobHealth(newDiff);
      return {
        ...prev,
        [skillId]: {
          ...current,
          difficulty: newDiff,
          mobHealth: newMobMaxHealth,
          mobMaxHealth: newMobMaxHealth,
        },
      };
    });
  };

  // Count one more customization (themeChanges, borderChanges) and check the achievements it may unlock.
  const countCustomization = useCallback(
    (statKey) => {
      setStats((prevStats) => {
        const newStats = {
          ...prevStats,
          [statKey]: (prevStats[statKey] || 0) + 1,
        };

        // Check achievements
        setTimeout(() => {
          checkAchievements(prevStats, newStats, skills, skills);
        }, 100);

        return newStats;
      });
    },
    [setStats, checkAchievements, skills],
  );

  // Wrapper for setActiveTheme to track theme changes
  const handleThemeChange = useCallback(
    (newTheme) => {
      if (newTheme === activeTheme) return;
      setActiveTheme(newTheme);
      countCustomization("themeChanges");
    },
    [activeTheme, setActiveTheme, countCustomization],
  );

  // Wrapper for setSelectedBorder to track border changes
  const handleBorderChange = useCallback(
    (newBorder) => {
      if (newBorder === selectedBorder) return;
      setSelectedBorder(newBorder);
      countCustomization("borderChanges");
    },
    [selectedBorder, setSelectedBorder, countCustomization],
  );

  // Award a free level from phantom click
  const handlePhantomLevelAward = (skillId) => {
    if (!skillId) return;

    // Play level up sound
    playLevelUp();

    setSkills((prev) => {
      const current = prev[skillId];
      return {
        ...prev,
        [skillId]: {
          ...current,
          level: current.level + 1,
        },
      };
    });

    // Show celebration notification
    const skillConfig = SKILL_DATA.find((s) => s.id === skillId);
    if (skillConfig) {
      setLootBox({
        level: skills[skillId].level + 1,
        skillId: skillConfig.id,
        reward: "phantomBonus",
        img: HOSTILE_MOBS["Phantom"],
      });
      playNotification();
    }
  };

  const {
    isListening,
    spokenText,
    setSpokenText,
    startVoiceListener,
    stopVoiceRecognition,
    toggleMicListener,
  } = useVoiceRecognition({ battleRef, challengeDataRef });

  // 3) ENSUITE le combat. Les fonctions du micro existent déjà, donc il peut les recevoir.
  const {
    battlingSkillId,
    challengeData,
    playerHealth,
    showDeathOverlay,
    showLevelRestored,
    bossHealing,
    damageNumbers,
    handleSuccessHit,
    startBattle,
    endBattle,
  } = useBattle({
    skills,
    setSkills,
    setStats,
    checkAchievements,
    setLootBox,
    setSpokenText,
    startBGM,
    startVoiceListener,
    stopVoiceRecognition,
    challengeDataRef,
  });

  // The carousel needs to know about the fight: the cards must not move during a battle.
  const {
    isDragging,
    getVisibleItems,
    handleDragStart,
    handleDragMove,
    handleDragEnd,
    handleCardClick,
    showPrevious,
    showNext,
  } = useCarousel(battlingSkillId);

  // 4) ENFIN on remplit la boîte avec ce que le combat vient de créer
  useEffect(() => {
    battleRef.current = { battlingSkillId, handleSuccessHit };
  });

  useEffect(() => {
    if (lootBox) setTimeout(() => setLootBox(null), 4000);
  }, [lootBox]);

  const currentThemeData = THEME_CONFIG[activeTheme] || THEME_CONFIG.minecraft;
  const containerStyle = {
    ...currentThemeData.style,
    fontFamily: '"VT323", monospace',
  };

  return (
    <div
      className="min-h-screen overflow-hidden relative flex flex-col bg-cover bg-center bg-no-repeat font-sans text-stone-100"
      style={containerStyle}
    >
      <GlobalStyles />
      <div className="absolute inset-0 bg-black/30 pointer-events-none z-0"></div>

      {/* Top Left Buttons */}
      {/* Button dimensions: p-3 (12px) + icon(48px) + p-3 (12px) + border-2*2 (4px) = 76px + 8px gap = 84px spacing */}
      <button
        onClick={openSettings}
        aria-label={t("home.settings")}
        className="absolute z-40 bg-stone-800/90 text-white p-3 rounded-lg border-2 border-stone-600 hover:bg-stone-700 transition-all shadow-lg"
        style={{ top: "24px", left: "24px" }}
      >
        <Settings size={48} className="text-slate-400" />
      </button>
      <button
        onClick={openCosmetics}
        aria-label={t("home.cosmetics")}
        className="absolute z-40 bg-stone-800/90 text-white p-3 rounded-lg border-2 border-stone-600 hover:bg-stone-700 transition-all shadow-lg"
        style={{ top: "24px", left: "calc(24px + 76px + 12px)" }}
      >
        <Sparkles size={48} className="text-purple-400" />
      </button>
      <LanguageMenu
        style={{ top: "24px", left: "calc(24px + 2 * (76px + 12px))" }}
        onToggle={playClick}
      />

      {/* Player Health Display - Centered */}
      <div
        className="absolute z-40 flex gap-1.5"
        style={{ bottom: "20px", left: "50%", transform: "translateX(-50%)" }}
      >
        {Array(10)
          .fill(0)
          .map((_, i) => (
            <PixelHeart key={i} size={48} filled={i < playerHealth} />
          ))}
      </div>

      {/* Cosmetics drawer overlay - click to close */}
      {isCosmeticsOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40"
          onClick={() => {
            setIsCosmeticsOpen(false);
            playClick();
          }}
        />
      )}
      <CosmeticsDrawer
        isOpen={isCosmeticsOpen}
        activeTheme={activeTheme}
        setActiveTheme={handleThemeChange}
        selectedBorder={selectedBorder}
        setSelectedBorder={handleBorderChange}
        borderColor={borderColor}
        setBorderColor={setBorderColor}
        unlockedBorders={unlockedBorders}
        unlockedAchievements={unlockedAchievements}
      />

      {/* Settings drawer overlay - click to close */}
      {isSettingsOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40"
          onClick={() => {
            setIsSettingsOpen(false);
            playClick();
          }}
        />
      )}
      <SettingsDrawer
        isOpen={isSettingsOpen}
        onReset={() => setIsResetOpen(true)}
        bgmVol={bgmVol}
        setBgmVol={setBgmVol}
        sfxVol={sfxVol}
        setSfxVol={setSfxVolState}
        currentProfile={currentProfile}
        onSwitchProfile={handleSwitchProfile}
        profileNames={profileNames}
        onRenameProfile={handleRenameProfile}
        getProfileStats={(id, liveSkills) =>
          getProfileStats(id, liveSkills, activeTheme)
        }
        parentStatus={parentStatus}
        onParentVerified={handleParentVerified}
        currentSkills={skills}
      />
      <ResetModal
        isOpen={isResetOpen}
        onClose={() => setIsResetOpen(false)}
        onConfirm={handleReset}
      />
      <BugReportModal
        isOpen={isBugReportOpen}
        onClose={() => setIsBugReportOpen(false)}
      />

      {/* Top Right Buttons */}
      {/* Button dimensions: p-3 (12px) + icon(48px) + p-3 (12px) + border-2*2 (4px) = 76px + 8px gap = 84px spacing */}
      <button
        onClick={toggleFullscreen}
        className="absolute z-40 bg-stone-800/90 text-white p-3 rounded-lg border-2 border-stone-600 hover:bg-stone-700 transition-all shadow-lg"
        style={{ top: "24px", right: "calc(24px + 76px + 12px)" }}
        aria-label={t(
          isFullscreen ? "home.exitFullscreen" : "home.enterFullscreen",
        )}
        title={t(isFullscreen ? "home.exitFullscreen" : "home.enterFullscreen")}
      >
        {isFullscreen ? <Minimize size={48} /> : <Maximize size={48} />}
      </button>
      <button
        onClick={openMenu}
        aria-label={t("home.achievements")}
        className="absolute z-40 bg-stone-800/90 text-white p-3 rounded-lg border-2 border-stone-600 hover:bg-stone-700 transition-all shadow-lg"
        style={{ top: "24px", right: "24px" }}
      >
        <Menu size={48} />
      </button>

      {/* Achievement drawer overlay - click to close */}
      {isMenuOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40"
          onClick={() => {
            setIsMenuOpen(false);
            playClick();
          }}
        />
      )}
      <MenuDrawer isOpen={isMenuOpen} skills={skills} stats={stats} />

      {/* Bottom Right Bug Report Button */}
      <button
        aria-label={t("home.reportBug")}
        onClick={() => {
          setIsMenuOpen(false);
          setIsCosmeticsOpen(false);
          setIsSettingsOpen(false);
          setIsBugReportOpen(true);
          playClick();
        }}
        className="absolute z-40 bg-stone-800/90 text-white p-3 rounded-lg border-2 border-stone-600 hover:bg-stone-700 transition-all shadow-lg"
        style={{ bottom: "24px", right: "24px" }}
      >
        <Bug size={48} className="text-red-400" />
      </button>

      {/* Backdrop overlay when battling - click to exit */}
      {battlingSkillId && (
        <div
          className="fixed inset-0 bg-black/50 z-40"
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            minWidth: "100vw",
            minHeight: "100vh",
          }}
          onClick={endBattle}
        />
      )}
      <main className="flex-1 relative flex flex-col items-center justify-center w-full">
        <div className="z-10 relative mb-[-30px] md:mb-[-50px] pointer-events-none opacity-90">
          <SafeImage
            src={currentThemeData.assets.logo}
            fallbackSrc="https://placehold.co/800x300/333/FFD700?text=LOGO+PLACEHOLDER&font=monsterrat"
            alt={t("home.logo")}
            className="w-[480px] md:w-[720px] lg:w-[960px] object-contain drop-shadow-2xl"
          />
        </div>
        <h1
          className="text-9xl text-yellow-400 tracking-widest uppercase mt-[-20px] mb-[95px] z-20 relative drop-shadow-[4px_4px_0_#000]"
          style={{ textShadow: "6px 6px 0 #000" }}
        >
          {t("home.title")}
        </h1>

        {/* Left Chevron - Parenthesis style with gradient fade */}

        <button
          onClick={showPrevious}
          className="flex absolute left-0 z-30 items-center justify-center h-full"
          style={{
            background:
              "linear-gradient(to right, rgba(100, 100, 100, 0.6), transparent)",
            width: "80px",
            padding: "0",
          }}
        >
          <svg
            width="60"
            height="450"
            viewBox="0 0 60 450"
            className="animate-chevron-left"
            style={{ opacity: 0.8 }}
          >
            <path
              d="M 50 25 Q 15 225 50 425"
              stroke="rgba(150, 150, 150, 0.9)"
              strokeWidth="8"
              fill="none"
              strokeLinecap="round"
            />
          </svg>
        </button>

        {/* Right Chevron - Parenthesis style with gradient fade */}

        <button
          onClick={showNext}
          className="flex absolute right-0 z-30 items-center justify-center h-full"
          style={{
            background:
              "linear-gradient(to left, rgba(100, 100, 100, 0.6), transparent)",
            width: "80px",
            padding: "0",
          }}
        >
          <svg
            width="60"
            height="450"
            viewBox="0 0 60 450"
            className="animate-chevron-right"
            style={{ opacity: 0.8 }}
          >
            <path
              d="M 10 25 Q 45 225 10 425"
              stroke="rgba(150, 150, 150, 0.9)"
              strokeWidth="8"
              fill="none"
              strokeLinecap="round"
            />
          </svg>
        </button>
        <div
          className={`relative w-full flex items-center justify-center perspective-1000 h-[650px] mb-12 ${battlingSkillId ? "z-50" : ""}`}
          style={{
            cursor: battlingSkillId
              ? "default"
              : isDragging
                ? "grabbing"
                : "grab",
          }}
          onMouseDown={(e) => handleDragStart(e.clientX)}
          onMouseMove={(e) => handleDragMove(e.clientX)}
          onMouseUp={handleDragEnd}
          onMouseLeave={handleDragEnd}
          onTouchStart={(e) => handleDragStart(e.touches[0].clientX)}
          onTouchMove={(e) => {
            e.preventDefault();
            handleDragMove(e.touches[0].clientX);
          }}
          onTouchEnd={handleDragEnd}
        >
          {getVisibleItems().map((item) => {
            const isItemBattling =
              item.offset === 0 && battlingSkillId === item.id;
            // Calculate curved positioning based on offset
            const getVerticalOffset = (offset) => {
              if (offset === 0) return -55; // Center card lowered by 5px (was -60)
              if (Math.abs(offset) === 1) return -30; // Adjacent cards at intermediate height
              if (Math.abs(offset) === 2) return 20; // Outer cards at lowest position
              return 75; // Hidden positions (±3) - off-screen, continuing the parabolic curve
            };
            const translateY = getVerticalOffset(item.offset);
            // Add subtle rotation for 3D effect - negative values warp outward
            const rotateX =
              Math.abs(item.offset) === 3
                ? -12
                : Math.abs(item.offset) === 2
                  ? -8
                  : Math.abs(item.offset) === 1
                    ? -4
                    : 0;

            return (
              <div
                key={item.key}
                className="absolute transition-all duration-500 ease-out"
                style={{
                  transform: `translateX(${item.offset * 320}px) translateY(${translateY}px) rotateX(${rotateX}deg) scale(${item.offset === 0 ? 1.1 : 0.85})`,
                  opacity:
                    item.offset === 0
                      ? 1
                      : Math.abs(item.offset) === 3
                        ? 0
                        : Math.abs(item.offset) === 2
                          ? 0.3
                          : 0.6,
                  zIndex: isItemBattling
                    ? 50
                    : item.offset === 0
                      ? 20
                      : 10 - Math.abs(item.offset),
                  filter:
                    item.offset === 0 ? "none" : "brightness(0.5) blur(1px)",
                  cursor:
                    item.offset !== 0 && !battlingSkillId
                      ? "pointer"
                      : "default",
                  // Smooth entry/exit transitions along the parabola
                  transitionTimingFunction: "cubic-bezier(0.4, 0.0, 0.2, 1)",
                }}
                onClick={() => handleCardClick(item.offset)}
              >
                <SkillCard
                  config={item}
                  data={skills[item.id]}
                  themeData={currentThemeData}
                  themeId={activeTheme}
                  isCenter={item.offset === 0}
                  isBattling={item.offset === 0 && battlingSkillId === item.id}
                  mobName={getMobForSkill(item, skills[item.id])}
                  mobAura={getAuraForSkill(item, skills[item.id])}
                  challenge={challengeData}
                  isListening={isListening}
                  spokenText={spokenText}
                  damageNumbers={damageNumbers.filter(
                    (d) => d.skillId === item.id,
                  )}
                  onStartBattle={() => startBattle(item.id)}
                  onEndBattle={endBattle}
                  onMathSubmit={(val) => handleSuccessHit(item.id, val)}
                  onMicClick={() => toggleMicListener(item.id)}
                  difficulty={skills[item.id].difficulty || 1}
                  setDifficulty={(newDiff) =>
                    setSkillDifficulty(item.id, newDiff)
                  }
                  unlockedDifficulty={Math.min(
                    7,
                    Math.floor(skills[item.id].level / 20) + 1,
                  )}
                  selectedBorder={selectedBorder}
                  borderColor={borderColor}
                  bossHealing={bossHealing === item.id}
                />
              </div>
            );
          })}
        </div>
      </main>
      {lootBox && (
        <div className="fixed bottom-8 left-1/2 z-50 animate-toast w-full max-w-2xl pointer-events-none transform -translate-x-1/2">
          <div className="bg-black/80 border-4 border-yellow-500 rounded-full p-4 px-12 flex items-center justify-between shadow-[0_0_30px_rgba(255,215,0,0.6)] backdrop-blur-md mx-4">
            <div className="flex items-center gap-4">
              <div className="bg-yellow-500/20 p-3 rounded-full border-2 border-yellow-400">
                <Gift size={32} className="text-yellow-300 animate-bounce" />
              </div>
              <div className="text-left">
                <h2 className="text-2xl text-yellow-400 font-bold leading-none mb-1">
                  {t("loot.levelReached", { level: lootBox.level })}
                </h2>
                <p className="text-stone-300 text-sm">
                  {skillTextById(t, lootBox.skillId, "fantasyName")}
                </p>
              </div>
            </div>
            <div className="text-right pl-8 border-l-2 border-stone-600 flex items-center gap-4">
              <SafeImage
                src={lootBox.img}
                alt={t("loot.badge")}
                className="w-12 h-12 object-contain"
              />
              <div>
                <p className="text-stone-400 text-xs uppercase tracking-wider">
                  {t("loot.unlocked")}
                </p>
                <p className="text-2xl text-green-400 font-bold">
                  {t(`loot.${lootBox.reward}`)}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Achievement Toast */}
      {achievementToast && (
        <AchievementToast
          achievementId={achievementToast.achievementId}
          tierIndex={achievementToast.tierIndex}
        />
      )}

      {/* Death Overlay - Minecraft-style YOU DIED screen */}
      {showDeathOverlay && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-red-900/60 animate-pulse pointer-events-none">
          <div className="text-center">
            <h1
              className="text-8xl font-bold text-red-500 drop-shadow-[0_0_20px_rgba(255,0,0,0.8)]"
              style={{ textShadow: "4px 4px 0 #000, -2px -2px 0 #000" }}
            >
              {t("death.title")}
            </h1>
            <p className="text-2xl text-red-300 mt-4">{t("death.levelLost")}</p>
            <p className="text-lg text-stone-400 mt-2">{t("death.rest")}</p>
          </div>
        </div>
      )}

      {/* Level Restored celebration */}
      {showLevelRestored && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center pointer-events-none">
          <div className="text-center animate-bounce">
            <h1
              className="text-6xl font-bold text-green-400 drop-shadow-[0_0_20px_rgba(0,255,0,0.8)]"
              style={{ textShadow: "4px 4px 0 #000" }}
            >
              {t("restored.title")}
            </h1>
            <p className="text-2xl text-yellow-400 mt-4">
              {t("restored.welcome")}
            </p>
          </div>
        </div>
      )}

      {/* Phantom Fly-By Bonus Event */}
      <PhantomEvent
        battlingSkillId={battlingSkillId}
        onAwardLevel={handlePhantomLevelAward}
        onPhantomCaught={() => {
          setStats((prevStats) => {
            const newStats = {
              ...prevStats,
              phantomsCaught: (prevStats.phantomsCaught || 0) + 1,
            };

            // Check achievements
            setTimeout(() => {
              checkAchievements(prevStats, newStats, skills, skills);
            }, 100);

            return newStats;
          });
        }}
      />
    </div>
  );
};

export default App;
