/** Design tokens. Every color, size and text style in the app comes from here. */

const mocha = {
  background: '#1E1E2E',
  card: '#262637',
  raised: '#313244',
  border: '#3A3B50',
  textPrimary: '#CDD6F4',
  textSecondary: '#BAC2DE',
  textMuted: '#A6ADC8',
  accent: '#B4BEFE',
  accentSubtle: 'rgba(180, 190, 254, 0.16)',
  onAccent: '#11111B',
  success: '#A6E3A1',
  warning: '#F9E2AF',
  error: '#F38BA8',
  errorSoft: 'rgba(243, 139, 168, 0.14)',
};

/** Latte's own lavender and red are too pale for text, so both are darkened to pass 4.5:1. */
const latte: ThemeColors = {
  background: '#EFF1F5',
  card: '#FFFFFF',
  raised: '#E2E5EC',
  border: '#CCD0DA',
  textPrimary: '#3F4259',
  textSecondary: '#4C4F69',
  textMuted: '#5C5F77',
  accent: '#4F62D6',
  accentSubtle: 'rgba(79, 98, 214, 0.12)',
  onAccent: '#FFFFFF',
  success: '#2F7D20',
  warning: '#8A5300',
  error: '#C20D34',
  errorSoft: 'rgba(194, 13, 52, 0.10)',
};

export type ThemeColors = typeof mocha;
export type ThemeMode = 'dark' | 'light';
export const themes: Record<ThemeMode, ThemeColors> = { dark: mocha, light: latte };

/** Colors that belong to photos and prints, and stay the same in both themes. */
export const onPhoto = { stamp: '#FFB45E', stampShadow: 'rgba(60, 16, 0, 0.9)', heart: '#FFFFFF', scrim: '#0B0B12', paper: '#F4F2EE', paperEdge: '#D5D2CB' };

/** The cat is black in both themes. Its edge is what makes it readable on a dark page. */
export const catColors = {
  fur: '#0E0E16',
  edge: { dark: '#7A7F9C', light: '#4A4D68' },
  ear: '#6B4A63',
  eye: '#F9E2AF',
  nose: '#F5A9C0',
  whisker: '#9399B2',
  collar: '#B4BEFE',
  camera: '#CDD6F4',
  lens: '#45475A',
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 };
export const radius = { photo: 6, control: 12, card: 16, round: 999 };
export const layout = { maxWidth: 560, gutter: 20, touch: 44, tabBar: 76 };

/** Springs for touch and travel. Reanimated skips them when the phone asks for reduced motion. */
// Always set the mass. Reanimated assumes 4, which wobbles for over a second.
export const springs = {
  press: { damping: 15, stiffness: 400, mass: 0.6 },
  pop: { damping: 12, stiffness: 260, mass: 1 },
  settle: { damping: 22, stiffness: 190, mass: 1 },
  paw: { damping: 17, stiffness: 190, mass: 1 },
  lead: { damping: 36, stiffness: 340, mass: 1 },
  trail: { damping: 26, stiffness: 170, mass: 1 },
};

export const displayFont = 'BricolageGrotesque_600SemiBold';

export const typography = {
  display: { fontFamily: displayFont, fontSize: 32, lineHeight: 40, letterSpacing: -0.6 },
  title: { fontFamily: displayFont, fontSize: 24, lineHeight: 32, letterSpacing: -0.3 },
  heading: { fontFamily: displayFont, fontSize: 18, lineHeight: 24 },
  body: { fontSize: 16, lineHeight: 24 },
  label: { fontSize: 15, lineHeight: 20, fontWeight: '600' as const },
  small: { fontSize: 14, lineHeight: 20 },
  caption: { fontSize: 13, lineHeight: 16 },
};
