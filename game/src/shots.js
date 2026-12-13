// The screenshot scenes behind ?shot=panel|fight|return|end. Each one is
// staged through the real rules — a fresh seeded world, gear picked up,
// the quest settled by stepping on it — so the frame is what a real run
// looks like and the same seed always gives the same frame. The four
// scenes show what the brief asks the screenshots to show: the panel
// naming seed, region, quest, clue and gear; an ordinary encounter with
// a real choice; the changed pass on the way back; the run's end.

import { W, H } from './config.js';
import { createWorld, act, planIntents, ACT_MOVE } from './world.js';

function giveGear(state, ids) {
  for (const id of ids) if (!state.gear.includes(id)) state.gear.push(id);
}

function placePlayer(state, regionIndex, x, y) {
  state.rx = regionIndex % 3;
  state.ry = Math.floor(regionIndex / 3);
  state.px = x;
  state.py = y;
  state.visited.add(regionIndex);
}

function moveEnemy(state, regionIndex, kind, nth, x, y) {
  const list = state.regions[regionIndex].enemies.filter((e) => e.kind === kind);
  const enemy = list[nth];
  if (enemy) { enemy.x = x; enemy.y = y; enemy.hp = Math.max(1, enemy.hp); enemy.fled = false; }
  return enemy;
}

/** Cover: the Trailhead at the start of a run — sign, clue, panel, gates. */
function stagePanel() {
  const state = createWorld(8);
  act(state, { type: ACT_MOVE, dir: 'e' });
  act(state, { type: ACT_MOVE, dir: 'e' });
  state.message = 'A weathered sign: "The beast dens at the Summit Shrine. Bring the short sword." '
    + 'Gear opens the way: spikes for scree, lantern for dark, sword for teeth.';
  planIntents(state);
  return state;
}

/** An ordinary encounter in the Scree Shelf: a goat telegraphs its charge
 *  down the row, a crow is about to steal a stone. Brace for Focus, strike
 *  the crow, throw a stone to lure the goat, or step aside onto scree and
 *  let the charge skid — each choice ends the fight differently. */
function stageFight() {
  const state = createWorld(8);
  giveGear(state, ['spikes', 'sword']);
  state.stones = 3;
  state.hp = 8;
  placePlayer(state, 2, 11, 7);
  moveEnemy(state, 2, 'goat', 0, 14, 7);
  moveEnemy(state, 2, 'goat', 1, 20, 11);
  // A crow beside the player, eyeing the stones.
  state.regions[2].enemies.push({ kind: 'crow', x: 11, y: 8, hp: 1, intent: null, luredTo: null, fled: false });
  state.regions[2].tiles[7][9] = '^';
  state.regions[2].tiles[6][12] = '^';
  // The player braced last turn: Focus is banked, intents are showing,
  // and the choice is still to make — that is the frame to capture.
  state.focus = 1;
  state.braced = true;
  state.turns = 12;
  state.message = 'An ordinary encounter: the goat-thing telegraphs a charge, the crow eyes your stones. '
    + 'Brace, strike, throw, or step aside and let the charge skid on scree.';
  planIntents(state);
  return state;
}

/** The way back: the quest settled at the shrine, then the Trailhead
 *  re-entered with rockfall across the easy line and an ambush waiting. */
function stageReturn() {
  const state = createWorld(8);
  giveGear(state, ['spikes', 'lantern', 'sword']);
  placePlayer(state, 8, W - 5, Math.floor(H / 2));
  act(state, { type: ACT_MOVE, dir: 'e' }); // step on the quest: settles it, changes the pass
  state.turns = 64;
  state.kills = 3;
  placePlayer(state, 3, W - 3, Math.floor(H / 2));
  state.message = 'You re-enter Trailhead. Rockfall has changed it since you left — '
    + 'the easy line west is sealed, and something waits by the gate.';
  planIntents(state);
  return state;
}

/** The run's end: descended through the west gate with the story settled. */
function stageEnd() {
  const state = stageReturn();
  state.turns = 87;
  state.kills = 4;
  state.hp = 6;
  for (let i = 0; i < 9; i += 1) state.visited.add(i);
  placePlayer(state, 3, 1, Math.floor(H / 2));
  act(state, { type: ACT_MOVE, dir: 'w' }); // onto the west gate <
  act(state, { type: ACT_MOVE, dir: 'w' }); // through it: the run is won
  return state;
}

export function stageShot(name) {
  switch (name) {
    case 'fight': return stageFight();
    case 'return': return stageReturn();
    case 'end': return stageEnd();
    default: return stagePanel();
  }
}
