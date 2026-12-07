// Every tuning number, colour and hotspot in one place. The playfield is a
// fixed 1280x720 logical area; the renderer scales it to the window, so no
// rule below depends on the screen size. The scene sits above the dialogue
// box (y 566..646) and the inventory strip (y 652..712).

export const FIELD = { width: 1280, height: 720 };

/** Dialogue box and inventory strip geometry, in logical pixels. */
export const DIALOGUE = { x: 24, y: 566, width: 1232, height: 80 };
export const INVENTORY = { x: 24, y: 652, width: 1232, height: 60 };
export const SLOT = { size: 48, gap: 12 };

/** The three hotspots: id, label, hit rectangle and the glow colour. */
export const HOTSPOTS = [
  { id: 'window', label: 'Round Window', x: 536, y: 44, width: 208, height: 208, glow: '#ffe9a8' },
  { id: 'chest', label: 'Sea Chest', x: 72, y: 452, width: 236, height: 104, glow: '#ffd27a' },
  { id: 'clock', label: 'Grandfather Clock', x: 1004, y: 128, width: 168, height: 428, glow: '#ffe9a8' },
];

/** Inventory items, in the order they are found. */
export const ITEMS = {
  key: { name: 'Brass Key', hint: 'Crescent-moon key' },
  oil: { name: 'Oil Flask', hint: "Grandma's lamp oil" },
};

export const PALETTE = {
  backdrop: '#14101d',
  wall: '#4b3226',
  wallDark: '#3a271d',
  beam: '#2c1f16',
  floor: '#6b4a2f',
  floorDark: '#5a3d26',
  floorLine: '#4a3018',
  rug: '#8e3b46',
  rugInner: '#a8515c',
  rugEdge: '#e8c87a',
  sky: '#16213d',
  skyDeep: '#0d1526',
  moon: '#f4ead2',
  moonGlow: 'rgba(244, 234, 210, 0.35)',
  sea: '#1d3a4a',
  cliff: '#101a26',
  lighthouse: '#e8ddc0',
  lightBeam: 'rgba(255, 232, 150, 0.55)',
  wood: '#3a2a1e',
  woodLight: '#54402c',
  brass: '#c9a227',
  brassBright: '#e8c85a',
  glass: '#9fc3d8',
  parchment: '#efe3c2',
  parchmentDark: '#d9c69a',
  ink: '#2e2118',
  inkSoft: '#5c4a33',
  cloak: '#2f7f7a',
  cloakDark: '#256661',
  skin: '#f2c9a0',
  hair: '#d98e32',
  lanternGlow: 'rgba(255, 200, 90, 0.5)',
  flame: '#ffb347',
  text: '#f2ead8',
  muted: '#b8a88f',
  panel: '#241a12',
  panelEdge: '#c9a227',
  slotEmpty: '#241a12',
  slotEdge: '#6b5a44',
  highlight: '#ffe9a8',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best (solved) mark is kept between visits (this browser only). */
export const BEST_KEY = 'maras-midnight-attic.solved';
