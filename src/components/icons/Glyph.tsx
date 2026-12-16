// Animated icons that stand in for emoji. <Glyph e="cricket-bat-and-ball" /> draws the matching icon in a SHIFTUP
// colour, with a small motion that suits it (a flame flickers, a bell rings, a heart beats). An
// emoji with no good icon (faces, flags and so on) is shown as the emoji itself, so nothing is lost.
//
// No hooks, so it works in server and client components. Motion is CSS only (globals.css) and
// stops for visitors who ask for reduced motion.

import type { CSSProperties, ReactElement } from 'react';
import {
  BarChart3, Banknote, Bandage, Bell, Brush, Scissors, Book, BookOpen, Bot, Brain, Calendar, CalendarDays, Camera, Car, Check, CircleCheck, ClipboardList, Clapperboard,
  Coins, Compass, Construction, CreditCard, Dices, Dumbbell, Eye, FileText, Flag, Flame, Flower2, Footprints, Gamepad2, Gift, Goal,
  GraduationCap, Hammer, Hand, HandHeart, HandHelping, Handshake, Hash, Heart, HeartHandshake, HeartPulse, House, Landmark, Library,
  Lightbulb, Link as LinkIcon, Lock, Map as MapIcon, MapPin, Medal, Megaphone, MessageCircle, Moon, NotebookPen, PartyPopper, Pencil, Pin,
  Plane, Plus, PoundSterling, Puzzle, RefreshCw, Repeat, Ruler, ScanSearch, School, ScrollText, Search, Settings, Shirt, ShieldCheck,
  ShoppingBag, ShoppingCart, Shuffle, Siren, SlidersHorizontal, Skull, Smartphone, Sparkles, Sprout, Star, StickyNote, Swords, Tag, Target,
  Ticket, Tornado, TreePalm, TrendingDown, TrendingUp, Trophy, TriangleAlert, Upload, User, Users, Video, Vote, Wrench, X, Zap, CloudRain,
  Activity, Anchor, Armchair, ArrowUp, Bird, Castle, Circle, CircleDot, Cloud, DoorOpen, Drama, EyeOff, FerrisWheel, FolderOpen, Frown, Gem, Ghost, Globe, HardHat, Hourglass, Image, Layers, Leaf, Meh, MessageSquare, Microscope, Minus, MountainSnow, Orbit, Package, Palette, Paperclip, PenLine, Percent, PersonStanding, Receipt, Rocket, Scale, Smile, Snowflake, Telescope, Thermometer, ThumbsDown, ThumbsUp, Timer, TrainFront, Trash2, Wallet,
  AlarmClock, Crown, WandSparkles, Sandwich,
  type LucideIcon,
} from 'lucide-react';

type Motion = 'float' | 'beat' | 'twinkle' | 'ring' | 'flicker' | 'wiggle' | 'spin' | 'none';
type Def = { icon: LucideIcon | 'bat' | 'dot'; colour: string; motion: Motion; fill?: boolean };

const GOLD = '#C6FF1A', BLUE = '#60A5FA', GREEN = '#22C55E', RED = '#F87171', ORANGE = '#F97316', PINK = '#F472B6', TEAL = '#2DD4BF', PURPLE = '#A78BFA', AMBER = '#FBBF24', MUTED = '#94A3B8';

const d = (icon: Def['icon'], colour: string, motion: Motion = 'float', fill = false): Def => ({ icon, colour, motion, fill });

const MAP: Record<string, Def> = {
  'black-scissors': d(Scissors, TEAL, 'wiggle'), 'broom': d(Brush, ORANGE, 'wiggle'), 'cricket-bat-and-ball': d('bat', AMBER, 'wiggle'),
  'white-medium-star': d(Star, GOLD, 'twinkle', true), 'glowing-star': d(Star, GOLD, 'twinkle', true), 'sparkles': d(Sparkles, GOLD, 'twinkle'),
  'direct-hit': d(Target, RED, 'float'), 'trophy': d(Trophy, GOLD, 'wiggle'), 'sports-medal': d(Medal, GOLD, 'wiggle'),
  'military-medal': d(Medal, GOLD, 'wiggle'), 'first-place-medal': d(Medal, GOLD, 'wiggle'), 'second-place-medal': d(Medal, '#CBD5E1', 'wiggle'),
  'third-place-medal': d(Medal, '#D97706', 'wiggle'), 'clipboard': d(ClipboardList, BLUE), 'brain': d(Brain, PINK),
  'handshake': d(Handshake, BLUE), 'stadium': d(Landmark, BLUE), 'classical-building': d(Landmark, GOLD),
  'bank': d(Landmark, MUTED), 'wrapped-present': d(Gift, GOLD, 'wiggle'), 'bar-chart': d(BarChart3, TEAL),
  'chart-with-upwards-trend': d(TrendingUp, GREEN), 'chart-with-downwards-trend': d(TrendingDown, RED), 'graduation-cap': d(GraduationCap, TEAL),
  'shield': d(ShieldCheck, GREEN), 'high-voltage-sign': d(Zap, GOLD, 'flicker', true), 'collision-symbol': d(Zap, ORANGE, 'flicker', true),
  'lock': d(Lock, MUTED, 'none'), 'banknote-with-pound-sign': d(PoundSterling, GREEN), 'money-bag': d(Coins, GOLD),
  'coin': d(Coins, GOLD), 'money-with-wings': d(Banknote, GREEN), 'credit-card': d(CreditCard, BLUE),
  'admission-tickets': d(Ticket, GOLD), 'fire': d(Flame, ORANGE, 'flicker', true), 'party-popper': d(PartyPopper, PINK, 'wiggle'),
  'calendar': d(CalendarDays, BLUE), 'spiral-calendar-pad': d(Calendar, BLUE), 'flexed-biceps': d(Dumbbell, ORANGE, 'wiggle'),
  'weight-lifter': d(Dumbbell, ORANGE, 'wiggle'), 'movie-camera': d(Video, AMBER), 'clapper-board': d(Clapperboard, AMBER),
  'speech-balloon': d(MessageCircle, BLUE), 'hammer': d(Hammer, AMBER, 'wiggle'), 'robot-face': d(Bot, TEAL),
  'person-in-lotus-position': d(Flower2, PINK), 'pushpin': d(Pin, RED), 'school': d(School, TEAL),
  'gloves': d(Hand, AMBER), 'page-facing-up': d(FileText, BLUE), 'scroll': d(ScrollText, BLUE),
  'round-pushpin': d(MapPin, RED), 'mobile-phone': d(Smartphone, BLUE, 'none'), 'warning-sign': d(TriangleAlert, AMBER),
  'orange-heart': d(Heart, ORANGE, 'beat', true), 'heavy-black-heart': d(Heart, RED, 'beat', true), 'beating-heart': d(HeartPulse, PINK, 'beat'),
  'heart-with-ribbon': d(HeartHandshake, PINK, 'beat'), 'books': d(Library, TEAL), 'blue-book': d(Book, BLUE),
  'open-book': d(BookOpen, TEAL), 'shopping-bags': d(ShoppingBag, PINK), 'shopping-trolley': d(ShoppingCart, PINK),
  'left-pointing-magnifying-glass': d(Search, BLUE), 'sleuth-or-spy': d(ScanSearch, PURPLE), 'bust-in-silhouette': d(User, BLUE),
  'adult': d(User, BLUE), 'man': d(User, BLUE), 'girl': d(User, PINK),
  'standing-person': d(User, MUTED), 'busts-in-silhouette': d(Users, BLUE), 'family': d(Users, PURPLE),
  'gear': d(Settings, MUTED, 'spin'), 'pedestrian': d(Footprints, GREEN), 'runner': d(Footprints, GREEN),
  'athletic-shoe': d(Footprints, GREEN), 'hiking-boot': d(Footprints, GREEN), 'waving-hand-sign': d(Hand, AMBER, 'wiggle'),
  'happy-person-raising-one-hand': d(Hand, AMBER, 'wiggle'), 'person-raising-both-hands-in-celebration': d(HandHeart, PINK, 'wiggle'), 'clapping-hands-sign': d(HandHeart, GOLD, 'wiggle'),
  'palms-up-together': d(HandHelping, TEAL), 'billed-cap': d(GraduationCap, ORANGE), 'cyclone': d(Tornado, BLUE, 'spin'),
  'adhesive-bandage': d(Bandage, PINK), 'airplane': d(Plane, BLUE), 'cross-mark': d(X, RED, 'none'),
  'white-heavy-check-mark': d(CircleCheck, GREEN, 'none'), 'label': d(Tag, PINK), 'clockwise-rightwards-and-leftwards-open-circle-arrows': d(Repeat, BLUE),
  'anticlockwise-downwards-and-upwards-open-circle-arrows': d(RefreshCw, BLUE, 'spin'), 'link-symbol': d(LinkIcon, BLUE), 'memo': d(NotebookPen, BLUE),
  'spiral-note-pad': d(StickyNote, AMBER), 'white-up-pointing-index': d(Hand, AMBER, 'wiggle'), 't-shirt': d(Shirt, BLUE),
  'cheering-megaphone': d(Megaphone, ORANGE, 'wiggle'), 'public-address-loudspeaker': d(Megaphone, ORANGE, 'wiggle'), 'compass': d(Compass, BLUE, 'spin'),
  'slot-machine': d(Dices, PURPLE, 'wiggle'), 'game-die': d(Dices, PURPLE, 'wiggle'), 'input-symbol-for-numbers': d(Hash, BLUE),
  'eye': d(Eye, BLUE), 'control-knobs': d(SlidersHorizontal, BLUE), 'seedling': d(Sprout, GREEN),
  'outbox-tray': d(Upload, BLUE), 'electric-light-bulb': d(Lightbulb, GOLD, 'twinkle'), 'house-building': d(House, BLUE),
  'jigsaw-puzzle-piece': d(Puzzle, PURPLE), 'camera-with-flash': d(Camera, BLUE), 'camera': d(Camera, BLUE),
  'sleeping-symbol': d(Moon, PURPLE), 'toolbox': d(Wrench, AMBER), 'construction-sign': d(Construction, AMBER),
  'police-cars-revolving-light': d(Siren, RED, 'flicker'), 'automobile': d(Car, BLUE), 'triangular-ruler': d(Ruler, AMBER),
  'video-game': d(Gamepad2, PURPLE), 'joystick': d(Gamepad2, PURPLE), 'pencil': d(Pencil, AMBER),
  'crossed-swords': d(Swords, RED), 'bell': d(Bell, GOLD, 'ring'), 'world-map': d(MapIcon, GREEN),
  'cloud-with-rain': d(CloudRain, BLUE), 'twisted-rightwards-arrows': d(Shuffle, BLUE), 'chequered-flag': d(Flag, GREEN),
  'ballot-box-with-ballot': d(Vote, BLUE), 'goal-net': d(Goal, GREEN), 'heavy-plus-sign': d(Plus, GREEN),
  'skull-and-crossbones': d(Skull, MUTED), 'skull': d(Skull, MUTED), 'palm-tree': d(TreePalm, GREEN),
  'large-red-circle': d('dot', RED, 'none'), 'large-green-circle': d('dot', GREEN, 'none'), 'large-yellow-circle': d('dot', AMBER, 'none'),
  'large-orange-circle': d('dot', ORANGE, 'none'), 'large-blue-circle': d('dot', BLUE, 'none'), 'adult-scales': d(Scale, GOLD, 'float'),
  'adult-school': d(School, TEAL, 'float'), 'amphora': d(Package, AMBER, 'float'), 'anatomical-heart': d(Heart, PINK, 'beat'),
  'anchor': d(Anchor, BLUE, 'float'), 'artist-palette': d(Palette, PINK, 'float'), 'axe': d(Hammer, AMBER, 'wiggle'),
  'baseball': d(CircleDot, RED, 'float'), 'black-chess-pawn': d(Puzzle, PURPLE, 'float'), 'blue-heart': d(Heart, PINK, 'beat'),
  'bone': d(Activity, PINK, 'float'), 'boy': d(User, BLUE, 'float'), 'brick': d(Layers, ORANGE, 'float'),
  'bus': d(TrainFront, BLUE, 'float'), 'card-index-dividers': d(FolderOpen, AMBER, 'float'), 'chair': d(Armchair, MUTED, 'float'),
  'cloud': d(Cloud, BLUE, 'float'), 'comet': d(Orbit, PURPLE, 'spin'), 'confused-face': d(Meh, AMBER, 'float'),
  'couch-and-lamp': d(Armchair, MUTED, 'float'), 'crystal-ball': d(Sparkles, PURPLE, 'twinkle'), 'dash-symbol': d(Minus, MUTED, 'none'),
  'door': d(DoorOpen, AMBER, 'float'), 'duck': d(Bird, AMBER, 'float'), 'earth-globe-europe-africa': d(Globe, GREEN, 'float'),
  'eyes': d(Eye, BLUE, 'float'), 'face-palm': d(Meh, AMBER, 'float'), 'face-with-look-of-triumph': d(Smile, AMBER, 'float'),
  'face-with-open-mouth-and-cold-sweat': d(Frown, AMBER, 'float'), 'face-with-party-horn-and-party-hat': d(Smile, AMBER, 'float'), 'ferris-wheel': d(FerrisWheel, PINK, 'spin'),
  'flag-af': d(Flag, MUTED, 'none'), 'flag-au': d(Flag, MUTED, 'none'), 'flag-in': d(Flag, MUTED, 'none'),
  'flag-lk': d(Flag, MUTED, 'none'), 'flag-nz': d(Flag, MUTED, 'none'), 'flag-za': d(Flag, MUTED, 'none'),
  'footprints': d(Footprints, GREEN, 'float'), 'frame-with-picture': d(Image, AMBER, 'float'), 'full-moon-symbol': d(Moon, PURPLE, 'float'),
  'gem-stone': d(Gem, TEAL, 'twinkle'), 'globe-with-meridians': d(Globe, GREEN, 'float'), 'green-heart': d(Heart, PINK, 'beat'),
  'grimacing-face': d(Meh, AMBER, 'float'), 'heavy-black-heart-fire': d(Heart, PINK, 'beat'), 'heavy-multiplication-x': d(X, RED, 'none'),
  'helmet-with-white-cross': d(HardHat, AMBER, 'float'), 'herb': d(Leaf, GREEN, 'float'), 'hourglass-with-flowing-sand': d(Hourglass, AMBER, 'float'),
  'hundred-points-symbol': d(Percent, GOLD, 'twinkle'), 'ice-cube': d(Snowflake, BLUE, 'float'), 'japanese-castle': d(Castle, MUTED, 'float'),
  'japanese-ogre': d(Ghost, RED, 'float'), 'jar': d(Package, AMBER, 'float'), 'keycap-ten': d(Hash, BLUE, 'float'),
  'last-quarter-moon-symbol': d(Moon, PURPLE, 'float'), 'left-speech-bubble': d(MessageSquare, BLUE, 'float'), 'leg': d(Activity, PINK, 'float'),
  'man-girl': d(Users, PURPLE, 'float'), 'man-woman-girl': d(Users, PURPLE, 'float'), 'medium-white-circle': d(Circle, MUTED, 'none'),
  'microscope': d(Microscope, TEAL, 'float'), 'mountain': d(MountainSnow, GREEN, 'float'), 'neutral-face': d(Meh, AMBER, 'float'),
  'performing-arts': d(Drama, PINK, 'float'), 'person-doing-cartwheel': d(PersonStanding, GREEN, 'wiggle'), 'purse': d(Wallet, GREEN, 'float'),
  'railway-track': d(TrainFront, BLUE, 'float'), 'receipt': d(Receipt, BLUE, 'float'), 'right-pointing-magnifying-glass': d(Search, BLUE, 'float'),
  'ringed-planet': d(Orbit, PURPLE, 'spin'), 'rocket': d(Rocket, ORANGE, 'float'), 'safety-pin': d(Paperclip, AMBER, 'float'),
  'scales': d(Scale, GOLD, 'float'), 'see-no-evil-monkey': d(EyeOff, MUTED, 'float'), 'shrug': d(Meh, AMBER, 'float'),
  'sleeping-face': d(Meh, AMBER, 'float'), 'slightly-smiling-face': d(Smile, AMBER, 'float'), 'smiling-face-with-open-mouth-and-cold-sweat': d(Frown, AMBER, 'float'),
  'smiling-face-with-open-mouth-and-smiling-eyes': d(Smile, AMBER, 'float'), 'snow-capped-mountain': d(MountainSnow, GREEN, 'float'), 'snowflake': d(Snowflake, BLUE, 'float'),
  'speaking-head-in-silhouette': d(MessageCircle, BLUE, 'float'), 'spool-of-thread': d(Paperclip, AMBER, 'float'), 'steam-locomotive': d(TrainFront, BLUE, 'float'),
  'stopwatch': d(Timer, AMBER, 'float'), 'straight-ruler': d(Ruler, AMBER, 'float'), 'tear-off-calendar': d(Calendar, BLUE, 'float'),
  'telescope': d(Telescope, PURPLE, 'float'), 'thermometer': d(Thermometer, RED, 'float'), 'thinking-face': d(Meh, AMBER, 'float'),
  'thumbs-down-sign': d(ThumbsDown, RED, 'none'), 'thumbs-up-sign': d(ThumbsUp, GREEN, 'wiggle'), 'ticket': d(Ticket, GOLD, 'float'),
  'top-hat': d(GraduationCap, MUTED, 'float'), 'upwards-black-arrow': d(ArrowUp, GREEN, 'none'), 'victory-hand': d(Hand, AMBER, 'wiggle'),
  'video-camera': d(Video, AMBER, 'float'), 'wastebasket': d(Trash2, MUTED, 'none'), 'waving-black-flag': d(Flag, MUTED, 'none'),
  'white-sun-with-small-cloud': d(Cloud, BLUE, 'float'), 'white-up-pointing-backhand-index': d(Hand, AMBER, 'wiggle'), 'wood': d(Hammer, AMBER, 'wiggle'),
  'writing-hand': d(PenLine, BLUE, 'float'),
  'alarm-clock': d(AlarmClock, AMBER, 'ring'), 'butter': d(Sandwich, AMBER, 'float'), 'crown': d(Crown, GOLD, 'wiggle'),
  'magic-wand': d(WandSparkles, PURPLE, 'twinkle'), 'smiling-face-with-horns': d(Ghost, PURPLE, 'float'),
};

const strip = (e: string) => e.trim();
const LOOKUP = new Map(Object.entries(MAP).map(([k, v]) => [strip(k), v]));

// Icons by name, so new screens never write an emoji. Each name points at an entry above.
const NAMES: Record<string, string> = {
  heart: 'orange-heart', brain: 'brain', repeat: 'clockwise-rightwards-and-leftwards-open-circle-arrows', moon: 'sleeping-symbol', dumbbell: 'flexed-biceps', support: 'handshake',
  lock: 'lock', trophy: 'trophy', target: 'direct-hit', check: 'white-heavy-check-mark', book: 'books', bat: 'cricket-bat-and-ball', lightbulb: 'electric-light-bulb',
  video: 'movie-camera', chart: 'bar-chart', shield: 'shield', warning: 'warning-sign', camera: 'camera-with-flash', run: 'runner', hand: 'waving-hand-sign',
};
for (const [name, emoji] of Object.entries(NAMES)) { const def = LOOKUP.get(strip(emoji)); if (def) LOOKUP.set(name, def); }

export function hasGlyph(e: string): boolean { return LOOKUP.has(strip(e.trim())); }

type Props = {
  /** The emoji to draw an icon for */
  e: string;
  /** A number of pixels, or a CSS length. The default follows the surrounding text size. */
  size?: number | string;
  /** Turn the motion off, or force a different one. Default is the icon's own motion. */
  motion?: Motion;
  /** Colour override; otherwise each icon has its own */
  colour?: string;
  title?: string;
  style?: CSSProperties;
};

export function Glyph({ e, size = '1.2em', motion, colour, title, style }: Props): ReactElement {
  // A name with no icon draws a neutral dot. A name is never printed as text.
  const found = LOOKUP.get(strip(e.trim()));
  const def: Def = found ?? { icon: 'dot', colour: MUTED, motion: 'none' };
  const m = motion ?? def.motion;
  const c = colour ?? def.colour;
  const common = {
    className: `gl gl-${m}`,
    style: { display: 'inline-flex', flexShrink: 0, ...style } as CSSProperties,
    role: title ? ('img' as const) : undefined,
    'aria-label': title,
    'aria-hidden': title ? undefined : true,
  };
  if (def.icon === 'bat') {
    // A cricket bat and ball; no icon set has one
    return (
      <span {...common}>
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
          <path d="M14.5 3.5l6 6-9.2 9.2a2.2 2.2 0 01-3.1 0l-2.9-2.9a2.2 2.2 0 010-3.1z" fill={`${c}33`} />
          <path d="M6.3 15.2L3 18.5" />
          <circle cx="19" cy="19" r="2.2" fill={`${c}66`} />
        </svg>
      </span>
    );
  }
  if (def.icon === 'dot') {
    return <span {...common}><svg width={size} height={size} viewBox="0 0 24 24"><circle cx="12" cy="12" r="6" fill={c} /></svg></span>;
  }
  const Icon = def.icon;
  return (
    <span {...common}>
      <Icon size={size} color={c} strokeWidth={2} fill={def.fill ? `${c}55` : 'none'} />
    </span>
  );
}
