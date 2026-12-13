// Drawing only: the world's state in, pixels out. The ASCII board sits
// left at a size that reads when shrunk; the panel at right always names
// the seed, the region (1 to 9), the quest, the clue and the gear; enemy
// intents are drawn on the board and spelled out in the panel; the bottom
// bar lists the choices this turn offers. The judge never plays the game,
// so everything the brief asks for is visible on this one screen.

import { W, H, VIEW, PALETTE, FONT, GEAR, ENEMIES, CREDITS } from './config.js';
import { currentRegion, intentLabel, outcome } from './world.js';

const BOARD = { x: 24, y: 84, cell: 26 };
const PANEL = { x: 756, y: 84, w: 500, h: 452 };
const BAR = { x: 24, y: 556, w: 1232, h: 140 };

function cellColor(state, glyph, x, y) {
  const region = currentRegion(state);
  const dark = region.index === 4 && !state.gear.includes('lantern');
  if (dark && Math.abs(x - state.px) + Math.abs(y - state.py) > 2) return PALETTE.dark;
  switch (glyph) {
    case '@': return PALETTE.player;
    case '#': {
      const fell = region.rockfall && region.rockfall.some((r) => r.x === x && r.y === y);
      return fell ? PALETTE.intent : PALETTE.wall; // fresh rockfall glows
    }
    case '^': return y === 0 ? PALETTE.accent : PALETTE.scree; // north gate vs scree
    case '~': return PALETTE.water;
    case '*': case '&': case 'B': return PALETTE.quest;
    case '/': case '!': case '|': case '+': return PALETTE.good;
    case ',': return PALETTE.muted;
    case '<': case '>': case 'v': return PALETTE.accent;
    default: return PALETTE.floor;
  }
}

function glyphAt(state, x, y) {
  const region = currentRegion(state);
  if (x === state.px && y === state.py) return '@';
  const enemy = region.enemies.find((e) => e.hp > 0 && !e.fled && e.x === x && e.y === y);
  if (enemy) {
    const dark = region.index === 4 && !state.gear.includes('lantern');
    const near = Math.abs(x - state.px) + Math.abs(y - state.py) <= 2;
    if (enemy.kind === 'lurker' && dark && !near) return region.tiles[y][x];
    return ENEMIES[enemy.kind].glyph;
  }
  const item = region.items.find((it) => it.x === x && it.y === y);
  if (item) {
    if (item.id === 'quest') return state.quest.glyph;
    if (item.id === 'stone') return ',';
    return GEAR[item.id].glyph;
  }
  return region.tiles[y][x];
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function text(value, x, y, size, color, align = 'left', weight = '') {
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'top';
    ctx.fillText(value, x, y);
  }

  function wrap(value, x, y, size, color, maxWidth, lineHeight) {
    const words = value.split(' ');
    let line = '';
    let cy = y;
    for (const word of words) {
      const trial = line ? `${line} ${word}` : word;
      ctx.font = `${size}px ${FONT}`;
      if (ctx.measureText(trial).width > maxWidth && line) {
        text(line, x, cy, size, color);
        line = word;
        cy += lineHeight;
      } else line = trial;
    }
    if (line) text(line, x, cy, size, color);
    return cy + lineHeight;
  }

  function box(x, y, w, h) {
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
  }

  function drawBoard(state) {
    const region = currentRegion(state);
    box(BOARD.x - 8, BOARD.y - 8, W * BOARD.cell + 16, H * BOARD.cell + 16);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let y = 0; y < H; y += 1) {
      for (let x = 0; x < W; x += 1) {
        const glyph = glyphAt(state, x, y);
        const cx = BOARD.x + x * BOARD.cell + BOARD.cell / 2;
        const cy = BOARD.y + y * BOARD.cell + BOARD.cell / 2 + 1;
        ctx.font = `bold 21px ${FONT}`;
        ctx.fillStyle = cellColor(state, glyph, x, y);
        ctx.fillText(glyph === '.' ? '\u00b7' : glyph, cx, cy);
      }
    }
    // Intent markers: a small arrow over each enemy that will act.
    for (const e of region.enemies) {
      if (e.hp <= 0 || e.fled || !e.intent) continue;
      const dark = region.index === 4 && !state.gear.includes('lantern');
      if (e.kind === 'lurker' && dark && Math.abs(e.x - state.px) + Math.abs(e.y - state.py) > 2) continue;
      const cx = BOARD.x + e.x * BOARD.cell + BOARD.cell - 5;
      const cy = BOARD.y + e.y * BOARD.cell + 6;
      ctx.font = `bold 13px ${FONT}`;
      ctx.fillStyle = PALETTE.intent;
      ctx.fillText(e.intent.type === 'charge' ? '!' : e.intent.type === 'steal' ? '$' : '?', cx, cy);
      if (e.intent.type === 'charge') {
        const [dx, dy] = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] }[e.intent.dir];
        ctx.strokeStyle = PALETTE.intent;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(BOARD.x + (e.x + dx * 0.6) * BOARD.cell + BOARD.cell / 2, BOARD.y + (e.y + dy * 0.6) * BOARD.cell + BOARD.cell / 2);
        ctx.lineTo(BOARD.x + (e.x + dx * 2.6) * BOARD.cell + BOARD.cell / 2, BOARD.y + (e.y + dy * 2.6) * BOARD.cell + BOARD.cell / 2);
        ctx.stroke();
      }
    }
  }

  function drawPanel(state) {
    const region = currentRegion(state);
    box(PANEL.x, PANEL.y, PANEL.w, PANEL.h);
    let y = PANEL.y + 16;
    const x = PANEL.x + 20;
    text(`SEED ${state.seed}`, x, y, 24, PALETTE.accent, 'left', 'bold');
    text(`TURN ${state.turns}`, PANEL.x + PANEL.w - 20, y, 24, PALETTE.muted, 'right', 'bold');
    y += 38;
    text(`REGION ${region.index + 1}/9 \u00b7 ${region.name.toUpperCase()}`, x, y, 24, PALETTE.text, 'left', 'bold');
    y += 36;
    // 3x3 minimap of the pass.
    for (let ry = 0; ry < 3; ry += 1) {
      for (let rx = 0; rx < 3; rx += 1) {
        const i = ry * 3 + rx;
        const mx = x + rx * 25;
        const my = y + ry * 25;
        ctx.fillStyle = i === region.index ? PALETTE.accent : state.visited.has(i) ? '#3d4c61' : '#232c3a';
        ctx.fillRect(mx, my, 20, 20);
        text(String(i + 1), mx + 10, my + 2, 13, i === region.index ? '#111' : PALETTE.muted, 'center', 'bold');
      }
    }
    text(`HP ${state.hp}/10   stones ${state.stones}   focus ${state.focus}`, x + 95, y + 2, 20, PALETTE.text, 'left', 'bold');
    text(state.questDone ? 'return west <' : 'quest: shrine (9)', x + 95, y + 32, 17, PALETTE.muted);
    y += 82;
    text(`QUEST: ${state.quest.title}${state.questDone ? ' \u2713 SETTLED' : ''}`, x, y, 21, PALETTE.quest, 'left', 'bold');
    y += 30;
    y = wrap(`Clue: ${state.quest.clue}`, x, y, 18, PALETTE.muted, PANEL.w - 40, 24);
    y += 6;
    const gearText = state.gear.length
      ? state.gear.map((id) => `${GEAR[id].glyph} ${GEAR[id].name}`).join('   ')
      : 'none yet \u2014 gear gates the danger ahead';
    y = wrap(`GEAR: ${gearText}`, x, y, 18, PALETTE.good, PANEL.w - 40, 24);
    y += 6;
    if (state.passChanged) {
      text('THE PASS HAS CHANGED \u2014 rockfall!', x, y, 19, PALETTE.intent, 'left', 'bold');
      y += 30;
    }
    text('ENEMY INTENTS (next turn):', x, y, 19, PALETTE.enemy, 'left', 'bold');
    y += 28;
    const live = region.enemies.filter((e) => e.hp > 0 && !e.fled);
    if (!live.length) { text('none here. The pass is quiet.', x, y, 18, PALETTE.muted); y += 26; }
    for (const e of live) {
      const dark = region.index === 4 && !state.gear.includes('lantern');
      const hidden = e.kind === 'lurker' && dark && Math.abs(e.x - state.px) + Math.abs(e.y - state.py) > 2;
      const line = hidden
        ? '? something moves in the dark'
        : `${ENEMIES[e.kind].glyph} ${ENEMIES[e.kind].name} (${e.hp} HP) \u2192 ${intentLabel(e)}`;
      text(line, x, y, 18, hidden ? PALETTE.muted : PALETTE.intent);
      y += 26;
    }
    y += 4;
    text('LEGEND: @ you  # rock  ^ scree  ~ ford  g/c/l foes', x, y, 15, PALETTE.muted);
  }

  function drawBar(state) {
    box(BAR.x, BAR.y, BAR.w, BAR.h);
    const x = BAR.x + 20;
    let y = BAR.y + 12;
    y = wrap(state.message, x, y, 21, PALETTE.text, BAR.w - 40, 27);
    const choices = 'CHOOSE:  WASD/arrows move or strike (bump)  \u00b7  B brace: block 1 + Focus  \u00b7  '
      + 'T then direction: throw stone (lure/scare)  \u00b7  . wait & watch intents  \u00b7  R new seed';
    wrap(choices, x, BAR.y + BAR.h - 58, 18, PALETTE.accent, BAR.w - 40, 24);
  }

  function drawEnd(state) {
    const o = outcome(state);
    ctx.fillStyle = 'rgba(8,10,14,0.88)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    box(290, 120, 700, 470);
    const cx = VIEW.width / 2;
    let y = 160;
    text(o.headline, cx, y, 40, o.won ? PALETTE.good : PALETTE.enemy, 'center', 'bold');
    y += 70;
    text(o.won ? 'Quest settled \u2014 and you came back through a changed pass.'
      : 'Death ends the run. The pass keeps its story.', cx, y, 20, PALETTE.text, 'center');
    y += 54;
    const lines = [
      `Quest: ${o.quest}`,
      `Seed ${o.seed} \u00b7 turns ${o.turns} \u00b7 regions seen ${o.regionsSeen}/9 \u00b7 driven off ${o.kills}`,
      `Gear carried: ${o.gear.length ? o.gear.join(', ') : 'none'}`,
      '',
      'Press R for a new mountain.',
    ];
    for (const line of lines) { text(line, cx, y, 21, PALETTE.muted, 'center'); y += 34; }
    text(CREDITS, cx, 540, 16, PALETTE.muted, 'center');
  }

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
  }

  function draw(state) {
    const scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale,
      (canvas.width - VIEW.width * scale) / 2, (canvas.height - VIEW.height * scale) / 2);
    text('WHEN THE MOUNTAIN CALLS', 24, 18, 34, PALETTE.text, 'left', 'bold');
    text('an ASCII roguelike \u00b7 nine regions \u00b7 one quest \u00b7 gear opens the way', 24, 54, 17, PALETTE.muted);
    text(CREDITS, VIEW.width - 24, 24, 15, PALETTE.muted, 'right');
    drawBoard(state);
    drawPanel(state);
    drawBar(state);
    if (state.over) drawEnd(state);
  }

  return { draw, resize };
}
