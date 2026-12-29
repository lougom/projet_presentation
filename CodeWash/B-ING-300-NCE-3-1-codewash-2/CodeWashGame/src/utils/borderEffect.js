const GOLD = "#FFD700";

// The border of the centre card: a CSS class and a style, from the border the player picked.
// "solid" is always gold, "solid-picker" takes the chosen colour.
export const getBorderEffect = (selectedBorder, borderColor) => {
  if (!selectedBorder) return { appliedBorderEffect: "", borderStyle: {} };

  if (selectedBorder === "solid" || selectedBorder === "solid-picker") {
    const color = selectedBorder === "solid" ? GOLD : borderColor || GOLD;
    return {
      appliedBorderEffect: "",
      borderStyle: {
        borderColor: color,
        boxShadow: `0 0 20px ${color}, 0 0 40px ${color}`,
      },
    };
  }

  const hasColor =
    selectedBorder === "gradient" || selectedBorder === "sparkle";
  return {
    appliedBorderEffect: `border-effect-${selectedBorder}`,
    borderStyle: hasColor ? { "--border-color": borderColor || GOLD } : {},
  };
};
