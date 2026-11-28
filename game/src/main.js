// Boot and the one loop: input is read each frame, the game advances in fixed 1/60 s steps, and the
// renderer paints what is there. Title, play, paused, victory and lost screens; a best descent is kept.
//
// ?seed=N fixes the cavern. ?shot=start|mine|upside|win stages that scene, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP, VIEW } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { createGame, MODE_LOST, MODE_PAUSED, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const game = createGame(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function runShot(name) {
  const best = stageShot(name, game);
  const mouse = game.shotMouse ?? { x: VIEW.width / 2 + 70, y: VIEW.height / 2 + 40 };
  let painted = 0;
  function paint() {
    renderer.draw(game, mouse, best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, VIEW, () => audio.unlock());
  game.overview();
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function recordBest() {
    const time = Math.floor(game.run.time);
    if (best === 0 || time < best) {
      best = time;
      try {
        window.localStorage.setItem(BEST_KEY, String(best));
      } catch {
        // Storage can be off: the best descent then lasts this visit only.
      }
    }
  }

  function startRun() {
    game.reset();
    game.run.mode = MODE_PLAY;
    input.clearClicks();
    audio.unlock();
  }

  function playEvent(event) {
    switch (event.type) {
      case 'dig':
        audio.dig();
        break;
      case 'place':
        audio.place();
        break;
      case 'jump':
        audio.jump();
        break;
      case 'land':
        audio.land();
        break;
      case 'flip':
        audio.flip();
        break;
      case 'shard':
        audio.shard();
        break;
      case 'win':
        audio.win();
        break;
      case 'lose':
        audio.lose();
        break;
      default:
        break;
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = input.takeActions();
    const { run } = game;

    if (actions & ACTION_MUTE) game.say(audio.toggle() ? 'Sound off' : 'Sound on', 1.4);
    if (actions & ACTION_CONFIRM) {
      if (run.mode === MODE_TITLE || run.mode === MODE_WON || run.mode === MODE_LOST) startRun();
      else if (run.mode === MODE_PAUSED) run.mode = MODE_PLAY;
    } else if (actions & ACTION_PAUSE) {
      if (run.mode === MODE_PLAY) run.mode = MODE_PAUSED;
      else if (run.mode === MODE_PAUSED) run.mode = MODE_PLAY;
    }

    while (accumulator >= STEP) {
      const clicks = input.takeClicks();
      const before = run.mode;
      game.step(STEP, {
        move: input.move(),
        jump: input.jump(),
        flip: input.takeFlip(),
        slot: input.takeSlot(),
        dig: clicks.dig,
        place: clicks.place,
        mouse: input.mouse,
      });
      for (const event of game.takeEvents()) playEvent(event);
      if (before === MODE_PLAY && run.mode === MODE_WON) recordBest();
      accumulator -= STEP;
    }
    renderer.draw(game, input.mouse, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.run.mode === MODE_PLAY) game.run.mode = MODE_PAUSED;
  });
  requestAnimationFrame(frame);
}

if (shotName) runShot(shotName);
else runGame();
