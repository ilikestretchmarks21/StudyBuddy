// theme.js - shared design tokens (matches the midterm deck: near-black maroon, rose #B8574F, peach #FED7B8)
export const colors = {
  primary: "#B8574F", // warm rose: buttons, active states (white text on it)
  primaryDark: "#933F3A",
  highlight: "#FED7B8", // peach accent: rings, progress, links
  background: "#1A0608", // deck near-black base
  card: "rgba(254,215,184,0.10)", // frosted peach glass
  text: "#FFF4EA",
  subtext: "#D4AE96",
  border: "rgba(254,215,184,0.22)",
  danger: "#FF8F85",
  dangerSoft: "rgba(255,143,133,0.16)",
  error: "#FF9A90",
  // translucent warm tints for icon tiles / chips
  tintBlue: "rgba(254,215,184,0.18)",
  tintMint: "rgba(232,169,140,0.30)",
  tintPeach: "rgba(254,215,184,0.28)",
  tintYellow: "rgba(201,125,100,0.30)",
};

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
export const radius = { sm: 12, md: 18, lg: 26 };

// Glass-card look: soft shadow plus a thin light border (spread into card styles)
export const shadow = {
  shadowColor: "#000",
  shadowOpacity: 0.3,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 6 },
  elevation: 0,
  borderWidth: 1,
  borderColor: "rgba(254,215,184,0.22)",
};
