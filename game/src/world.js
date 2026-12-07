// The game's rules and state, with no drawing and no browser in it: Mara's
// attic, the three hotspots, the two inventory objects and the story that
// ties them together. Every click runs through `activate`, which returns the
// events the caller should react to (sounds, the solved panel), so the world
// never knows about screens or audio.
//
// The puzzle, in story order: moonlight through the round window reveals a
// brass key under the rug; the key opens the sea chest, which holds Grandma's
// oil flask; key and oil together wind and oil the grandfather clock, and the
// clock's chime wakes the lighthouse across the bay.

export const EVENT_PICKUP = 1;
export const EVENT_UNLOCK = 2;
export const EVENT_SOLVED = 4;
export const EVENT_DENIED = 8;

export const DIALOGUE_INTRO =
  'The lighthouse lamp is dark, and dawn is coming. The old clock has stopped at midnight — I have to light the lamp, but first the clock.';

export function createWorld() {
  const state = {
    screen: 'title', // title | play | solved
    keyFound: false,
    chestOpen: false,
    oilFound: false,
    clockFixed: false,
    beamOn: false,
    inventory: [null, null], // [key, oil] once found
    selected: -1, // inventory slot selected for use, -1 = none
    hover: null, // hotspot id under the pointer, or null
    focus: 0, // hotspot index the keyboard is on
    dialogue: { speaker: 'Mara', text: DIALOGUE_INTRO },
    moves: 0,
    solvedAt: 0,
  };

  function say(speaker, text) {
    state.dialogue = { speaker, text };
  }

  function give(slot, item) {
    state.inventory[slot] = item;
  }

  /** The window: moonlight finds the key, then watches the bay. */
  function activateWindow() {
    if (!state.keyFound) {
      state.keyFound = true;
      give(0, 'key');
      say('Mara', 'Moonlight spills across the floorboards — something glints beneath the rug. A brass key, shaped like a crescent moon!');
      return EVENT_PICKUP;
    }
    if (!state.clockFixed) {
      say('Mara', 'The moon is high and the lighthouse beam is still dark. Hurry — dawn will not wait.');
      return 0;
    }
    say('Mara', 'The beam sweeps the bay, slow and steady. Dawn can come now.');
    return 0;
  }

  /** The chest: locked until the key, then Grandma's oil flask. */
  function activateChest() {
    if (!state.keyFound) {
      say('Mara', 'Locked tight. The keyhole is shaped like a crescent moon — the key must be somewhere in this room.');
      return EVENT_DENIED;
    }
    if (!state.chestOpen) {
      state.chestOpen = true;
      state.oilFound = true;
      give(1, 'oil');
      say('Mara', "The key turns! Inside: Grandma's oil flask — and a note in her hand: 'For the lamp that guides them home.'");
      return EVENT_UNLOCK | EVENT_PICKUP;
    }
    say('Mara', 'The chest stands open, empty now but for the smell of cedar and salt.');
    return 0;
  }

  /** The clock: needs the winding key and the oil, then it wakes the light. */
  function activateClock() {
    if (!state.keyFound || !state.oilFound) {
      say('Mara', 'Stopped at midnight, the pendulum hanging still. It needs a winding key — and oil for the works.');
      return EVENT_DENIED;
    }
    if (!state.clockFixed) {
      state.clockFixed = true;
      state.beamOn = true;
      state.screen = 'solved';
      state.solvedAt = state.moves;
      say('Mara', 'Mara winds the clock, oils the works — tick… tock… The clock strikes one, and far across the bay, the lighthouse wakes!');
      return EVENT_SOLVED;
    }
    say('Mara', 'Tick… tock… The clock keeps the time again, and the light keeps the bay.');
    return 0;
  }

  /**
   * Use the selected inventory item on a hotspot, where the story allows it;
   * otherwise the hotspot answers on its own. Returns the event flags.
   */
  function useOn(id) {
    const selected = state.selected >= 0 ? state.inventory[state.selected] : null;
    if (selected === 'key' && id === 'chest' && !state.chestOpen) return activateChest();
    if (selected === 'oil' && id === 'clock' && state.keyFound && !state.clockFixed) return activateClock();
    if (selected === 'key' && id === 'clock') {
      say('Mara', 'The key fits the clock — but the works are dry as bone. It needs oil too.');
      return EVENT_DENIED;
    }
    if (selected === 'oil' && id === 'window') {
      say('Mara', 'Oil on the window? No — the lamp is what needs it, and the clock first.');
      return EVENT_DENIED;
    }
    return activate(id);
  }

  /** Activate a hotspot by id. */
  function activate(id) {
    state.moves += 1;
    state.selected = -1;
    if (id === 'window') return activateWindow();
    if (id === 'chest') return activateChest();
    if (id === 'clock') return activateClock();
    return 0;
  }

  function start() {
    state.screen = 'play';
    say('Mara', DIALOGUE_INTRO);
  }

  function reset() {
    state.screen = 'title';
    state.keyFound = false;
    state.chestOpen = false;
    state.oilFound = false;
    state.clockFixed = false;
    state.beamOn = false;
    state.inventory = [null, null];
    state.selected = -1;
    state.hover = null;
    state.focus = 0;
    state.moves = 0;
    state.solvedAt = 0;
    say('Mara', DIALOGUE_INTRO);
  }

  return { state, activate, useOn, start, reset, say };
}
