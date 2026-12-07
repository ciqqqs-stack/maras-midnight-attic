// Drawing only: the world's state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred, the margin
// filled with the backdrop colour. Everything is painted in code — flat
// shapes, gradients and canvas text — so the game ships no image files and
// loads nothing over the network. The room is one painted scene: a round
// window on the night bay, a sea chest, a grandfather clock, and Mara the
// clockmaker's apprentice with her lantern, above a dialogue box and an
// inventory strip with two slots.

import { DIALOGUE, FIELD, FONT, FONT_UI, HOTSPOTS, INVENTORY, ITEMS, PALETTE, SLOT } from './config.js';
import { inventorySlots } from './input.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_SOLVED = 'solved';

/** Hotspot glow centres, where the pulsing rings sit. */
const GLOW_AT = {
  window: { x: 640, y: 148 },
  chest: { x: 190, y: 504 },
  clock: { x: 1088, y: 342 },
};

/** Fixed stars in the window sky, so the night is the same every frame. */
const STARS = [
  [578, 84], [612, 66], [664, 78], [700, 104], [586, 128], [716, 140],
  [630, 96], [690, 66], [560, 108], [724, 92], [648, 60], [600, 150],
];

function roundRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, font) {
    const key = `${size}|${font || FONT}`;
    if (!fonts.has(key)) fonts.set(key, `${size}px ${font || FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  /** Word-wrap `value` to lines of at most `maxWidth` at `size`. */
  function wrap(value, maxWidth, size) {
    context.font = `${size}px ${FONT}`;
    const words = value.split(' ');
    const lines = [];
    let line = '';
    for (const word of words) {
      const next = line === '' ? word : `${line} ${word}`;
      if (context.measureText(next).width > maxWidth && line !== '') {
        lines.push(line);
        line = word;
      } else line = next;
    }
    if (line !== '') lines.push(line);
    return lines;
  }

  function drawWall() {
    context.fillStyle = PALETTE.wall;
    context.fillRect(0, 0, FIELD.width, 560);
    context.fillStyle = PALETTE.wallDark;
    context.fillRect(0, 0, FIELD.width, 26);
    // Roof beams slanting down from the top corners.
    context.fillStyle = PALETTE.beam;
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(210, 0);
    context.lineTo(0, 150);
    context.closePath();
    context.fill();
    context.beginPath();
    context.moveTo(1280, 0);
    context.lineTo(1070, 0);
    context.lineTo(1280, 150);
    context.closePath();
    context.fill();
    // Wainscot line.
    context.fillStyle = PALETTE.wood;
    context.fillRect(0, 452, FIELD.width, 10);
  }

  function drawWindow(state, time) {
    const cx = 640;
    const cy = 148;
    const radius = 98;
    context.save();
    context.beginPath();
    context.arc(cx, cy, radius, 0, Math.PI * 2);
    context.clip();
    const sky = context.createLinearGradient(0, cy - radius, 0, cy + radius);
    sky.addColorStop(0, PALETTE.skyDeep);
    sky.addColorStop(1, PALETTE.sky);
    context.fillStyle = sky;
    context.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    // Stars, twinkling gently.
    for (let index = 0; index < STARS.length; index += 1) {
      const [sx, sy] = STARS[index];
      const twinkle = 0.5 + 0.5 * Math.sin(time * 1.7 + index * 1.3);
      context.fillStyle = `rgba(244, 234, 210, ${0.35 + 0.55 * twinkle})`;
      context.beginPath();
      context.arc(sx, sy, index % 3 === 0 ? 2.4 : 1.5, 0, Math.PI * 2);
      context.fill();
    }
    // Moon with a soft glow.
    context.fillStyle = PALETTE.moonGlow;
    context.beginPath();
    context.arc(688, 96, 30, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.moon;
    context.beginPath();
    context.arc(688, 96, 20, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(190, 175, 140, 0.7)';
    context.beginPath();
    context.arc(682, 90, 4, 0, Math.PI * 2);
    context.arc(694, 102, 3, 0, Math.PI * 2);
    context.fill();
    // Sea and the far cliff with the lighthouse.
    context.fillStyle = PALETTE.sea;
    context.fillRect(cx - radius, 196, radius * 2, radius);
    context.fillStyle = PALETTE.cliff;
    context.beginPath();
    context.moveTo(716, 246);
    context.lineTo(760, 200);
    context.lineTo(760, 246);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.lighthouse;
    context.fillRect(748, 168, 12, 34);
    context.fillStyle = PALETTE.flame;
    context.beginPath();
    context.arc(754, 164, 5, 0, Math.PI * 2);
    context.fill();
    // The beam, sweeping slowly once the clock wakes the light.
    if (state.beamOn) {
      const angle = -0.5 + 0.45 * Math.sin(time * 0.5);
      context.save();
      context.translate(754, 164);
      context.rotate(angle);
      const beam = context.createLinearGradient(0, 0, -150, 0);
      beam.addColorStop(0, 'rgba(255, 232, 150, 0.8)');
      beam.addColorStop(1, 'rgba(255, 232, 150, 0)');
      context.fillStyle = beam;
      context.beginPath();
      context.moveTo(0, -7);
      context.lineTo(-150, -34);
      context.lineTo(-150, 26);
      context.lineTo(0, 7);
      context.closePath();
      context.fill();
      context.restore();
    }
    context.restore();
    // Window frame and sill.
    context.strokeStyle = PALETTE.woodLight;
    context.lineWidth = 10;
    context.beginPath();
    context.arc(cx, cy, radius, 0, Math.PI * 2);
    context.stroke();
    context.strokeStyle = PALETTE.wood;
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(cx - radius, cy);
    context.lineTo(cx + radius, cy);
    context.moveTo(cx, cy - radius);
    context.lineTo(cx, cy + radius);
    context.stroke();
    context.fillStyle = PALETTE.woodLight;
    context.fillRect(cx - radius - 12, cy + radius - 4, radius * 2 + 24, 12);
  }

  function drawFloor() {
    context.fillStyle = PALETTE.floor;
    context.fillRect(0, 462, FIELD.width, 98);
    context.fillStyle = PALETTE.floorDark;
    for (let y = 486; y < 560; y += 24) context.fillRect(0, y, FIELD.width, 2);
    context.strokeStyle = PALETTE.floorLine;
    context.lineWidth = 2;
    for (let x = 90; x < FIELD.width; x += 150) {
      context.beginPath();
      context.moveTo(x, 462);
      context.lineTo(x - 24, 560);
      context.stroke();
    }
    // Rug under Mara and the cat.
    context.fillStyle = PALETTE.rug;
    roundRect(context, 430, 486, 420, 66, 10);
    context.fill();
    context.fillStyle = PALETTE.rugInner;
    roundRect(context, 446, 496, 388, 46, 8);
    context.fill();
    context.strokeStyle = PALETTE.rugEdge;
    context.lineWidth = 3;
    roundRect(context, 458, 504, 364, 30, 6);
    context.stroke();
  }

  function drawBookshelf() {
    context.fillStyle = PALETTE.wood;
    context.fillRect(300, 250, 150, 212);
    context.fillStyle = PALETTE.woodLight;
    context.fillRect(308, 258, 134, 196);
    const bookColors = ['#7a4a3a', '#4a6b7a', '#6b7a4a', '#8a6a2a', '#5a4a7a', '#7a3a4a'];
    for (let shelf = 0; shelf < 3; shelf += 1) {
      const y = 266 + shelf * 64;
      for (let book = 0; book < 6; book += 1) {
        context.fillStyle = bookColors[(shelf * 6 + book) % bookColors.length];
        const lean = book === 5 ? -6 : 0;
        context.fillRect(316 + book * 21 + lean, y, 15, 44);
      }
      context.fillStyle = PALETTE.wood;
      context.fillRect(308, y + 44, 134, 8);
    }
    // A small brass telescope on the top shelf.
    context.fillStyle = PALETTE.brass;
    context.fillRect(330, 236, 70, 8);
    context.fillRect(396, 232, 14, 16);
  }

  function drawChest(state) {
    const open = state.chestOpen;
    context.fillStyle = PALETTE.wood;
    roundRect(context, 72, 500, 236, 56, 8);
    context.fill();
    context.fillStyle = PALETTE.woodLight;
    context.fillRect(72, 500, 236, 10);
    // Brass bands and lock.
    context.fillStyle = PALETTE.brass;
    context.fillRect(96, 500, 12, 56);
    context.fillRect(272, 500, 12, 56);
    if (open) {
      // Lid swung open, warm glow from inside.
      context.fillStyle = PALETTE.wood;
      context.beginPath();
      context.moveTo(72, 500);
      context.lineTo(52, 440);
      context.lineTo(88, 428);
      context.lineTo(108, 496);
      context.closePath();
      context.fill();
      const glow = context.createRadialGradient(190, 500, 4, 190, 500, 90);
      glow.addColorStop(0, 'rgba(255, 210, 122, 0.85)');
      glow.addColorStop(1, 'rgba(255, 210, 122, 0)');
      context.fillStyle = glow;
      context.beginPath();
      context.arc(190, 500, 90, 0, Math.PI * 2);
      context.fill();
    } else {
      context.fillStyle = PALETTE.wood;
      roundRect(context, 72, 478, 236, 26, 10);
      context.fill();
      context.fillStyle = PALETTE.brassBright;
      context.beginPath();
      context.arc(190, 502, 10, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.wood;
      context.beginPath();
      context.arc(190, 502, 4, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawClock(state, time) {
    const fixed = state.clockFixed;
    // Case.
    context.fillStyle = PALETTE.wood;
    roundRect(context, 1004, 128, 168, 428, 10);
    context.fill();
    context.fillStyle = PALETTE.woodLight;
    context.fillRect(1016, 140, 144, 404);
    // Hood and face.
    context.fillStyle = PALETTE.brass;
    context.beginPath();
    context.arc(1088, 218, 52, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.parchment;
    context.beginPath();
    context.arc(1088, 218, 44, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.ink;
    for (let hour = 0; hour < 12; hour += 1) {
      const angle = (hour / 12) * Math.PI * 2;
      context.beginPath();
      context.arc(1088 + Math.sin(angle) * 34, 218 - Math.cos(angle) * 34, hour % 3 === 0 ? 3 : 1.6, 0, Math.PI * 2);
      context.fill();
    }
    // Hands: stopped at twelve until the clock is fixed, then ticking.
    const minutes = fixed ? (time * 0.6) % 60 : 0;
    const hourAngle = fixed ? ((time * 0.01) % 12) / 12 * Math.PI * 2 : 0;
    const minuteAngle = (minutes / 60) * Math.PI * 2;
    context.strokeStyle = PALETTE.ink;
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(1088, 218);
    context.lineTo(1088 + Math.sin(hourAngle) * 20, 218 - Math.cos(hourAngle) * 20);
    context.stroke();
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(1088, 218);
    context.lineTo(1088 + Math.sin(minuteAngle) * 32, 218 - Math.cos(minuteAngle) * 32);
    context.stroke();
    // Glass door and pendulum.
    context.fillStyle = 'rgba(159, 195, 216, 0.25)';
    roundRect(context, 1028, 292, 120, 220, 6);
    context.fill();
    const swing = fixed ? Math.sin(time * 2.2) * 0.22 : 0;
    context.strokeStyle = PALETTE.brass;
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(1088, 300);
    context.lineTo(1088 + Math.sin(swing) * 46, 300 + Math.cos(swing) * 150);
    context.stroke();
    context.fillStyle = PALETTE.brassBright;
    context.beginPath();
    context.arc(1088 + Math.sin(swing) * 46, 300 + Math.cos(swing) * 150, 16, 0, Math.PI * 2);
    context.fill();
    // Base and finial.
    context.fillStyle = PALETTE.brass;
    context.fillRect(1004, 540, 168, 16);
    context.beginPath();
    context.arc(1088, 122, 8, 0, Math.PI * 2);
    context.fill();
  }

  function drawMara(state, time) {
    const x = 560;
    const y = 380;
    const bob = Math.sin(time * 1.4) * 2;
    // Lantern glow on the floor.
    const glow = context.createRadialGradient(x + 66, y + 96, 6, x + 66, y + 96, 90);
    glow.addColorStop(0, PALETTE.lanternGlow);
    glow.addColorStop(1, 'rgba(255, 200, 90, 0)');
    context.fillStyle = glow;
    context.beginPath();
    context.arc(x + 66, y + 96, 90, 0, Math.PI * 2);
    context.fill();
    // Cloak.
    context.fillStyle = PALETTE.cloak;
    context.beginPath();
    context.moveTo(x - 8, y - 58 + bob);
    context.quadraticCurveTo(x - 52, y + 40, x - 58, y + 108);
    context.lineTo(x + 58, y + 108);
    context.quadraticCurveTo(x + 52, y + 40, x + 8, y - 58 + bob);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.cloakDark;
    context.beginPath();
    context.moveTo(x - 8, y - 58 + bob);
    context.lineTo(x + 8, y - 58 + bob);
    context.lineTo(x + 14, y + 108);
    context.lineTo(x - 14, y + 108);
    context.closePath();
    context.fill();
    // Clasp.
    context.fillStyle = PALETTE.brassBright;
    context.beginPath();
    context.arc(x, y - 44 + bob, 5, 0, Math.PI * 2);
    context.fill();
    // Head and hair bun.
    context.fillStyle = PALETTE.skin;
    context.beginPath();
    context.arc(x, y - 78 + bob, 20, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.hair;
    context.beginPath();
    context.arc(x, y - 88 + bob, 20, Math.PI, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.arc(x + 2, y - 102 + bob, 9, 0, Math.PI * 2);
    context.fill();
    // Eyes and smile.
    context.fillStyle = PALETTE.ink;
    context.beginPath();
    context.arc(x - 7, y - 78 + bob, 2, 0, Math.PI * 2);
    context.arc(x + 7, y - 78 + bob, 2, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.ink;
    context.lineWidth = 1.6;
    context.beginPath();
    context.arc(x, y - 72 + bob, 5, 0.15 * Math.PI, 0.85 * Math.PI);
    context.stroke();
    // Lantern in her hand.
    context.strokeStyle = PALETTE.brass;
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(x + 44, y - 20 + bob);
    context.lineTo(x + 66, y + 62);
    context.stroke();
    context.fillStyle = PALETTE.brass;
    context.fillRect(x + 56, y + 62, 20, 6);
    context.fillStyle = PALETTE.flame;
    roundRect(context, x + 58, y + 68, 16, 22, 4);
    context.fill();
    context.fillStyle = PALETTE.brass;
    context.fillRect(x + 56, y + 90, 20, 5);
  }

  function drawCat(time) {
    const x = 770;
    const y = 516;
    const breathe = Math.sin(time * 0.9) * 1.5;
    context.fillStyle = '#3d3a4a';
    context.beginPath();
    context.ellipse(x, y, 34, 16 + breathe, 0, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.arc(x - 26, y - 8, 11, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.moveTo(x - 34, y - 16);
    context.lineTo(x - 30, y - 26);
    context.lineTo(x - 25, y - 17);
    context.closePath();
    context.fill();
    context.beginPath();
    context.moveTo(x - 22, y - 17);
    context.lineTo(x - 18, y - 27);
    context.lineTo(x - 13, y - 17);
    context.closePath();
    context.fill();
    // Tail curled around.
    context.strokeStyle = '#3d3a4a';
    context.lineWidth = 7;
    context.beginPath();
    context.arc(x + 22, y + 2, 14, -0.6, 1.6);
    context.stroke();
  }

  function drawHotspots(state, time, highlightId) {
    for (const spot of HOTSPOTS) {
      const at = GLOW_AT[spot.id];
      const active = state.hover === spot.id || state.focus === HOTSPOTS.indexOf(spot) || highlightId === spot.id;
      const pulse = 0.5 + 0.5 * Math.sin(time * 2.4);
      const radius = 12 + pulse * 6;
      context.strokeStyle = active ? PALETTE.highlight : 'rgba(255, 233, 168, 0.75)';
      context.lineWidth = active ? 3 : 2;
      context.beginPath();
      context.arc(at.x, at.y, radius, 0, Math.PI * 2);
      context.stroke();
      context.fillStyle = active ? PALETTE.highlight : 'rgba(255, 233, 168, 0.9)';
      context.beginPath();
      context.arc(at.x, at.y, 4, 0, Math.PI * 2);
      context.fill();
      if (active) {
        context.font = `15px ${FONT_UI}`;
        const labelWidth = context.measureText(spot.label).width + 20;
        const lx = Math.max(8, Math.min(FIELD.width - labelWidth - 8, at.x - labelWidth / 2));
        const ly = at.y - 34;
        context.fillStyle = 'rgba(20, 14, 10, 0.88)';
        roundRect(context, lx, ly, labelWidth, 26, 8);
        context.fill();
        context.fillStyle = PALETTE.highlight;
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText(spot.label, lx + labelWidth / 2, ly + 14);
      }
    }
    // Keyboard hint under the scene.
    context.font = `13px ${FONT_UI}`;
    context.fillStyle = PALETTE.muted;
    context.textAlign = 'left';
    context.textBaseline = 'alphabetic';
    context.fillText('Click a glowing spot, or press 1 · 2 · 3 — Tab moves between them', 24, 556);
  }

  function drawKeyIcon(x, y, size) {
    context.strokeStyle = PALETTE.brassBright;
    context.fillStyle = PALETTE.brassBright;
    context.lineWidth = 3;
    context.beginPath();
    context.arc(x + size * 0.28, y + size * 0.5, size * 0.16, 0, Math.PI * 2);
    context.stroke();
    context.beginPath();
    context.moveTo(x + size * 0.4, y + size * 0.5);
    context.lineTo(x + size * 0.86, y + size * 0.5);
    context.stroke();
    context.fillRect(x + size * 0.68, y + size * 0.5, 5, size * 0.16);
    context.fillRect(x + size * 0.8, y + size * 0.5, 5, size * 0.12);
  }

  function drawOilIcon(x, y, size) {
    context.fillStyle = '#7a5a2a';
    roundRect(context, x + size * 0.3, y + size * 0.16, size * 0.4, size * 0.68, 6);
    context.fill();
    context.fillStyle = '#e8a83c';
    roundRect(context, x + size * 0.36, y + size * 0.42, size * 0.28, size * 0.36, 4);
    context.fill();
    context.fillStyle = PALETTE.brassBright;
    context.fillRect(x + size * 0.42, y + size * 0.06, size * 0.16, size * 0.14);
  }

  function drawDialogue(state) {
    const box = DIALOGUE;
    context.fillStyle = PALETTE.parchment;
    roundRect(context, box.x, box.y, box.width, box.height, 10);
    context.fill();
    context.strokeStyle = PALETTE.parchmentDark;
    context.lineWidth = 2;
    roundRect(context, box.x, box.y, box.width, box.height, 10);
    context.stroke();
    text(state.dialogue.speaker, box.x + 20, box.y + 28, 17, PALETTE.inkSoft, 'left', FONT_UI);
    const lines = wrap(state.dialogue.text, box.width - 48, 21);
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], box.x + 20, box.y + 54 + index * 24, 21, PALETTE.ink, 'left', FONT);
    }
  }

  function drawInventory(state) {
    const strip = INVENTORY;
    context.fillStyle = PALETTE.panel;
    roundRect(context, strip.x, strip.y, strip.width, strip.height, 10);
    context.fill();
    context.strokeStyle = PALETTE.slotEdge;
    context.lineWidth = 2;
    roundRect(context, strip.x, strip.y, strip.width, strip.height, 10);
    context.stroke();
    text('Satchel', strip.x + 20, strip.y + 38, 18, PALETTE.muted, 'left', FONT_UI);
    text('Click an object, then a glowing spot, to use it', strip.x + 120, strip.y + 38, 15, PALETTE.muted, 'left', FONT_UI);
    const slots = inventorySlots();
    for (let index = 0; index < slots.length; index += 1) {
      const slot = slots[index];
      const item = state.inventory[index];
      context.fillStyle = PALETTE.slotEmpty;
      roundRect(context, slot.x, slot.y, slot.width, slot.height, 8);
      context.fill();
      context.strokeStyle = state.selected === index ? PALETTE.highlight : PALETTE.slotEdge;
      context.lineWidth = state.selected === index ? 3 : 2;
      roundRect(context, slot.x, slot.y, slot.width, slot.height, 8);
      context.stroke();
      if (item === 'key') drawKeyIcon(slot.x + 4, slot.y + 4, SLOT.size - 8);
      else if (item === 'oil') drawOilIcon(slot.x + 4, slot.y + 4, SLOT.size - 8);
      else {
        context.font = `13px ${FONT_UI}`;
        context.fillStyle = PALETTE.slotEdge;
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText('·', slot.x + slot.width / 2, slot.y + slot.height / 2 + 1);
      }
    }
  }

  function drawTitleBanner() {
    // Top-left, so the round window and its moon stay fully visible.
    context.fillStyle = 'rgba(20, 14, 10, 0.82)';
    roundRect(context, 24, 18, 560, 92, 12);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    roundRect(context, 24, 18, 560, 92, 12);
    context.stroke();
    text("Mara's Midnight Attic", 304, 58, 34, PALETTE.text, 'center', FONT);
    text('A point-and-click tale in one room  ·  Click or press Space to begin', 304, 92, 16, PALETTE.muted, 'center', FONT_UI);
  }

  function drawSolvedPanel(state) {
    // Low and centred, so the round window and the lighthouse beam stay
    // visible above it: the payoff is the light, not the panel.
    context.fillStyle = 'rgba(12, 8, 6, 0.55)';
    context.fillRect(0, 0, FIELD.width, 560);
    context.fillStyle = PALETTE.parchment;
    roundRect(context, 340, 330, 600, 200, 14);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 3;
    roundRect(context, 340, 330, 600, 200, 14);
    context.stroke();
    text('The Lighthouse Wakes', 640, 382, 34, PALETTE.ink, 'center', FONT);
    text('The clock strikes one. Across the bay,', 640, 424, 21, PALETTE.inkSoft, 'center', FONT);
    text('the lighthouse beam sweeps the dark water,', 640, 452, 21, PALETTE.inkSoft, 'center', FONT);
    text('and every ship finds its way home.', 640, 480, 21, PALETTE.inkSoft, 'center', FONT);
    text(`Solved in ${state.solvedAt} moves — press Space to play again`, 640, 512, 17, PALETTE.inkSoft, 'center', FONT_UI);
  }

  /** Paint one frame. `highlightId` forces one hotspot's label on (screenshots). */
  function draw(state, screen, time, highlightId) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawWall();
    drawWindow(state, time);
    drawFloor();
    drawBookshelf();
    drawChest(state);
    drawClock(state, time);
    drawMara(state, time);
    drawCat(time);
    drawHotspots(state, time, highlightId);
    drawDialogue(state);
    drawInventory(state);
    if (screen === SCREEN_TITLE) drawTitleBanner();
    else if (screen === SCREEN_SOLVED) drawSolvedPanel(state);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toLogical(clientX, clientY) {
    return { x: (clientX - view.x) / view.scale, y: (clientY - view.y) / view.scale };
  } };
}
