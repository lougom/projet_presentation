import React, { useState } from "react";
import { Sparkles, Info } from "lucide-react";
import SafeImage from "../ui/SafeImage";
import { THEMES_LIST } from "../../constants/gameData";
import { ACHIEVEMENTS } from "../../constants/achievements";
import { ACHIEVEMENT_EFFECTS, BORDER_EFFECTS } from "../../constants/cosmetics";
import { useTranslation } from "../../hooks/useTranslation";
import {
  achievementText,
  badgeName,
  cosmeticText,
  themeName,
} from "../../i18n/gameText";

const GOLD = "#FFD700";
const isSolid = (id) => id === "solid" || id === "solid-picker";

/** Tooltips open on the side where there is room: to the left for the third column. */
const tooltipSide = (index) =>
  index % 3 === 2 ? "right-full mr-2" : "left-full ml-2";

const previewStyle = (id, borderColor) => {
  if (id === "solid")
    return { borderColor: GOLD, boxShadow: `0 0 20px ${GOLD}` };
  if (id === "solid-picker")
    return { borderColor, boxShadow: `0 0 20px ${borderColor}` };
  if (id === "gradient" || id === "sparkle")
    return { "--border-color": borderColor };
  return {};
};

const tileClass = (unlocked, isSelected) => {
  if (!unlocked)
    return "bg-slate-800/50 border-slate-600 opacity-70 cursor-not-allowed";
  if (isSelected)
    return "bg-yellow-900/30 border-yellow-400 ring-2 ring-yellow-400/20";
  return "bg-slate-800/70 border-slate-600 hover:border-yellow-400/50 hover:scale-105";
};

/** One border effect: preview, name, description, ACTIVE mark; `children` goes under it. */
const EffectTile = ({
  effect,
  unlocked,
  isSelected,
  borderColor,
  onSelect,
  children,
}) => {
  const { t } = useTranslation();
  const Icon = effect.icon;
  return (
    <button
      onClick={onSelect}
      disabled={!unlocked}
      className={`relative p-3 rounded-lg border-2 transition-all duration-300 w-full ${tileClass(unlocked, isSelected)}`}
    >
      <div className="flex flex-col gap-2 items-center">
        <div className="flex items-center justify-center gap-2">
          <div
            className={`w-24 h-24 rounded border-4 flex items-center justify-center ${isSolid(effect.id) ? "" : `border-effect-${effect.id}`}`}
            style={previewStyle(effect.id, borderColor)}
          >
            <Icon
              size={32}
              className={unlocked ? "text-slate-300" : "text-slate-600"}
            />
          </div>
          {!unlocked && <Info size={16} className="text-slate-500" />}
        </div>
        <div className="text-center">
          <div
            className={`text-sm font-bold ${unlocked ? "text-yellow-400" : "text-slate-500"}`}
          >
            {cosmeticText(t, effect, "name")}
          </div>
          <div
            className={`text-xs ${unlocked ? "text-slate-400" : "text-slate-600"}`}
          >
            {cosmeticText(t, effect, "description")}
          </div>
        </div>
        {isSelected && (
          <div className="absolute top-1 right-1 bg-yellow-400 text-black text-[9px] font-bold px-1.5 py-0.5 rounded">
            {t("cosmetics.active")}
          </div>
        )}
        {children}
      </div>
    </button>
  );
};

/** Pop-up shown on hover or focus: what the effect needs, and whether it is unlocked. */
const EffectTooltip = ({
  side,
  width,
  icon,
  highlighted,
  title,
  text,
  status,
  statusClassName,
}) => {
  const Icon = icon;
  return (
    <div
      className={`absolute z-50 ${side} top-0 ${width} bg-slate-900 border-2 border-yellow-400 rounded-lg shadow-2xl p-3 opacity-0 invisible group-hover:opacity-100 group-hover:visible group-focus-within:opacity-100 group-focus-within:visible transition-all duration-200 pointer-events-none`}
    >
      <div className="flex items-start gap-2 mb-2">
        <div
          className={`p-1.5 rounded ${highlighted ? "bg-yellow-400/20" : "bg-slate-700"}`}
        >
          <Icon
            size={20}
            className={highlighted ? "text-yellow-400" : "text-slate-400"}
          />
        </div>
        <div className="flex-1">
          <h4
            className={`text-sm font-bold ${highlighted ? "text-yellow-400" : "text-slate-300"}`}
          >
            {title}
          </h4>
          <p className="text-xs text-slate-400 mt-0.5">{text}</p>
        </div>
      </div>
      <div className={`text-xs px-2 py-1 rounded ${statusClassName}`}>
        {status}
      </div>
    </div>
  );
};

const ColorPicker = ({ borderColor, setBorderColor }) => {
  const { t } = useTranslation();
  return (
    <div className="mt-2 p-2 bg-slate-900/80 rounded border border-slate-600 w-full">
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={borderColor}
          onChange={(e) => setBorderColor(e.target.value)}
          className="w-10 h-10 rounded cursor-pointer border-2 border-slate-600"
          onClick={(e) => e.stopPropagation()}
        />
        <div className="flex-1">
          <div className="text-[9px] text-slate-400 mb-0.5">
            {t("cosmetics.color")}
          </div>
          <div className="text-[11px] font-mono text-white">
            {borderColor.toUpperCase()}
          </div>
        </div>
      </div>
    </div>
  );
};

const LOCKED = "bg-red-900/30 text-red-400";
const UNLOCKED = "bg-green-900/30 text-green-400";

const CosmeticsDrawer = ({
  isOpen,
  activeTheme,
  setActiveTheme,
  selectedBorder,
  setSelectedBorder,
  borderColor,
  setBorderColor,
  unlockedBorders,
  unlockedAchievements = [],
}) => {
  const { t } = useTranslation();
  const [showColorPicker, setShowColorPicker] = useState(false);

  // The default border (no badge) is always unlocked.
  const isBorderUnlocked = (badge) =>
    badge === null || unlockedBorders.includes(badge);

  const select = (id) => {
    setSelectedBorder(id);
    setShowColorPicker(false);
  };

  return (
    <div
      className={`fixed h-full w-[85%] md:w-[60%] bg-[#0f172a]/95 backdrop-blur-xl z-50 border-r-4 border-slate-700 shadow-2xl transition-transform duration-300 ease-in-out ${isOpen ? "translate-x-0" : "-translate-x-full"}`}
      style={{ top: 0, left: 0 }}
    >
      <div className="p-6 h-full flex flex-col justify-start gap-6 overflow-y-auto scrollbar-hide text-slate-200 font-sans">
        <div className="flex justify-between items-center border-b-2 border-slate-700 pb-4 shrink-0">
          <h2
            className="text-4xl text-yellow-400 font-bold uppercase tracking-widest drop-shadow-md"
            style={{ fontFamily: '"VT323", monospace' }}
          >
            {t("cosmetics.title")}
          </h2>
        </div>

        {/* Theme Selection */}
        <div>
          <h3 className="text-xl text-blue-300 mb-5 font-bold flex items-center gap-3 uppercase tracking-wider">
            <Sparkles size={20} /> {t("cosmetics.themes")}
          </h3>
          <div className="grid grid-cols-2 gap-4">
            {THEMES_LIST.map((theme) => (
              <button
                key={theme.id}
                onClick={() => setActiveTheme(theme.id)}
                disabled={activeTheme === theme.id}
                className={`h-24 rounded-lg border-2 overflow-hidden relative transition-all duration-300 shadow-lg group ${
                  activeTheme === theme.id
                    ? "border-yellow-400 ring-2 ring-yellow-400/20 opacity-100 cursor-default"
                    : "border-slate-600 hover:scale-105 hover:border-white opacity-60 hover:opacity-100"
                }`}
              >
                <SafeImage
                  src={theme.img}
                  alt={themeName(t, theme)}
                  className={`w-full h-full object-cover ${activeTheme === theme.id ? "grayscale-0" : "grayscale"}`}
                />
                <div
                  className={`absolute inset-0 bg-black/60 flex items-center justify-center transition-opacity ${
                    activeTheme === theme.id
                      ? "opacity-100"
                      : "opacity-0 group-hover:opacity-100"
                  }`}
                >
                  <span
                    className={`text-lg font-bold uppercase tracking-widest ${
                      activeTheme === theme.id
                        ? "text-yellow-400"
                        : "text-white"
                    }`}
                  >
                    {themeName(t, theme)}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Border effects: unlocked by badges, then by achievements */}
        <div>
          <h3 className="text-xl text-blue-300 mb-4 font-bold flex items-center gap-3 uppercase tracking-wider">
            <Sparkles size={20} /> {t("cosmetics.borders")}
          </h3>
          <div className="grid grid-cols-3 gap-3">
            {BORDER_EFFECTS.map((effect, index) => {
              const unlocked = isBorderUnlocked(effect.badge);
              const isSelected = selectedBorder === effect.id;
              const isPicker = effect.id === "solid-picker" && isSelected;
              return (
                <div key={effect.id} className="relative group">
                  <EffectTile
                    effect={effect}
                    unlocked={unlocked}
                    isSelected={isSelected}
                    borderColor={borderColor}
                    onSelect={() => {
                      if (!unlocked) return;
                      if (isPicker) setShowColorPicker(!showColorPicker);
                      else select(effect.id);
                    }}
                  >
                    {isPicker && showColorPicker && (
                      <ColorPicker
                        borderColor={borderColor}
                        setBorderColor={setBorderColor}
                      />
                    )}
                  </EffectTile>
                  {!unlocked && effect.badge && (
                    <EffectTooltip
                      side={tooltipSide(index)}
                      width="w-48"
                      icon={effect.icon}
                      title={t("cosmetics.badgeRequired", {
                        badge: badgeName(t, effect.badge),
                      })}
                      text={t("cosmetics.earnBadge", {
                        badge: badgeName(t, effect.badge),
                      })}
                      status={t("common.locked")}
                      statusClassName={LOCKED}
                    />
                  )}
                </div>
              );
            })}

            {ACHIEVEMENT_EFFECTS.map((effect, index) => {
              const unlocked = unlockedAchievements.includes(
                effect.achievement,
              );
              const achievement = ACHIEVEMENTS[effect.achievement];
              return (
                <div key={effect.id} className="relative group">
                  <EffectTile
                    effect={effect}
                    unlocked={unlocked}
                    isSelected={selectedBorder === effect.id}
                    borderColor={borderColor}
                    onSelect={() => unlocked && select(effect.id)}
                  />
                  <EffectTooltip
                    side={tooltipSide(BORDER_EFFECTS.length + index)}
                    width="w-64"
                    icon={effect.icon}
                    highlighted={unlocked}
                    title={achievementText(t, achievement, "name")}
                    text={achievementText(t, achievement, "description")}
                    status={t(unlocked ? "common.unlocked" : "common.locked")}
                    statusClassName={unlocked ? UNLOCKED : LOCKED}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CosmeticsDrawer;
