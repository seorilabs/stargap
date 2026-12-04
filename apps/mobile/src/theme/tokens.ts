export interface StargapPalette {
  mode: "light" | "dark";
  bg: string;
  surface: string;
  surfaceAlt: string;
  ink: string;
  muted: string;
  border: string;
  regionBorder: string;
  cellBorder: string;
  gold: string;
  goldActionBg: string;
  onGold: string;
  toggleOffTrack: string;
  toggleOffThumb: string;
  goldBright: string;
  goldSoft: string;
  goldText: string;
  starFill: string;
  starHalo: string;
  crossInk: string;
  autoCrossInk: string;
  danger: string;
  dangerActionBg: string;
  onDanger: string;
  dangerSoft: string;
  success: string;
  successSoft: string;
  hintBg: string;
  hintBorder: string;
  hintActionBg: string;
  onHintAction: string;
  hintText: string;
  hintTargetBg: string;
  tabBg: string;
  tabActive: string;
  tabInactive: string;
  bannerBg: string;
  bannerDivider: string;
  regionTints: readonly string[];
}

export const LIGHT_PALETTE: StargapPalette = {
  mode: "light",
  bg: "#FAF8F3",
  surface: "#FFFFFF",
  surfaceAlt: "#F1ECE0",
  ink: "#172033",
  muted: "#525D73",
  border: "#DDD5C4",
  regionBorder: "#172033",
  cellBorder: "#C5BDA9",
  gold: "#9A6000",
  goldActionBg: "#9A6000", // 5.19:1 with #FFFFFF (WCAG AA)
  onGold: "#FFFFFF",
  toggleOffTrack: "#857F73", // 3.96:1 with #FFFFFF (WCAG 1.4.11)
  toggleOffThumb: "#FFFFFF",
  goldBright: "#D99416",
  goldSoft: "#FDF2D8",
  goldText: "#7C4D00", // 7.20:1 on #FFFFFF / #FAF8F3
  starFill: "#B87200",
  starHalo: "rgba(217, 148, 22, 0.22)",
  crossInk: "#36435A",
  autoCrossInk: "#6B7890",
  danger: "#B91C1C",
  dangerActionBg: "#B91C1C", // 6.47:1 with #FFFFFF
  onDanger: "#FFFFFF",
  dangerSoft: "#FEE2E2",
  success: "#166534",
  successSoft: "#DCFCE7",
  hintBg: "#EEF2FF",
  hintBorder: "#4338CA",
  hintActionBg: "#4338CA", // 8.1:1 with #FFFFFF
  onHintAction: "#FFFFFF",
  hintText: "#312E81",
  hintTargetBg: "rgba(67, 56, 202, 0.16)",
  tabBg: "#FFFFFF",
  tabActive: "#9A6000", // 5.19:1 on #FFFFFF
  tabInactive: "#5B667A",
  bannerBg: "#F3EFE5",
  bannerDivider: "#DDD5C4",
  // 10 colorblind-safe low-saturation editorial tints paired with 2.5px ink borders
  regionTints: [
    "#E9F2E8", // soft sage
    "#E4EFFA", // pale sky
    "#FAEEE2", // warm apricot
    "#EFEAF8", // lavender mist
    "#FAF5DC", // butter cream
    "#F8E9EE", // dusty rose
    "#E2F4EE", // mint glass
    "#F3EDE1", // sand linen
    "#E4E5F9", // distinct periwinkle-iris
    "#F6E9E0", // peach clay
  ],
};

export const DARK_PALETTE: StargapPalette = {
  mode: "dark",
  bg: "#0E1526",
  surface: "#162038",
  surfaceAlt: "#1D2A47",
  ink: "#F3F5FA",
  muted: "#9EACC8",
  border: "#2A3A5C",
  regionBorder: "#E8EDF8",
  cellBorder: "#32446A",
  gold: "#F5C451",
  goldActionBg: "#F5C451", // 11.18:1 with #0E1526 (WCAG AAA)
  onGold: "#0E1526",
  toggleOffTrack: "#2A3A5C", // 6.80:1 with #CBD5EA (WCAG 1.4.11)
  toggleOffThumb: "#CBD5EA",
  goldBright: "#FCD36A",
  goldSoft: "#2C2617",
  goldText: "#FCD36A",
  starFill: "#F5C451",
  starHalo: "rgba(245, 196, 81, 0.24)",
  crossInk: "#CBD5EA",
  autoCrossInk: "#8A9BB8",
  danger: "#F87171",
  dangerActionBg: "#DC2626", // 4.83:1 with #FFFFFF
  onDanger: "#FFFFFF",
  dangerSoft: "#3B1B22",
  success: "#4ADE80",
  successSoft: "#143026",
  hintBg: "#1E2448",
  hintBorder: "#818CF8",
  hintActionBg: "#4F46E5", // 6.29:1 with #FFFFFF
  onHintAction: "#FFFFFF",
  hintText: "#E0E7FF",
  hintTargetBg: "rgba(129, 140, 248, 0.28)",
  tabBg: "#121B30",
  tabActive: "#F5C451",
  tabInactive: "#8F9FBE",
  bannerBg: "#0B1120",
  bannerDivider: "#223152",
  regionTints: [
    "#1C2D2B", // deep sage
    "#1A2B3F", // deep sky
    "#322620", // warm umber
    "#28223D", // deep plum
    "#312D1E", // muted ochre
    "#34222C", // muted rose
    "#1A312F", // deep teal
    "#272B36", // slate sand
    "#212548", // deep iris
    "#332523", // clay brown
  ],
};
