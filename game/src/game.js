// The rules of a run: the cavern and the Lamplighter, gravity that can be flipped, the shards, the
// clock, the satchel of blocks, and the two ways a run ends (every shard found, or the dark/glowmelt).
// Particles and sound events are born here too, so a staged screenshot is the same game as a played one.
import { AIR, BLOCKS, HOTBAR, LOAM, GRANITE, AMBER, FLIP_FX, RUN_SECONDS, SHARD, SHARDS, TILE, VIEW, YIELD } from './config.js';
import { createWorld } from './world.js';
import { createPlayer } from './player.js';

export const MODE_TITLE = 'title';
export const MODE_PLAY = 'play';
export const MODE_PAUSED = 'paused';
export const MODE_WON = 'won';
export const MODE_LOST = 'lost';

export function createGame(random) {
  const world = createWorld(random);
  const player = createPlayer(world);
  const run = {
    mode: MODE_TITLE,
    time: 0,
    shards: 0,
    slot: 0,
    carried: { [LOAM]: 12, [GRANITE]: 6, [AMBER]: 3 },
    dug: 0,
    placed: 0,
    message: '',
    messageClock: 0,
    cause: '',
    digClock: 0,
    placeClock: 0,
    flips: 0,
    flipFx: 0,
    warned: false,
  };
  const camera = { x: 0, y: 0 };
  const fx = [];
  const events = [];
  let fxSeed = 987654321;

  const frand = () => {
    fxSeed = (fxSeed * 16807) % 2147483647;
    return (fxSeed - 1) / 2147483646;
  };

  function reset() {
    world.generate();
    player.spawn(world.spawnX);
    Object.assign(run, {
      time: 0,
      shards: 0,
      slot: 0,
      carried: { [LOAM]: 12, [GRANITE]: 6, [AMBER]: 3 },
      dug: 0,
      placed: 0,
      message: 'Find all seven shards',
      messageClock: 3.4,
      cause: '',
      digClock: 0,
      placeClock: 0,
      flips: 0,
      flipFx: 0,
      warned: false,
    });
    fx.length = 0;
    events.length = 0;
    fxSeed = 987654321;
    follow(1);
  }

  /** Ease the camera toward the Lamplighter, kept inside the cavern. */
  function follow(rate) {
    const m = player.centre();
    const tx = m.x * TILE - VIEW.width / 2;
    const ty = m.y * TILE - VIEW.height / 2;
    camera.x += (tx - camera.x) * rate;
    camera.y += (ty - camera.y) * rate;
    camera.x = Math.max(0, Math.min(world.width * TILE - VIEW.width, camera.x));
    camera.y = Math.max(0, Math.min(world.height * TILE - VIEW.height, camera.y));
  }

  /** Frame the whole cavern between roof and floor (the title screen's wide view). */
  function overview() {
    camera.x = Math.max(0, (world.width * TILE - VIEW.width) / 2);
    camera.y = Math.max(0, (world.height * TILE - VIEW.height) / 2);
  }

  function cellAt(px, py) {
    return { x: Math.floor((px + camera.x) / TILE), y: Math.floor((py + camera.y) / TILE) };
  }

  function emit(type, data) {
    events.push({ type, ...data });
  }

  function say(text, seconds = 2.6) {
    run.message = text;
    run.messageClock = seconds;
  }

  function spawnBurst(cx, cy, color, count, speed, gravity, size = 3) {
    for (let i = 0; i < count; i += 1) {
      const angle = frand() * Math.PI * 2;
      const v = speed * (0.35 + frand() * 0.9);
      fx.push({
        x: cx + (frand() - 0.5) * 0.5,
        y: cy + (frand() - 0.5) * 0.5,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v,
        g: gravity,
        drag: 0.985,
        life: 0.45 + frand() * 0.5,
        max: 0.95,
        size: size * (0.5 + frand()),
        color,
      });
    }
  }

  function updateFx(dt) {
    for (let i = fx.length - 1; i >= 0; i -= 1) {
      const p = fx[i];
      p.life -= dt;
      if (p.life <= 0) {
        fx.splice(i, 1);
        continue;
      }
      p.vx *= p.drag;
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  function shardsLeft() {
    return SHARDS - run.shards;
  }

  /** The nearest shard not yet dug out, in tiles (for the HUD compass). */
  function nearestShard() {
    const m = player.centre();
    let best = null;
    let bestDistance = Infinity;
    for (const [sx, sy] of world.state.shardCells) {
      if (world.get(sx, sy) !== SHARD) continue;
      const d = Math.hypot(sx + 0.5 - m.x, sy + 0.5 - m.y);
      if (d < bestDistance) {
        bestDistance = d;
        best = { x: sx + 0.5, y: sy + 0.5, distance: d };
      }
    }
    return best;
  }

  function digAt(cx, cy) {
    if (!player.reaches(cx, cy)) return false;
    const id = world.dig(cx, cy);
    if (id === AIR) return false;
    run.dug += 1;
    spawnBurst(cx + 0.5, cy + 0.5, BLOCKS[id].color, 6, 4.5, 16 * player.body.g, 2.6);
    if (id === SHARD) {
      run.shards += 1;
      const cells = world.state.shardCells;
      const at = cells.findIndex(([sx, sy]) => sx === cx && sy === cy);
      if (at >= 0) cells.splice(at, 1);
      spawnBurst(cx + 0.5, cy + 0.5, '#c9fff9', 18, 7, 6 * player.body.g, 3.4);
      emit('shard');
      if (run.shards >= SHARDS) win();
      else say(`Shard ${run.shards} of ${SHARDS}`, 2.2);
    } else {
      if (YIELD[id]) run.carried[YIELD[id]] += 1;
      emit('dig');
    }
    return true;
  }

  function placeAt(cx, cy) {
    const id = HOTBAR[run.slot];
    if (run.carried[id] <= 0 || !player.reaches(cx, cy) || player.overlaps(cx, cy)) return false;
    if (!world.place(cx, cy, id)) return false;
    run.carried[id] -= 1;
    run.placed += 1;
    spawnBurst(cx + 0.5, cy + 0.5, BLOCKS[id].color, 3, 2.2, 8 * player.body.g, 2.2);
    emit('place');
    return true;
  }

  function win() {
    if (run.mode !== MODE_PLAY) return;
    run.mode = MODE_WON;
    run.message = 'The cavern sings';
    run.messageClock = 5;
    emit('win');
  }

  function lose(cause) {
    if (run.mode !== MODE_PLAY) return;
    run.mode = MODE_LOST;
    run.cause = cause;
    run.message = cause;
    run.messageClock = 5;
    emit('lose');
  }

  function updateClock(dt) {
    if (run.flipFx > 0) run.flipFx = Math.max(0, run.flipFx - dt);
    if (run.messageClock > 0) {
      run.messageClock -= dt;
      if (run.messageClock <= 0) run.message = '';
    }
  }

  /** One step of play. */
  function step(dt, controls) {
    if (run.mode !== MODE_PLAY) {
      updateClock(dt);
      updateFx(dt);
      return;
    }
    run.time += dt;
    run.digClock -= dt;
    run.placeClock -= dt;
    if (run.time >= RUN_SECONDS) {
      lose('The dark caught you');
      updateClock(dt);
      updateFx(dt);
      return;
    }
    if (!run.warned && run.time >= RUN_SECONDS - 30) {
      run.warned = true;
      say('Thirty seconds of light left', 2.8);
    }

    world.settle(dt, player.body.g, player.box());
    const ev = player.update(dt, controls.move, controls.jump, controls.flip);
    if (ev.flipped) {
      run.flips += 1;
      run.flipFx = FLIP_FX;
      world.detachGlowmelt(player.body.g);
      spawnBurst(player.centre().x, player.centre().y, '#8ff3ea', 14, 5, 0, 2.4);
      if (run.flips === 1) say('The roof is a floor now', 2.6);
      emit('flip');
    }
    if (ev.jumped) emit('jump');
    if (ev.landed) spawnBurst(player.centre().x, player.body.y + (player.body.g > 0 ? 1.6 : 0), '#aab6ad', 5, 2.4, 10 * player.body.g, 2);
    if (ev.lava) {
      spawnBurst(player.centre().x, player.centre().y, '#ffb066', 22, 6, 4 * player.body.g, 3.4);
      lose('Swallowed by the glowmelt');
    }

    if (controls.slot >= 0) run.slot = controls.slot;
    const cell = cellAt(controls.mouse.x, controls.mouse.y);
    if (controls.dig && run.digClock <= 0) {
      run.digClock = 0.1;
      digAt(cell.x, cell.y);
    }
    if (controls.place && run.placeClock <= 0) {
      run.placeClock = 0.13;
      placeAt(cell.x, cell.y);
    }
    updateClock(dt);
    updateFx(dt);
    follow(0.14);
  }

  reset();
  return {
    world,
    player,
    run,
    camera,
    fx,
    reset,
    step,
    overview,
    follow,
    cellAt,
    digAt,
    placeAt,
    win,
    lose,
    say,
    shardsLeft,
    nearestShard,
    takeEvents() {
      const taken = events.slice();
      events.length = 0;
      return taken;
    },
    blockName: (id) => BLOCKS[id].name,
  };
}
