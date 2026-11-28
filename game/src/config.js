// Every tuning number of UPHEAVAL in one place: the cavern's size, its block kinds, the Lamplighter's
// body and how long the dark gives you. Tiles are the unit of length, seconds the unit of time.

/** The fixed simulation step, in seconds. */
export const STEP = 1 / 60;
/** The drawing surface in pixels; the canvas is scaled to the window. */
export const VIEW = { width: 1280, height: 720 };
/** One tile on screen, in pixels. */
export const TILE = 28;
/** The cavern in tiles: an upside-down roof island over a floor island, with open dark between. */
export const WORLD = { width: 72, height: 44, floorSurface: 32, ceilingEdge: 11 };
/** How many shards a cavern hides, and how long the Lamplighter has to dig them out. */
export const SHARDS = 7;
export const RUN_SECONDS = 150;
/** Seconds gravity must settle before it can be flipped again: the one rule that answers to you. */
export const FLIP_COOLDOWN = 1.05;
/** How long the screen keeps shaking and flashing after a flip, in seconds. */
export const FLIP_FX = 0.32;
/** Every this many seconds each loose block slides one tile the way gravity pulls. */
export const FALL_EVERY = 0.11;

export const AIR = 0;
export const MOSS = 1;
export const LOAM = 2;
export const GRANITE = 3;
export const AMBER = 4;
export const SHARD = 5;
export const LAVA = 6;
export const WALL = 7;

/**
 * Each block kind: name, fill, shade (its lower edge), light (its upper edge), whether it is solid,
 * whether gravity moves it when nothing holds it, and the glow it casts, if any.
 */
export const BLOCKS = [
  { name: 'Air', color: null, shade: null, light: null, solid: false, loose: false, glow: null },
  { name: 'Moss', color: '#3f9558', shade: '#2b6b41', light: '#6cc87e', solid: true, loose: false, glow: null },
  { name: 'Loam', color: '#7d5636', shade: '#5a3b24', light: '#9a6a48', solid: true, loose: false, glow: null },
  { name: 'Granite', color: '#5e6773', shade: '#454d58', light: '#7c8794', solid: true, loose: false, glow: null },
  { name: 'Amber', color: '#e0b055', shade: '#a97a2b', light: '#ffe3a1', solid: true, loose: true, glow: 'rgba(255, 200, 90, 0.3)' },
  { name: 'Shard', color: '#5fe8dd', shade: '#2f9d97', light: '#c9fff9', solid: true, loose: false, glow: 'rgba(95, 232, 221, 0.5)' },
  { name: 'Glowmelt', color: '#ff5424', shade: '#c9330a', light: '#ffd28a', solid: false, loose: false, glow: 'rgba(255, 84, 36, 0.5)' },
  { name: 'Deepwall', color: '#161d26', shade: '#10161d', light: '#232d39', solid: true, loose: false, glow: null },
];

/** The blocks the Lamplighter can place, in hotbar order (keys 1 to 3). */
export const HOTBAR = [LOAM, GRANITE, AMBER];

/** What each block leaves in the satchel when it is dug out. */
export const YIELD = { [MOSS]: LOAM, [LOAM]: LOAM, [GRANITE]: GRANITE, [AMBER]: AMBER };

export const PLAYER = { width: 0.72, height: 1.62, speed: 6.4, jump: 12.4, gravity: 34, reach: 4.9 };
export const BEST_KEY = 'upheaval-best';
