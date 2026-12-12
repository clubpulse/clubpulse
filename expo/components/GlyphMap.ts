// The icon map for the pillar pages: which vector icon, colour and motion each page's emoji key draws.
// Plain data with no React, so tests can check it. The website's Glyph map (src/components/icons/Glyph.tsx) is the source.

export type Motion = 'float' | 'beat' | 'twinkle' | 'ring' | 'flicker' | 'wiggle' | 'spin' | 'none';
type Def = { set: 'f' | 'm'; name: string; colour: string; motion: Motion };

// The website's palette
export const MUTED_COLOUR = '#94A3B8';
const GOLD = '#EFC84A', BLUE = '#F8509A', GREEN = '#22C55E', ORANGE = '#F97316', PINK = '#F0E2BE', TEAL = '#F0364F', PURPLE = '#A78BFA', AMBER = '#C6FF1A', MUTED = '#94A3B8', RED = '#F87171';
const f = (name: string, colour: string, motion: Motion = 'float'): Def => ({ set: 'f', name, colour, motion });
const m = (name: string, colour: string, motion: Motion = 'float'): Def => ({ set: 'm', name, colour, motion });

/** Every icon a pillar page uses, matching what the website shows for the same page. */
export const GLYPHS: Record<string, Def> = {
  '☝️': m('hand-pointing-up', AMBER, 'wiggle'), '✅': f('check-circle', GREEN, 'none'), '✨': m('shimmer', GOLD, 'twinkle'), '➕': f('plus', GREEN),
  '⭐': m('star', GOLD, 'twinkle'), '🎁': f('gift', GOLD, 'wiggle'), '🎓': m('school', TEAL), '🎟️': m('ticket-confirmation-outline', GOLD),
  '🎥': f('video', AMBER), '🎬': f('film', AMBER), '📄': f('file-text', BLUE), '🎯': f('target', RED), '🏅': f('award', GOLD, 'wiggle'), '🏆': m('trophy-outline', GOLD, 'wiggle'),
  '🏏': m('cricket', AMBER, 'wiggle'), '🏟️': m('bank-outline', BLUE), '🏷️': f('tag', PINK), '👁️': f('eye', BLUE),
  '👛': m('wallet-outline', GREEN), '👪': f('users', PURPLE), '💬': f('message-circle', BLUE), '📈': f('trending-up', GREEN),
  '📊': f('bar-chart-2', TEAL), '📋': f('clipboard', BLUE), '📚': m('bookshelf', TEAL), '📣': m('bullhorn-outline', ORANGE, 'wiggle'),
  '🛡️': f('shield', RED),
  '🔁': f('repeat', BLUE), '🔒': f('lock', MUTED, 'none'), '🔔': f('bell', GOLD, 'ring'), '🔢': f('hash', BLUE),
  '🔥': m('fire', ORANGE, 'flicker'), '🔨': m('hammer', AMBER, 'wiggle'), '🕵️': m('magnify-scan', PURPLE), '🕹️': m('gamepad-variant-outline', PURPLE),
  '🗓️': f('calendar', BLUE), '🙌': m('hand-heart-outline', PINK, 'wiggle'), '🤝': m('handshake-outline', BLUE), '🧑‍🏫': m('human-male-board', TEAL),
  '🧘': m('flower-outline', PINK), '🧠': m('brain', PINK), '🧡': m('heart', ORANGE, 'beat'), '🧭': f('compass', BLUE, 'spin'), '🩹': m('bandage', PINK),
};

// The menu names two of its tiles by a font icon instead of an emoji; the website shows these emoji for the same pages
const ALIAS: Record<string, string> = { chatbubbles: '💬', flag: '🎯', star: '⭐' };

const strip = (e: string) => e.replace(/️/g, '');
const LOOKUP = new Map(Object.entries(GLYPHS).map(([k, v]) => [strip(k), v]));
export const glyphFor = (e: string): Def | undefined => LOOKUP.get(strip(ALIAS[e] ?? e));
export const hasGlyph = (e: string): boolean => !!glyphFor(e);
