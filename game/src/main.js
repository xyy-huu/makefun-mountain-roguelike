// Boot: read the seed (or the screenshot scene) from the URL, build the
// world, wire the keyboard to the rules, and paint after every turn.
// ?seed=N fixes the mountain. ?shot=panel|fight|return|end stages that
// scene instead, paints it twice and sets window.__shotReady so a
// screenshot can be taken of the game's own render.

import { createWorld, act } from './world.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);
renderer.resize();
window.addEventListener('resize', () => { renderer.resize(); paint(); });

let state = shot
  ? stageShot(shot)
  : createWorld(Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 100000));

function paint() {
  renderer.draw(state);
  status.textContent = state.message;
}

if (shot) {
  let painted = 0;
  const paintTwice = () => {
    paint();
    painted += 1;
    if (painted < 2) requestAnimationFrame(paintTwice);
    else window.__shotReady = true;
  };
  requestAnimationFrame(paintTwice);
} else {
  createInput(
    (action) => { act(state, action); paint(); },
    () => { state = createWorld(Math.floor(Math.random() * 100000)); paint(); },
  );
  paint();
}
