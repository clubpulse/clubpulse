// SHIFTUP brand tokens — aligned with globals.css and Navbar.tsx
export const colors = {
  // Backgrounds
  background:   '#0A1024',     // --background (root bg)
  surface1:     '#121A36',     // --surface-1 (cards)
  surface2:     '#182349',     // --surface-2 (elevated)
  surface3:     'rgba(255,255,255,0.04)', // --surface-3

  // Legacy aliases (keep existing code working)
  navy:         '#0A1024',
  navyLight:    '#121A36',
  navyBorder:   'rgba(255,255,255,0.12)',

  // Brand primary (blue)
  brandPrimary:      '#C6FF1A',  // --brand-primary
  brandPrimaryLight: '#D6FF5A',  // --brand-primary-light (hover)
  brandPrimaryDim:   'rgba(198,255,26,0.14)', // --brand-primary-dim
  brandPrimaryDark:  '#26330A',  // --brand-primary-dark
  brandSky:          '#C6FF1A',  // --brand-sky (accent, "Pulse" colour)

  // Brand gold (Scores)
  gold:             '#C6FF1A',  // --brand-gold
  goldMuted:        '#A6D61A',  // --brand-gold-muted
  goldDim:          'rgba(198,255,26,0.12)',  // --brand-gold-dim
  goldBorder:       'rgba(198,255,26,0.35)',

  // Status
  success:    '#22C55E',   // --brand-green
  successDim: 'rgba(34,197,94,0.10)', // --brand-green-dim
  danger:     '#F87171',
  orange:     '#F97316',   // --brand-orange
  orangeDim:  'rgba(249,115,22,0.12)',

  // Cricket-red (user message bubble, legacy)
  red:         '#8B0000',

  // Text
  white:       '#FFFFFF',
  ink:         '#0A1024',      // text on lime
  text:        '#E8EDF5',      // --foreground
  textMuted:   'rgba(255,255,255,0.72)', // --fg-muted
  textSubtle:  'rgba(255,255,255,0.6)',  // --fg-subtle

  // Borders
  border:      'rgba(255,255,255,0.12)', // --border
  border2:     'rgba(255,255,255,0.04)', // --border2
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

// V8: panels, buttons and inputs are square-cornered (4), with 6 for the largest sheets. Only true pills (chips, avatars) use `pill`.
export const radius = { sm: 4, md: 4, lg: 6, xl: 6, pill: 999 };


export const hairline = 'rgba(255,255,255,0.08)';

// The heading face, Barlow Condensed like the website, loaded when the app starts (see
// app/_layout.tsx). Until it has loaded, text set in it shows in the phone's own font.
export const display = { semi: 'BarlowCondensed_600SemiBold', bold: 'BarlowCondensed_700Bold', heavy: 'BarlowCondensed_800ExtraBold' };

// Kept as a separate name for the pillar pages. It is the same face as `display`.
export const pillarDisplay = { semi: 'BarlowCondensed_600SemiBold', bold: 'BarlowCondensed_700Bold', heavy: 'BarlowCondensed_800ExtraBold' };

// The interface face, Inter, bundled with the app. One family name per weight: on Android a custom family ignores
// `fontWeight`, so weight is chosen by name. Until it has loaded, or if it fails, text shows in the phone's own font.
export const ui = { regular: 'Inter_400Regular', medium: 'Inter_500Medium', semi: 'Inter_600SemiBold', bold: 'Inter_700Bold' };

// Scoreboard numbers: Mark, ball speed, Scores balance, session counts, ratings, streaks.
export const statNum = { fontFamily: display.heavy, fontVariant: ['tabular-nums' as const], letterSpacing: -0.5 };

export const fonts = {
  regular: { fontFamily: ui.regular, fontSize: 15, color: colors.text },
  small:   { fontFamily: ui.regular, fontSize: 13, color: colors.textMuted as string },
  // Headings are set in Barlow Condensed (a condensed face reads smaller, so sizes run a step up).
  heading: { fontFamily: display.bold, fontSize: 24, color: colors.white },
  title:   { fontFamily: ui.semi, fontSize: 16, color: colors.white },
  big:     { fontFamily: display.heavy, fontSize: 44, color: colors.white },
};

// V7 supporting colours (Phase 10). Additive: nothing above changes. Navy stays the principal background;
// these are for panels, rules and light surfaces. Carbon #101211, Ivory #F5F4EF, Forest #10251E, Graphite #252925.
export const v7 = {
  carbon: '#101211',
  ivory: '#F5F4EF',
  forest: '#10251E',
  graphite: '#252925',
  // Restrained rule colours for panels on navy or carbon.
  rule: 'rgba(255,255,255,0.10)',
  ruleStrong: 'rgba(255,255,255,0.18)',
};

// Minimum touch target for anything tappable (Apple 44 pt, Android 48 dp). Use hitSlop where the visual is smaller.
export const touch = { min: 44, android: 48 };

// Tabular numerals for any figure that sits in a column or changes in place (Scores, counts, times, ratings).
export const tabularNums = { fontVariant: ['tabular-nums' as const] };
