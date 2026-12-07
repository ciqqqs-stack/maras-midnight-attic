// The screenshot scenes behind ?shot=start|play|chest|end. Each one sets the
// world to a real moment of the story — the title over the painted room, the
// key found, the chest open with the oil flask, the clock fixed and the
// lighthouse awake — and names the hotspot whose label shows, so every shot
// shows the scene, the character, the three hotspots, a dialogue line and
// the inventory strip. Deterministic: the same seed always gives the same
// frame, because the world here is set, not simulated.

import { SCREEN_PLAY, SCREEN_SOLVED, SCREEN_TITLE } from './render.js';

/**
 * Set `world` to the named scene and return the screen to draw and the
 * hotspot to highlight. Any other name is the start scene.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name === 'play') {
    world.start();
    world.activate('window');
    return { screen: SCREEN_PLAY, highlight: 'chest' };
  }
  if (name === 'chest') {
    world.start();
    world.activate('window');
    world.activate('chest');
    return { screen: SCREEN_PLAY, highlight: 'clock' };
  }
  if (name === 'end') {
    world.start();
    world.activate('window');
    world.activate('chest');
    world.activate('clock');
    return { screen: SCREEN_SOLVED, highlight: 'window' };
  }
  return { screen: SCREEN_TITLE, highlight: 'window' };
}
