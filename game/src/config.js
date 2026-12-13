// When the Mountain Calls — every tuning number, name and colour in one place.
// The pass is a 3x3 grid of regions; each region is a fixed ASCII board the
// renderer scales to the window, so no rule depends on the screen size.

export const COLS = 3;
export const ROWS = 3;
export const W = 27; // tiles across one region
export const H = 15; // tiles down one region

/** Region names in reading order; index 3 (Trailhead) is where a run starts. */
export const REGION_NAMES = [
  'Pine Teeth', 'Cold Ford', 'Scree Shelf',
  'Trailhead', 'Lantern Hollow', 'Wind Gate',
  'Broken Stair', 'Beast Den', 'Summit Shrine',
];
export const START_REGION = 3;
export const SHRINE_REGION = 8;

/** The seed's one quest: seed % 3 picks which of these waits at the shrine. */
export const QUESTS = [
  { id: 'relic', glyph: '*', title: 'Recover the relic',
    clue: 'The relic glints at the Summit Shrine, far east and high.',
    done: 'You lift the relic. It is heavier than guilt.' },
  { id: 'curse', glyph: '&', title: 'Break the curse',
    clue: 'A curse-stone mutters at the Summit Shrine, far east and high.',
    done: 'You break the curse-stone. The wind stops whispering.' },
  { id: 'beast', glyph: 'B', title: 'Drive out the beast',
    clue: 'The beast dens at the Summit Shrine. Bring the short sword.',
    done: 'With the sword you drive out the beast.' },
];

/** Gear found in the pass; each piece gates one kind of danger. */
export const GEAR = {
  spikes: { glyph: '/', name: 'climbing spikes', region: 0,
    blurb: 'cross scree ^ without slipping' },
  lantern: { glyph: '!', name: 'storm lantern', region: 1,
    blurb: 'lights Lantern Hollow, reveals lurkers' },
  sword: { glyph: '|', name: 'short sword', region: 5,
    blurb: 'strike for 2, needed against the beast' },
  tonic: { glyph: '+', name: 'trail tonic', region: 6,
    blurb: 'drink at once: +4 HP' },
};

export const PLAYER = { maxHp: 10, strike: 1, swordStrike: 2, startStones: 2 };
export const STONE_RANGE = 3;

/** Enemy kinds. Each one telegraphs its next turn, so every ordinary
 *  encounter is a choice: strike, brace, throw, or step aside. */
export const ENEMIES = {
  goat: { glyph: 'g', name: 'goat-thing', hp: 3, bite: 1,
    blurb: 'telegraphs a charge in a straight line' },
  crow: { glyph: 'c', name: 'pass crow', hp: 1, bite: 0,
    blurb: 'steals a stone or tonic, then flees' },
  lurker: { glyph: 'l', name: 'hollow lurker', hp: 2, bite: 2,
    blurb: 'invisible in the dark until it is beside you' },
};

export const VIEW = { width: 1280, height: 720 };
export const PALETTE = {
  backdrop: '#0d1117', panel: '#161c26', panelEdge: '#33415599',
  text: '#e8eef4', muted: '#93a4b5', accent: '#f2c94c',
  player: '#ffd94d', wall: '#5b6b7d', floor: '#2b3542',
  scree: '#c9a86a', water: '#4fa8d8', dark: '#0a0d12',
  enemy: '#e5534b', intent: '#ff9d5c', good: '#7ee2a0', quest: '#e8b4ff',
};
export const FONT = 'ui-monospace, "Cascadia Mono", Consolas, monospace';
export const CREDITS = 'Original ASCII code & art by xyy-huu\u2019s agent \u00b7 no external assets';
