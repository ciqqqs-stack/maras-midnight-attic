// Keyboard and pointer input. The pointer is tracked in logical playfield
// coordinates (the renderer maps the canvas back), so a hover over a hotspot
// or an inventory slot is exact at any window size. One-shot presses (start,
// activate, select) are queued as bit flags and taken once by the loop, so a
// press between two frames is never lost and never counted twice.

import { DIALOGUE, HOTSPOTS, INVENTORY, SLOT } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_NEXT = 2;
export const ACTION_PREV = 4;
export const ACTION_ESCAPE = 8;

const CONFIRM_KEYS = new Set(['Space', 'Enter']);
const NEXT_KEYS = new Set(['Tab']);
const ESCAPE_KEYS = new Set(['Escape']);
const HOTSPOT_KEYS = { Digit1: 0, Digit2: 1, Digit3: 2 };

/** Inventory slot rectangles, in logical coordinates, for hit-testing. */
export function inventorySlots() {
  const slots = [];
  const total = SLOT.size * 2 + SLOT.gap;
  const x0 = INVENTORY.x + INVENTORY.width - total - 16;
  const y0 = INVENTORY.y + (INVENTORY.height - SLOT.size) / 2;
  for (let index = 0; index < 2; index += 1) {
    slots.push({ x: x0 + index * (SLOT.size + SLOT.gap), y: y0, width: SLOT.size, height: SLOT.size });
  }
  return slots;
}

export function hotspotAt(x, y) {
  for (const spot of HOTSPOTS) {
    if (x >= spot.x && x <= spot.x + spot.width && y >= spot.y && y <= spot.y + spot.height) return spot.id;
  }
  return null;
}

export function slotAt(x, y) {
  const slots = inventorySlots();
  for (let index = 0; index < slots.length; index += 1) {
    const slot = slots[index];
    if (x >= slot.x && x <= slot.x + slot.width && y >= slot.y && y <= slot.y + slot.height) return index;
  }
  return -1;
}

export function createInput(canvas, toLogical) {
  let actions = 0;
  let pointer = { x: -1, y: -1, down: false };
  let clicked = null; // { kind: 'hotspot'|'slot'|'dialogue', id } since last take
  let directHotspot = -1; // number-key press: hotspot index to activate

  function logicalOf(event) {
    const rect = canvas.getBoundingClientRect();
    return toLogical(event.clientX - rect.left, event.clientY - rect.top);
  }

  window.addEventListener('keydown', (event) => {
    if (CONFIRM_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (NEXT_KEYS.has(event.code)) {
      if (!event.repeat) actions |= event.shiftKey ? ACTION_PREV : ACTION_NEXT;
      event.preventDefault();
    } else if (ESCAPE_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_ESCAPE;
    } else if (event.code in HOTSPOT_KEYS) {
      if (!event.repeat) directHotspot = HOTSPOT_KEYS[event.code];
      event.preventDefault();
    } else return;
  });
  window.addEventListener('blur', () => {
    pointer.down = false;
  });

  canvas.addEventListener('pointermove', (event) => {
    pointer = { ...logicalOf(event), down: pointer.down };
  });
  canvas.addEventListener('pointerdown', (event) => {
    const at = logicalOf(event);
    pointer = { ...at, down: true };
    const spot = hotspotAt(at.x, at.y);
    if (spot !== null) clicked = { kind: 'hotspot', id: spot };
    else {
      const slot = slotAt(at.x, at.y);
      if (slot >= 0) clicked = { kind: 'slot', id: slot };
      else if (at.y >= DIALOGUE.y && at.y <= DIALOGUE.y + DIALOGUE.height) clicked = { kind: 'dialogue', id: null };
    }
    actions |= ACTION_CONFIRM;
  });
  canvas.addEventListener('pointerup', () => {
    pointer = { ...pointer, down: false };
  });
  canvas.addEventListener('pointerleave', () => {
    pointer = { x: -1, y: -1, down: false };
  });

  return {
    /** Current pointer position in logical coordinates. */
    pointer() {
      return pointer;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The click since the last call, or null. */
    takeClick() {
      const taken = clicked;
      clicked = null;
      return taken;
    },
    /** A number-key hotspot press since the last call, or -1. */
    takeDirectHotspot() {
      const taken = directHotspot;
      directHotspot = -1;
      return taken;
    },
  };
}
