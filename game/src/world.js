// The mountain's rules and state, with no drawing and no browser in it:
// nine seeded regions, one @ adventurer, the seed's one quest, gear that
// gates danger, and enemies that telegraph their next turn so every
// ordinary encounter is a real choice — strike, brace, throw a stone, or
// step aside and let the charge spend itself on scree, water or wind.
// act() plays one keyboard turn and returns what happened; the caller
// renders state and never reaches inside the rules.

import { COLS, ROWS, W, H, REGION_NAMES, START_REGION, SHRINE_REGION,
  QUESTS, GEAR, PLAYER, STONE_RANGE, ENEMIES } from './config.js';
import { createRandom, randInt } from './random.js';

export const ACT_MOVE = 'move';
export const ACT_WAIT = 'wait';
export const ACT_BRACE = 'brace';
export const ACT_THROW = 'throw';

const DIRS = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] };
const DIR_ARROW = { n: '\u2191', s: '\u2193', w: '\u2190', e: '\u2192' };

function regionIndex(rx, ry) { return ry * COLS + rx; }
function inBounds(x, y) { return x >= 0 && x < W && y >= 0 && y < H; }

/** Build one region's tiles: walls, a guaranteed cross of paths to the four
 *  gates, and terrain that belongs to this part of the pass. */
function buildTiles(random, index) {
  const tiles = [];
  for (let y = 0; y < H; y += 1) {
    const row = [];
    for (let x = 0; x < W; x += 1) {
      const edge = x === 0 || y === 0 || x === W - 1 || y === H - 1;
      row.push(edge ? '#' : (random() < 0.09 ? '#' : '.'));
    }
    tiles.push(row);
  }
  const midY = Math.floor(H / 2);
  const midX = Math.floor(W / 2);
  for (let x = 0; x < W; x += 1) tiles[midY][x] = '.';
  for (let y = 0; y < H; y += 1) tiles[y][midX] = '.';
  tiles[midY][0] = '<';
  tiles[midY][W - 1] = '>';
  tiles[0][midX] = '^';
  tiles[H - 1][midX] = 'v';
  const scatter = (glyph, count) => {
    for (let i = 0; i < count; i += 1) {
      const x = 2 + randInt(random, W - 4);
      const y = 2 + randInt(random, H - 4);
      if (tiles[y][x] === '.') tiles[y][x] = glyph;
    }
  };
  if (index === 1) scatter('~', 14); // Cold Ford: water stops charges
  if (index === 2) scatter('^', 16); // Scree Shelf
  if (index === 5) scatter('^', 6); // Wind Gate: some scree under the wind
  if (index === 7) scatter('^', 8); // Beast Den
  return tiles;
}

function freeTile(random, region, taken) {
  for (let tries = 0; tries < 80; tries += 1) {
    const x = 2 + randInt(random, W - 4);
    const y = 2 + randInt(random, H - 4);
    if (region.tiles[y][x] !== '.') continue;
    if (taken.some((t) => t.x === x && t.y === y)) continue;
    return { x, y };
  }
  return { x: Math.floor(W / 2), y: Math.floor(H / 2) };
}

function makeEnemy(kind, x, y) {
  return { kind, x, y, hp: ENEMIES[kind].hp, intent: null, luredTo: null, fled: false };
}

/** Create a whole run from a seed: the pass, the quest, the clue, the gear. */
export function createWorld(seed) {
  const random = createRandom(seed * 2654435761 + 97);
  const quest = QUESTS[((seed % 3) + 3) % 3];
  const regions = [];
  for (let i = 0; i < COLS * ROWS; i += 1) {
    regions.push({ index: i, name: REGION_NAMES[i], tiles: buildTiles(random, i),
      items: [], enemies: [], changed: false });
  }
  const placed = [];
  for (const [id, gear] of Object.entries(GEAR)) {
    const region = regions[gear.region];
    const spot = freeTile(random, region, placed);
    region.items.push({ id, x: spot.x, y: spot.y });
    placed.push(spot);
  }
  regions[SHRINE_REGION].items.push({ id: 'quest', x: W - 4, y: Math.floor(H / 2) });
  // Pebbles to throw: the cheapest tactical tool in the pass.
  for (const region of regions) {
    const spot = freeTile(random, region, placed);
    region.items.push({ id: 'stone', x: spot.x, y: spot.y });
    placed.push(spot);
  }
  const spawn = (index, kind, count) => {
    for (let i = 0; i < count; i += 1) {
      const spot = freeTile(random, regions[index], placed);
      regions[index].enemies.push(makeEnemy(kind, spot.x, spot.y));
      placed.push(spot);
    }
  };
  spawn(0, 'goat', 1);
  spawn(1, 'crow', 1);
  spawn(2, 'goat', 2);
  spawn(4, 'lurker', 2);
  spawn(5, 'goat', 1);
  spawn(5, 'crow', 1);
  spawn(6, 'goat', 1);
  spawn(7, 'goat', 2);
  spawn(7, 'crow', 1);
  spawn(8, 'goat', 1);

  const state = {
    seed, quest, regions,
    rx: START_REGION % COLS, ry: Math.floor(START_REGION / COLS),
    px: 2, py: Math.floor(H / 2),
    hp: PLAYER.maxHp, stones: PLAYER.startStones, focus: 0, braced: false,
    gear: [], turns: 0, kills: 0, visited: new Set([START_REGION]),
    questDone: false, over: false, won: false, passChanged: false,
    message: '', log: [],
  };
  say(state, `A weathered sign: "${quest.clue}"`);
  say(state, 'Gear opens the way: spikes for scree, lantern for dark, sword for teeth.');
  planIntents(state);
  return state;
}

export function currentRegion(state) {
  return state.regions[regionIndex(state.rx, state.ry)];
}

function say(state, text) {
  state.message = text;
  state.log.push(text);
  if (state.log.length > 4) state.log.shift();
}

function tileAt(state, x, y) {
  return currentRegion(state).tiles[y][x];
}

function enemyAt(state, x, y) {
  return currentRegion(state).enemies.find((e) => e.hp > 0 && !e.fled && e.x === x && e.y === y);
}

function passable(state, x, y) {
  if (!inBounds(x, y)) return false;
  const t = tileAt(state, x, y);
  return t !== '#';
}

function hasGear(state, id) { return state.gear.includes(id); }

/** What each enemy will do next turn. The renderer draws this as an arrow,
 *  so the player chooses with open eyes: that choice is the game. */
export function planIntents(state) {
  const region = currentRegion(state);
  for (const e of region.enemies) {
    if (e.hp <= 0 || e.fled) { e.intent = null; continue; }
    const dx = Math.sign(state.px - e.x);
    const dy = Math.sign(state.py - e.y);
    const dist = Math.abs(state.px - e.x) + Math.abs(state.py - e.y);
    if (e.luredTo) { e.intent = { type: 'lure', x: e.luredTo.x, y: e.luredTo.y }; continue; }
    if (e.kind === 'goat') {
      const aligned = (e.x === state.px && dist <= 4) || (e.y === state.py && dist <= 4);
      e.intent = aligned && dist > 1
        ? { type: 'charge', dir: e.x === state.px ? (state.py > e.y ? 's' : 'n') : (state.px > e.x ? 'e' : 'w') }
        : dist === 1 ? { type: 'bite' } : { type: 'stalk', dx, dy };
    } else if (e.kind === 'crow') {
      e.intent = dist === 1 ? { type: 'steal' } : { type: 'stalk', dx, dy };
    } else { // lurker
      e.intent = dist === 1 ? { type: 'bite' } : { type: 'stalk', dx, dy };
    }
  }
}

export function intentLabel(enemy) {
  if (!enemy.intent) return '';
  switch (enemy.intent.type) {
    case 'charge': return `charge ${DIR_ARROW[enemy.intent.dir]}`;
    case 'bite': return 'bite!';
    case 'steal': return 'steal!';
    case 'lure': return 'lured';
    default: return 'stalk';
  }
}

function hurtPlayer(state, amount, why) {
  if (state.braced && amount > 0) {
    amount = Math.max(0, amount - 1);
    say(state, `Braced: the ${why} lands for ${amount}.`);
  } else if (amount > 0) {
    say(state, `The ${why} hits you for ${amount}.`);
  }
  state.hp -= amount;
  if (state.hp <= 0) {
    state.hp = 0;
    state.over = true;
    state.won = false;
    say(state, 'The mountain keeps you.');
  }
}

function strike(state, enemy) {
  let dmg = hasGear(state, 'sword') ? PLAYER.swordStrike : PLAYER.strike;
  if (state.focus > 0) { dmg += 1; state.focus = 0; }
  enemy.hp -= dmg;
  if (enemy.hp <= 0) {
    state.kills += 1;
    say(state, `You drive off the ${ENEMIES[enemy.kind].name}. (+${dmg})`);
  } else {
    say(state, `You hit the ${ENEMIES[enemy.kind].name} for ${dmg}; it has ${enemy.hp} HP left.`);
  }
}

/** The pass changes behind you once the quest is settled: rockfall seals
 *  the easy line home and the return path grows teeth. */
function changeThePass(state) {
  if (state.passChanged) return;
  state.passChanged = true;
  const trail = state.regions[START_REGION];
  const fall = (region, x, y) => {
    region.tiles[y][x] = '#';
    region.rockfall = region.rockfall || [];
    region.rockfall.push({ x, y });
  };
  fall(trail, 8, 3);
  fall(trail, W - 9, H - 4);
  fall(trail, 14, Math.floor(H / 2) - 2);
  trail.changed = true;
  const stair = state.regions[6];
  fall(stair, 10, 4);
  fall(stair, 16, H - 5);
  stair.changed = true;
  const ambush = (index, kind, x, y) => {
    const region = state.regions[index];
    if (region.tiles[y][x] === '.') region.enemies.push(makeEnemy(kind, x, y));
  };
  ambush(4, 'lurker', 6, 4);
  ambush(3, 'goat', W - 5, Math.floor(H / 2) + 2);
  ambush(6, 'crow', 8, 8);
  say(state, 'Rockfall somewhere west. THE PASS HAS CHANGED — the way back is not the way in.');
}

function settleQuest(state) {
  state.questDone = true;
  say(state, state.quest.done);
  say(state, 'Now return west and leave by the Trailhead gate <.');
  changeThePass(state);
}

function pickupAt(state) {
  const region = currentRegion(state);
  const i = region.items.findIndex((it) => it.x === state.px && it.y === state.py);
  if (i < 0) return;
  const item = region.items[i];
  if (item.id === 'quest') {
    if (state.quest.id === 'beast' && !hasGear(state, 'sword')) {
      hurtPlayer(state, 3, 'beast');
      say(state, 'The beast mauls you. You need the short sword (Wind Gate).');
      return;
    }
    region.items.splice(i, 1);
    settleQuest(state);
    return;
  }
  region.items.splice(i, 1);
  if (item.id === 'stone') {
    state.stones += 1;
    say(state, `Picked up a throwing stone. (${state.stones} carried)`);
  } else if (item.id === 'tonic') {
    state.hp = Math.min(PLAYER.maxHp, state.hp + 4);
    say(state, 'Trail tonic. +4 HP.');
  } else {
    state.gear.push(item.id);
    say(state, `Picked up: ${GEAR[item.id].name} — ${GEAR[item.id].blurb}.`);
  }
}

function crossRegion(state, dx, dy) {
  const nrx = state.rx + dx;
  const nry = state.ry + dy;
  if (nrx < 0 && regionIndex(state.rx, state.ry) === START_REGION) {
    if (state.questDone) {
      state.over = true;
      state.won = true;
      say(state, 'You descend with the story settled. THE MOUNTAIN LETS YOU GO.');
    } else {
      say(state, 'The pass behind you is open, but the quest is not settled. Turn back.');
    }
    return;
  }
  if (nrx < 0 || nrx >= COLS || nry < 0 || nry >= ROWS) {
    say(state, 'Cliff. No way that way.');
    return;
  }
  state.rx = nrx;
  state.ry = nry;
  state.px = dx < 0 ? W - 2 : dx > 0 ? 1 : Math.floor(W / 2);
  state.py = dy < 0 ? H - 2 : dy > 0 ? 1 : Math.floor(H / 2);
  const index = regionIndex(nrx, nry);
  const first = !state.visited.has(index);
  state.visited.add(index);
  const region = currentRegion(state);
  if (state.questDone && region.changed) {
    say(state, `You re-enter ${region.name}. Rockfall has changed it since you left.`);
  } else {
    say(state, `You enter ${region.name} (region ${index + 1} of 9).`);
  }
  if (first && index === 4 && !hasGear(state, 'lantern')) {
    say(state, 'Dark. Without the storm lantern you see only two steps.');
  }
  if (first && index === 5) say(state, 'Wind shoves east here. Brace (B) or wear spikes to hold ground.');
}

/** Terrain and weather act after the player: scree slips, wind pushes. */
function applyGround(state) {
  const region = currentRegion(state);
  const t = tileAt(state, state.px, state.py);
  if (t === '^' && !hasGear(state, 'spikes')) {
    hurtPlayer(state, 1, 'scree');
    say(state, 'Scree slips under you (-1 HP, noise). Spikes would hold.');
    for (const e of region.enemies) {
      if (e.hp > 0) e.luredTo = { x: state.px, y: state.py };
    }
  }
  if (region.index === 5 && !state.braced && !hasGear(state, 'spikes')) {
    const nx = state.px + 1;
    if (passable(state, nx, state.py) && !enemyAt(state, nx, state.py)) {
      state.px = nx;
      say(state, 'The wind shoves you east.');
      pickupAt(state);
    }
  }
}

function enemyTurn(state) {
  const region = currentRegion(state);
  for (const e of region.enemies) {
    if (state.over) return;
    if (e.hp <= 0 || e.fled || !e.intent) continue;
    const dist = Math.abs(state.px - e.x) + Math.abs(state.py - e.y);
    if (e.intent.type === 'lure') {
      const dx = Math.sign(e.luredTo.x - e.x);
      const dy = Math.sign(e.luredTo.y - e.y);
      if (passable(state, e.x + dx, e.y) && !(e.x + dx === state.px && e.y === state.py)) e.x += dx;
      else if (passable(state, e.x, e.y + dy) && !(e.x === state.px && e.y + dy === state.py)) e.y += dy;
      if (e.x === e.luredTo.x && e.y === e.luredTo.y) e.luredTo = null;
    } else if (e.intent.type === 'charge') {
      const [dx, dy] = DIRS[e.intent.dir];
      let steps = 0;
      while (steps < 4) {
        const nx = e.x + dx;
        const ny = e.y + dy;
        if (nx === state.px && ny === state.py) {
          hurtPlayer(state, ENEMIES.goat.bite, 'charge');
          break;
        }
        if (!passable(state, nx, ny)) { say(state, 'The goat-thing slams into rock. It is winded.'); e.hp -= 1; break; }
        const ground = tileAt(state, nx, ny);
        e.x = nx; e.y = ny; steps += 1;
        if (ground === '~') { say(state, 'The charge dies in the ford. Water stops goats.'); break; }
        if (ground === '^') { say(state, 'The goat-thing skids on scree and loses the turn.'); break; }
      }
      if (e.hp <= 0) { state.kills += 1; say(state, 'The goat-thing does not get up.'); }
    } else if (e.intent.type === 'bite') {
      if (dist === 1) hurtPlayer(state, ENEMIES[e.kind].bite, ENEMIES[e.kind].name);
    } else if (e.intent.type === 'steal') {
      if (dist === 1) {
        if (state.stones > 0) { state.stones -= 1; say(state, 'The crow snatches a stone and is gone.'); }
        else say(state, 'The crow pecks at your pack and flees empty.');
        e.fled = true;
      }
    } else { // stalk
      const { dx, dy } = e.intent;
      const tryStep = (x, y) => {
        if (x === state.px && y === state.py) return false;
        if (!passable(state, x, y) || enemyAt(state, x, y)) return false;
        e.x = x; e.y = y; return true;
      };
      if (Math.abs(state.px - e.x) >= Math.abs(state.py - e.y)) {
        if (!tryStep(e.x + dx, e.y)) tryStep(e.x, e.y + dy);
      } else if (!tryStep(e.x, e.y + dy)) tryStep(e.x + dx, e.y);
    }
  }
  // Wind pushes enemies too — a free shove for a player who planned it.
  if (region.index === 5) {
    for (const e of region.enemies) {
      if (e.hp > 0 && !e.fled && passable(state, e.x + 1, e.y) && !enemyAt(state, e.x + 1, e.y)
        && !(e.x + 1 === state.px && e.y === state.py)) e.x += 1;
    }
  }
}

/**
 * Play one turn. `action` is {type, dir?}: move/strike toward dir, wait,
 * brace (block 1, gain Focus), or throw a stone toward dir (1 damage at
 * range, lures goats to the landing tile, scares crows off).
 */
export function act(state, action) {
  if (state.over) return state;
  state.turns += 1;
  state.braced = false;
  if (action.type === ACT_BRACE) {
    state.braced = true;
    state.focus = Math.min(2, state.focus + 1);
    say(state, `You brace. Next hit -1, Focus ${state.focus} (next strike +1).`);
  } else if (action.type === ACT_THROW) {
    if (state.stones <= 0) {
      say(state, 'No stones left. The pass is full of pebbles (,) — find one.');
    } else {
      state.stones -= 1;
      const [dx, dy] = DIRS[action.dir];
      let hit = null;
      let lx = state.px;
      let ly = state.py;
      for (let s = 1; s <= STONE_RANGE; s += 1) {
        const x = state.px + dx * s;
        const y = state.py + dy * s;
        if (!passable(state, x, y)) break;
        lx = x; ly = y;
        hit = enemyAt(state, x, y);
        if (hit) break;
      }
      if (hit) {
        hit.hp -= 1;
        if (hit.kind === 'crow') { hit.fled = true; say(state, 'Stone clips the crow — it flees the pass.'); }
        else if (hit.hp <= 0) { state.kills += 1; say(state, `Stone fells the ${ENEMIES[hit.kind].name}.`); }
        else say(state, `Stone cracks the ${ENEMIES[hit.kind].name} (${hit.hp} HP left).`);
      } else {
        say(state, 'The stone clatters down. Goats turn toward the noise.');
        for (const e of currentRegion(state).enemies) {
          if (e.kind === 'goat' && e.hp > 0) e.luredTo = { x: lx, y: ly };
        }
      }
    }
  } else if (action.type === ACT_MOVE) {
    const [dx, dy] = DIRS[action.dir];
    const nx = state.px + dx;
    const ny = state.py + dy;
    if (!inBounds(nx, ny)) {
      crossRegion(state, dx, dy);
    } else {
      const enemy = enemyAt(state, nx, ny);
      if (enemy) strike(state, enemy);
      else if (!passable(state, nx, ny)) say(state, 'Rock wall.');
      else {
        state.px = nx;
        state.py = ny;
        pickupAt(state);
      }
    }
  } else {
    say(state, 'You wait, watching the intents.');
  }
  if (!state.over) {
    applyGround(state);
    enemyTurn(state);
    planIntents(state);
  }
  return state;
}

/** The run's report card, shown when death or descent ends it. */
export function outcome(state) {
  return {
    won: state.won,
    headline: state.won ? 'THE MOUNTAIN LETS YOU GO' : 'THE MOUNTAIN KEEPS YOU',
    quest: state.questDone ? `${state.quest.title} — settled` : `${state.quest.title} — unsettled`,
    turns: state.turns,
    regionsSeen: state.visited.size,
    kills: state.kills,
    gear: state.gear.map((id) => GEAR[id].name),
    seed: state.seed,
  };
}
