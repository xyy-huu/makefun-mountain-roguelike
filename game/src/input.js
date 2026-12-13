// Keyboard turns: WASD or arrows move (bumping an enemy strikes it),
// B braces, T arms a stone throw that the next direction key aims,
// . waits, R starts a new seed. One press is one turn — nothing moves
// on a timer, so every choice is made with the intents in view.

import { ACT_MOVE, ACT_WAIT, ACT_BRACE, ACT_THROW } from './world.js';

const DIR_KEYS = {
  KeyW: 'n', ArrowUp: 'n',
  KeyS: 's', ArrowDown: 's',
  KeyA: 'w', ArrowLeft: 'w',
  KeyD: 'e', ArrowRight: 'e',
};

export function createInput(onAction, onRestart) {
  let throwArmed = false;
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (event.code === 'KeyR') { throwArmed = false; onRestart(); return; }
    if (event.code === 'KeyT') { throwArmed = true; event.preventDefault(); return; }
    if (event.code === 'KeyB') { throwArmed = false; onAction({ type: ACT_BRACE }); return; }
    if (event.code === 'Period' || event.code === 'Space') {
      throwArmed = false;
      onAction({ type: ACT_WAIT });
      event.preventDefault();
      return;
    }
    const dir = DIR_KEYS[event.code];
    if (dir) {
      onAction({ type: throwArmed ? ACT_THROW : ACT_MOVE, dir });
      throwArmed = false;
      event.preventDefault();
    }
  });
  return { throwArmed: () => throwArmed };
}
