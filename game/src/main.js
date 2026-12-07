// Boot and the one loop: input is read every frame, the world answers at
// once (a click walks straight into the story), and the renderer paints what
// is there. The game moves between three screens: title, play and solved.
//
// ?shot=start|play|chest|end (with &seed=N) stages that scene instead of
// running the loop, paints it twice and sets window.__shotReady for a
// screenshot. ?seed=N fixes nothing random in this game — the room is set —
// but is accepted so the shot URLs match the kit's shape.
import { HOTSPOTS } from './config.js';
import { createWorld, EVENT_DENIED, EVENT_PICKUP, EVENT_SOLVED, EVENT_UNLOCK } from './world.js';
import { ACTION_CONFIRM, ACTION_ESCAPE, ACTION_NEXT, ACTION_PREV, createInput, hotspotAt, slotAt } from './input.js';
import { createRenderer, SCREEN_PLAY, SCREEN_SOLVED, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { createSound } from './sound.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld();
const renderer = createRenderer(canvas);
const sound = createSound();

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, 2.4, scene.highlight);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, (x, y) => renderer.toLogical(x, y));
  let best = false;
  try {
    best = window.localStorage.getItem('maras-midnight-attic.solved') === '1';
  } catch {
    best = false;
  }

  function playEvent(events) {
    if (events & EVENT_SOLVED) sound.chime();
    else if (events & (EVENT_PICKUP | EVENT_UNLOCK)) sound.pickup();
    else if (events & EVENT_DENIED) sound.denied();
    else sound.click();
  }

  function handleClick(click) {
    if (click === null) return;
    if (click.kind === 'hotspot') {
      const events = world.useOn(click.id);
      playEvent(events);
      announce(world.state.dialogue.text);
    } else if (click.kind === 'slot') {
      const item = world.state.inventory[click.id];
      if (item !== null) {
        world.state.selected = world.state.selected === click.id ? -1 : click.id;
        sound.click();
        announce(item === 'key' ? 'Brass Key: shaped like a crescent moon.' : "Oil Flask: Grandma's lamp oil.");
      }
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    const direct = input.takeDirectHotspot();
    const click = input.takeClick();
    const state = world.state;

    // Hover follows the pointer.
    const pointer = input.pointer();
    state.hover = pointer.x >= 0 ? hotspotAt(pointer.x, pointer.y) : null;

    if (state.screen === SCREEN_TITLE) {
      if (actions & ACTION_CONFIRM || click !== null) {
        sound.unlock();
        world.start();
        announce('Playing. Click a glowing spot, or press 1, 2 or 3.');
      }
      return;
    }
    if (state.screen === SCREEN_SOLVED) {
      if (actions & (ACTION_CONFIRM | ACTION_ESCAPE) || click !== null) {
        world.reset();
        announce("Mara's Midnight Attic. Press Space or click to start.");
      }
      return;
    }

    if (direct >= 0) {
      const events = world.useOn(HOTSPOTS[direct].id);
      playEvent(events);
      announce(state.dialogue.text);
      return;
    }
    if (actions & ACTION_NEXT) {
      state.focus = (state.focus + 1) % HOTSPOTS.length;
      state.hover = HOTSPOTS[state.focus].id;
    } else if (actions & ACTION_PREV) {
      state.focus = (state.focus + HOTSPOTS.length - 1) % HOTSPOTS.length;
      state.hover = HOTSPOTS[state.focus].id;
    } else if (actions & ACTION_CONFIRM) {
      if (click !== null) handleClick(click);
      else {
        const events = world.useOn(HOTSPOTS[state.focus].id);
        playEvent(events);
        announce(state.dialogue.text);
      }
    } else if (click !== null) handleClick(click);
    else if (actions & ACTION_ESCAPE) {
      state.selected = -1;
    }

    if (state.screen === SCREEN_SOLVED && !best) {
      best = true;
      try {
        window.localStorage.setItem('maras-midnight-attic.solved', '1');
      } catch {
        // Storage can be off (private windows): the mark then lasts this visit only.
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    handleActions();
    renderer.draw(world.state, world.state.screen, now / 1000, null);
  }

  announce("Mara's Midnight Attic. Press Space or click to start.");
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
