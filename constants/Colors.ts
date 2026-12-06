/**
 * AFFORD Minimal Design System Colors & Theme Tokens
 * Primary canvas: Pure White (#FFFFFF)
 * Text: Near-Black (#111827) / Neutral Grey (#6B7280)
 * Actions: Monochrome Black & White with selective emotional Amber / Spark / Teal accents.
 */

// Light Mode Core Palette (White-First Monochrome + Selective Emotional Accents)
const pureWhite = '#FFFFFF';
const softSurface = '#F9FAFB';
const subtleGrayBg = '#F3F4F6';
const nearBlack = '#111827';
const neutralGrey = '#6B7280';
const mutedGrey = '#9CA3AF';
const lightBorder = '#E5E7EB';

// Dark Mode Core Palette (Clean Charcoal Monochrome)
const darkBackground = '#0C0F12';
const darkCard = '#15191E';
const darkSurface = '#1C2128';
const darkMainText = '#F9FAFB';
const darkSecondaryText = '#9CA3AF';
const darkBorder = '#252B33';

// Selective Minimal Accents (used sparingly for Effort, Spark, & Miss You states)
const primaryTeal = '#0F766E';
const warmAmber = '#D97706';
const warmFlame = '#EA580C';
const softRose = '#E11D48';
const emeraldAccent = '#059669';

export const BrandColors = {
  primary: nearBlack,
  primaryTeal,
  deepTeal: '#115E59',
  mint: '#F3F4F6',
  lightMint: '#F9FAFB',
  softBackground: pureWhite,
  darkPrimaryTeal: '#2DD4BF',
  darkMintAccent: '#99F6E4',

  // Minimal clean monochrome / subtle gradients
  primaryGradient: ['#111827', '#1F2937'] as const,
  tealGradient: ['#111827', '#1F2937'] as const,
  darkTealGradient: ['#1F2937', '#111827'] as const,
  mintGradient: ['#FFFFFF', '#F9FAFB'] as const,
  coralGradient: ['#111827', '#374151'] as const,
  violetGradient: ['#111827', '#374151'] as const,
  storyGradient: ['#111827', '#374151'] as const,
  closeFriendsGradient: ['#059669', '#047857'] as const,
  goldGradient: ['#D97706', '#EA580C'] as const,

  // Emotional Fire / Warmth atmospheres (subtle, predominantly white)
  effortQuietBg: ['#FFFFFF', '#F9FAFB'] as const,
  effortWarmingBg: ['#FFFFFF', '#FFFBEB'] as const,
  effortBurningBg: ['#FFFFFF', '#FFF7ED'] as const,
  effortStrongBg: ['#FFFFFF', '#FEF3C7'] as const,

  accentAmber: warmAmber,
  accentFlame: warmFlame,
  accentEmerald: emeraldAccent,
  heartRed: softRose,
  streakOrange: warmAmber,
  closeFriendsGreen: emeraldAccent,

  // Legacy aliases preserved
  primaryCoral: nearBlack,
  primaryRose: softRose,
  primarySunset: warmAmber,
  primaryViolet: nearBlack,
  accentPurple: nearBlack,
};

export const DesignTokens = {
  radius: {
    xs: 8,
    sm: 12,
    md: 16,
    lg: 20,
    xl: 24,
    pill: 999,
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
  },
  shadow: {
    cardLight: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.04,
      shadowRadius: 8,
      elevation: 1,
    },
    cardDark: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.25,
      shadowRadius: 10,
      elevation: 2,
    },
  },
};

export default {
  light: {
    text: nearBlack,
    textSecondary: neutralGrey,
    textMuted: mutedGrey,
    background: pureWhite,
    backgroundSecondary: softSurface,
    surface: pureWhite,
    card: pureWhite,
    cardBorder: lightBorder,
    cardHover: softSurface,
    inputBackground: subtleGrayBg,
    tint: nearBlack,
    deepTint: nearBlack,
    tintLight: subtleGrayBg,
    mint: subtleGrayBg,
    lightMint: softSurface,
    tabIconDefault: mutedGrey,
    tabIconSelected: nearBlack,
    tabBarBackground: 'rgba(255, 255, 255, 0.98)',
    border: lightBorder,
    accent: warmAmber,
    heartAccent: softRose,
    missYouHalo: 'rgba(234, 88, 12, 0.10)',
    missYouActive: warmFlame,
    glowColor: 'rgba(17, 24, 39, 0.08)',
    glassBackground: 'rgba(255, 255, 255, 0.95)',
    glassBorder: lightBorder,
    primaryBtnBg: nearBlack,
    primaryBtnText: pureWhite,
  },
  dark: {
    text: darkMainText,
    textSecondary: darkSecondaryText,
    textMuted: '#6B7280',
    background: darkBackground,
    backgroundSecondary: darkSurface,
    surface: darkCard,
    card: darkCard,
    cardBorder: darkBorder,
    cardHover: darkSurface,
    inputBackground: darkSurface,
    tint: darkMainText,
    deepTint: darkMainText,
    tintLight: 'rgba(255, 255, 255, 0.1)',
    mint: darkSurface,
    lightMint: darkSurface,
    tabIconDefault: '#6B7280',
    tabIconSelected: darkMainText,
    tabBarBackground: 'rgba(12, 15, 18, 0.97)',
    border: darkBorder,
    accent: '#F59E0B',
    heartAccent: '#FB7185',
    missYouHalo: 'rgba(245, 158, 11, 0.18)',
    missYouActive: '#F59E0B',
    glowColor: 'rgba(255, 255, 255, 0.08)',
    glassBackground: 'rgba(21, 25, 30, 0.94)',
    glassBorder: darkBorder,
    primaryBtnBg: pureWhite,
    primaryBtnText: nearBlack,
  },
};
