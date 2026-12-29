/**
 * The colours of a skill card for a level: the text of the level and the border of the card.
 * One step every 20 levels, in the order of the badges (Wood, Stone, Gold, ... Obsidian).
 */
const STEPS = [
  { from: 160, textColor: "text-rainbow", borderClass: "border-netherite" },
  { from: 140, textColor: "text-gray-500", borderClass: "border-netherite" },
  { from: 120, textColor: "text-cyan-300", borderClass: "border-diamond" },
  { from: 100, textColor: "text-emerald-400", borderClass: "border-emerald" },
  { from: 80, textColor: "text-gray-200", borderClass: "border-iron" },
  { from: 60, textColor: "text-yellow-400", borderClass: "border-gold" },
  { from: 40, textColor: "text-stone-400", borderClass: "border-stone" },
  { from: 20, textColor: "text-amber-700", borderClass: "border-wood" },
];
const BEGINNER = { textColor: "text-white", borderClass: "border-stone-500" };

export const getLevelStyle = (level) => {
  const { textColor, borderClass } =
    STEPS.find((step) => level >= step.from) ?? BEGINNER;
  return { textColor, borderClass };
};
