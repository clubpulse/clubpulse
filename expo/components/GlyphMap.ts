// The icon map for the pillar pages: which vector icon, colour and motion each page's emoji key draws.
// Plain data with no React, so tests can check it. The website's Glyph map (src/components/icons/Glyph.tsx) is the source.

export type Motion = 'float' | 'beat' | 'twinkle' | 'ring' | 'flicker' | 'wiggle' | 'spin' | 'none';
type Def = { set: 'f' | 'm'; name: string; colour: string; motion: Motion };

// The website's palette
export const MUTED_COLOUR = '#94A3B8';
const GOLD = '#C6FF1A', BLUE = '#60A5FA', GREEN = '#22C55E', ORANGE = '#F97316', PINK = '#F472B6', TEAL = '#2DD4BF', PURPLE = '#A78BFA', AMBER = '#FBBF24', MUTED = '#94A3B8', RED = '#F87171';
const f = (name: string, colour: string, motion: Motion = 'float'): Def => ({ set: 'f', name, colour, motion });
const m = (name: string, colour: string, motion: Motion = 'float'): Def => ({ set: 'm', name, colour, motion });

/** Every icon a pillar page uses, matching what the website shows for the same page. */
export const GLYPHS: Record<string, Def> = {
  'white-up-pointing-index': m('hand-pointing-up', AMBER, 'wiggle'), 'white-heavy-check-mark': f('check-circle', GREEN, 'none'), 'sparkles': m('shimmer', GOLD, 'twinkle'),
  'heavy-plus-sign': f('plus', GREEN), 'white-medium-star': m('star', GOLD, 'twinkle'), 'wrapped-present': f('gift', GOLD, 'wiggle'),
  'graduation-cap': m('school', TEAL), 'admission-tickets': m('ticket-confirmation-outline', GOLD), 'movie-camera': f('video', AMBER),
  'clapper-board': f('film', AMBER), 'page-facing-up': f('file-text', BLUE), 'direct-hit': f('target', RED),
  'sports-medal': f('award', GOLD, 'wiggle'), 'trophy': m('trophy-outline', GOLD, 'wiggle'), 'cricket-bat-and-ball': m('cricket', AMBER, 'wiggle'),
  'stadium': m('bank-outline', BLUE), 'label': f('tag', PINK), 'eye': f('eye', BLUE),
  'purse': m('wallet-outline', GREEN), 'family': f('users', PURPLE), 'speech-balloon': f('message-circle', BLUE),
  'chart-with-upwards-trend': f('trending-up', GREEN), 'bar-chart': f('bar-chart-2', TEAL), 'clipboard': f('clipboard', BLUE),
  'books': m('bookshelf', TEAL), 'cheering-megaphone': m('bullhorn-outline', ORANGE, 'wiggle'), 'shield': f('shield', RED),
  'clockwise-rightwards-and-leftwards-open-circle-arrows': f('repeat', BLUE), 'lock': f('lock', MUTED, 'none'), 'bell': f('bell', GOLD, 'ring'),
  'input-symbol-for-numbers': f('hash', BLUE), 'fire': m('fire', ORANGE, 'flicker'), 'hammer': m('hammer', AMBER, 'wiggle'),
  'sleuth-or-spy': m('magnify-scan', PURPLE), 'joystick': m('gamepad-variant-outline', PURPLE), 'spiral-calendar-pad': f('calendar', BLUE),
  'person-raising-both-hands-in-celebration': m('hand-heart-outline', PINK, 'wiggle'), 'handshake': m('handshake-outline', BLUE), 'adult-school': m('human-male-board', TEAL),
  'person-in-lotus-position': m('flower-outline', PINK), 'brain': m('brain', PINK), 'orange-heart': m('heart', ORANGE, 'beat'),
  'compass': f('compass', BLUE, 'spin'), 'adhesive-bandage': m('bandage', PINK), 'shopping-trolley': f('shopping-cart', TEAL),
  'mobile-phone': f('smartphone', BLUE), 'robot-face': m('robot-outline', PURPLE), 't-shirt': m('tshirt-crew-outline', PINK),
  'party-popper': m('party-popper', GOLD, 'twinkle'), 'second-place-medal': m('medal-outline', MUTED, 'wiggle'), 'third-place-medal': m('medal-outline', ORANGE, 'wiggle'),
  'large-red-circle': m('circle', RED, 'none'), 'large-yellow-circle': m('circle', AMBER, 'none'), 'large-green-circle': m('circle', GREEN, 'none'),
  'medium-white-circle': m('circle', MUTED, 'none'), 'sleeping-symbol': m('sleep', MUTED), 'man-girl': m('account-child-outline', PURPLE),
  'warning-sign': f('alert-triangle', AMBER, 'none'), 'camera-with-flash': f('camera', BLUE), 'slightly-smiling-face': f('smile', AMBER),
  'coin': m('circle-multiple-outline', GOLD), 'round-pushpin': f('map-pin', RED, 'none'), 'money-bag': m('cash', GREEN),
  'open-book': f('book-open', TEAL), 'runner': m('run', GREEN), 'artist-palette': m('palette-outline', PINK),
  'athletic-shoe': m('shoe-sneaker', BLUE), 'grimacing-face': m('emoticon-sad-outline', AMBER), 'clapping-hands-sign': m('hand-clap', GOLD, 'wiggle'),
  'collision-symbol': m('lightning-bolt', AMBER, 'twinkle'), 'duck': m('duck', AMBER), 'waving-hand-sign': m('hand-wave-outline', AMBER, 'wiggle'),
  'flexed-biceps': m('arm-flex-outline', ORANGE), 'waving-black-flag': m('flag-variant-outline', MUTED, 'none'), 'palm-tree': m('palm-tree', GREEN),
  'toolbox': m('toolbox-outline', BLUE), 'shopping-bags': m('shopping-outline', PINK), 'airplane': m('airplane', BLUE, 'none'),
  'adult': f('user', BLUE, 'float'), 'adult-scales': f('shield', GOLD, 'float'), 'amphora': f('package', AMBER, 'float'),
  'anatomical-heart': f('heart', PINK, 'beat'), 'anchor': f('anchor', BLUE, 'float'), 'anticlockwise-downwards-and-upwards-open-circle-arrows': f('refresh-cw', BLUE, 'spin'),
  'automobile': f('truck', BLUE, 'float'), 'axe': f('tool', AMBER, 'wiggle'), 'ballot-box-with-ballot': f('check-square', BLUE, 'float'),
  'bank': f('home', GOLD, 'float'), 'banknote-with-pound-sign': f('dollar-sign', GREEN, 'float'), 'baseball': f('disc', RED, 'float'),
  'beating-heart': f('heart', PINK, 'beat'), 'billed-cap': f('award', ORANGE, 'float'), 'black-chess-pawn': f('grid', PURPLE, 'float'),
  'black-scissors': f('scissors', TEAL, 'wiggle'), 'blue-book': f('book', BLUE, 'float'), 'blue-heart': f('heart', PINK, 'beat'),
  'bone': f('activity', PINK, 'float'), 'boy': f('user', BLUE, 'float'), 'brick': f('layers', ORANGE, 'float'),
  'broom': f('tool', AMBER, 'wiggle'), 'bus': f('truck', BLUE, 'float'), 'bust-in-silhouette': f('user', BLUE, 'float'),
  'busts-in-silhouette': f('users', PURPLE, 'float'), 'calendar': f('calendar', BLUE, 'float'), 'camera': f('camera', BLUE, 'float'),
  'card-index-dividers': f('folder', AMBER, 'float'), 'chair': f('home', MUTED, 'float'), 'chart-with-downwards-trend': f('trending-down', RED, 'float'),
  'chequered-flag': f('flag', GREEN, 'none'), 'classical-building': f('home', GOLD, 'float'), 'cloud': f('cloud', BLUE, 'float'),
  'cloud-with-rain': f('cloud-rain', BLUE, 'float'), 'comet': f('compass', PURPLE, 'spin'), 'confused-face': f('meh', AMBER, 'float'),
  'construction-sign': f('alert-triangle', AMBER, 'float'), 'control-knobs': f('sliders', BLUE, 'float'), 'couch-and-lamp': f('home', MUTED, 'float'),
  'credit-card': f('credit-card', BLUE, 'float'), 'cross-mark': f('x', RED, 'none'), 'crossed-swords': f('x', RED, 'float'),
  'crystal-ball': f('star', PURPLE, 'twinkle'), 'cyclone': f('refresh-cw', BLUE, 'spin'), 'dash-symbol': f('minus', MUTED, 'none'),
  'door': f('log-in', AMBER, 'float'), 'earth-globe-europe-africa': f('globe', GREEN, 'float'), 'electric-light-bulb': f('sun', GOLD, 'twinkle'),
  'eyes': f('eye', BLUE, 'float'), 'face-palm': f('meh', AMBER, 'float'), 'face-with-look-of-triumph': f('smile', AMBER, 'float'),
  'face-with-open-mouth-and-cold-sweat': f('frown', AMBER, 'float'), 'face-with-party-horn-and-party-hat': f('smile', AMBER, 'float'), 'ferris-wheel': f('star', PINK, 'spin'),
  'first-place-medal': f('award', GOLD, 'wiggle'), 'flag-af': f('flag', MUTED, 'none'), 'flag-au': f('flag', MUTED, 'none'),
  'flag-in': f('flag', MUTED, 'none'), 'flag-lk': f('flag', MUTED, 'none'), 'flag-nz': f('flag', MUTED, 'none'),
  'flag-za': f('flag', MUTED, 'none'), 'footprints': f('activity', GREEN, 'float'), 'frame-with-picture': f('image', AMBER, 'float'),
  'full-moon-symbol': f('moon', PURPLE, 'float'), 'game-die': f('grid', PURPLE, 'wiggle'), 'gear': f('settings', MUTED, 'spin'),
  'gem-stone': f('award', TEAL, 'twinkle'), 'girl': f('user', BLUE, 'float'), 'globe-with-meridians': f('globe', GREEN, 'float'),
  'gloves': f('user-check', AMBER, 'float'), 'glowing-star': f('star', GOLD, 'twinkle'), 'goal-net': f('target', GREEN, 'float'),
  'green-heart': f('heart', PINK, 'beat'), 'happy-person-raising-one-hand': f('user', BLUE, 'float'), 'heart-with-ribbon': f('heart', PINK, 'beat'),
  'heavy-black-heart': f('heart', PINK, 'beat'), 'heavy-black-heart-fire': f('heart', PINK, 'beat'), 'heavy-multiplication-x': f('x', RED, 'none'),
  'helmet-with-white-cross': f('shield', AMBER, 'float'), 'herb': f('feather', GREEN, 'float'), 'high-voltage-sign': f('zap', GOLD, 'flicker'),
  'hiking-boot': f('activity', GREEN, 'float'), 'hourglass-with-flowing-sand': f('clock', AMBER, 'float'), 'house-building': f('layers', ORANGE, 'float'),
  'hundred-points-symbol': f('percent', GOLD, 'twinkle'), 'ice-cube': f('wind', BLUE, 'float'), 'japanese-castle': f('home', MUTED, 'float'),
  'japanese-ogre': f('alert-circle', RED, 'float'), 'jar': f('package', AMBER, 'float'), 'jigsaw-puzzle-piece': f('grid', PURPLE, 'float'),
  'keycap-ten': f('hash', BLUE, 'float'), 'large-blue-circle': f('circle', BLUE, 'none'), 'large-orange-circle': f('circle', ORANGE, 'none'),
  'last-quarter-moon-symbol': f('moon', PURPLE, 'float'), 'left-pointing-magnifying-glass': f('search', BLUE, 'float'), 'left-speech-bubble': f('message-square', BLUE, 'float'),
  'leg': f('activity', PINK, 'float'), 'link-symbol': f('link', BLUE, 'float'), 'man': f('user', BLUE, 'float'),
  'man-woman-girl': f('users', PURPLE, 'float'), 'memo': f('edit-2', BLUE, 'float'), 'microscope': f('search', TEAL, 'float'),
  'military-medal': f('award', GOLD, 'wiggle'), 'money-with-wings': f('dollar-sign', GREEN, 'float'), 'mountain': f('triangle', GREEN, 'float'),
  'neutral-face': f('meh', AMBER, 'float'), 'outbox-tray': f('upload', BLUE, 'float'), 'palms-up-together': f('user-check', AMBER, 'wiggle'),
  'pedestrian': f('user', BLUE, 'float'), 'pencil': f('edit-2', AMBER, 'float'), 'performing-arts': f('smile', PINK, 'float'),
  'person-doing-cartwheel': f('activity', GREEN, 'wiggle'), 'police-cars-revolving-light': f('alert-circle', RED, 'flicker'), 'public-address-loudspeaker': f('volume-2', ORANGE, 'wiggle'),
  'pushpin': f('map-pin', RED, 'float'), 'railway-track': f('truck', BLUE, 'float'), 'receipt': f('file-text', BLUE, 'float'),
  'right-pointing-magnifying-glass': f('search', BLUE, 'float'), 'ringed-planet': f('compass', PURPLE, 'spin'), 'rocket': f('navigation', ORANGE, 'float'),
  'safety-pin': f('paperclip', AMBER, 'float'), 'scales': f('shield', GOLD, 'float'), 'school': f('award', TEAL, 'float'),
  'scroll': f('file-text', BLUE, 'float'), 'see-no-evil-monkey': f('eye-off', MUTED, 'float'), 'seedling': f('feather', GREEN, 'float'),
  'shrug': f('meh', AMBER, 'float'), 'skull': f('alert-circle', MUTED, 'none'), 'skull-and-crossbones': f('alert-circle', MUTED, 'none'),
  'sleeping-face': f('meh', AMBER, 'float'), 'slot-machine': f('grid', PURPLE, 'wiggle'), 'smiling-face-with-open-mouth-and-cold-sweat': f('frown', AMBER, 'float'),
  'smiling-face-with-open-mouth-and-smiling-eyes': f('smile', AMBER, 'float'), 'snow-capped-mountain': f('triangle', GREEN, 'float'), 'snowflake': f('wind', BLUE, 'float'),
  'speaking-head-in-silhouette': f('message-circle', BLUE, 'float'), 'spiral-note-pad': f('folder', AMBER, 'float'), 'spool-of-thread': f('paperclip', AMBER, 'float'),
  'standing-person': f('user', BLUE, 'float'), 'steam-locomotive': f('truck', BLUE, 'float'), 'stopwatch': f('clock', AMBER, 'float'),
  'straight-ruler': f('crosshair', AMBER, 'float'), 'tear-off-calendar': f('calendar', BLUE, 'float'), 'telescope': f('search', PURPLE, 'float'),
  'thermometer': f('thermometer', RED, 'float'), 'thinking-face': f('meh', AMBER, 'float'), 'thumbs-down-sign': f('thumbs-down', RED, 'none'),
  'thumbs-up-sign': f('thumbs-up', GREEN, 'wiggle'), 'ticket': f('tag', GOLD, 'float'), 'top-hat': f('award', MUTED, 'float'),
  'triangular-ruler': f('crosshair', AMBER, 'float'), 'twisted-rightwards-arrows': f('shuffle', BLUE, 'float'), 'upwards-black-arrow': f('arrow-up', GREEN, 'none'),
  'victory-hand': f('user-check', AMBER, 'wiggle'), 'video-camera': f('video', AMBER, 'float'), 'video-game': f('play', PURPLE, 'float'),
  'wastebasket': f('trash-2', MUTED, 'none'), 'weight-lifter': f('activity', ORANGE, 'wiggle'), 'white-sun-with-small-cloud': f('cloud', BLUE, 'float'),
  'white-up-pointing-backhand-index': f('user-check', AMBER, 'wiggle'), 'wood': f('tool', AMBER, 'wiggle'), 'world-map': f('map', GREEN, 'float'),
  'writing-hand': f('edit-2', BLUE, 'float'),
  'alarm-clock': f('clock', AMBER, 'ring'), 'butter': f('package', AMBER, 'float'), 'crown': f('award', GOLD, 'wiggle'),
  'magic-wand': f('star', PURPLE, 'twinkle'), 'smiling-face-with-horns': f('alert-circle', PURPLE, 'float'),
};

// The menu names two of its tiles by a font icon instead of an emoji; the website shows these emoji for the same pages
const ALIAS: Record<string, string> = { chatbubbles: 'speech-balloon', flag: 'direct-hit', star: 'white-medium-star' };

const strip = (e: string) => e.trim();
const LOOKUP = new Map(Object.entries(GLYPHS).map(([k, v]) => [strip(k), v]));
export const glyphFor = (e: string): Def | undefined => LOOKUP.get(strip(ALIAS[e] ?? e));
export const hasGlyph = (e: string): boolean => !!glyphFor(e);
