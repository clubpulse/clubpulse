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

export const radius = { sm: 8, md: 12, lg: 16, xl: 20, pill: 999 };

// The heading face, Bricolage Grotesque like the website and the logo, loaded when the app starts (see
// app/_layout.tsx). Until it has loaded, text set in it shows in the phone's own font.
export const display = { bold: 'BricolageGrotesque_700Bold', heavy: 'BricolageGrotesque_800ExtraBold' };

// Kept as a separate name for the pillar pages. It is the same face as `display`.
export const pillarDisplay = { bold: 'BricolageGrotesque_700Bold', heavy: 'BricolageGrotesque_800ExtraBold' };

export const fonts = {
  regular: { fontSize: 15, color: colors.text },
  small:   { fontSize: 13, color: colors.textMuted as string },
  // Headings are set in Bricolage Grotesque.
  heading: { fontFamily: display.bold, fontSize: 20, color: colors.white },
  title:   { fontSize: 16, fontWeight: '600' as const, color: colors.white },
  big:     { fontFamily: display.heavy, fontSize: 38, color: colors.white },
};
