// The staged scenes behind ?shot=start|mine|upside|win. Each starts from the seed's cavern and moves
// the real game forward: shards are dug with digAt, blocks are placed in the grid, amber falls the way
// gravity pulls, so the frame a screenshot catches is one the game can actually produce.
import { AMBER, AIR, GRANITE, LAVA, LOAM, SHARD, STEP, TILE, VIEW } from './config.js';
import { MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';

/** Dig a shard cell by standing the Lamplighter in it (staging only; the rules still check reach). */
function collect(game, cells) {
  for (const [sx, sy] of cells) {
    if (game.world.get(sx, sy) !== SHARD) continue;
    const b = game.player.body;
    b.x = sx + 0.5 - 0.36;
    b.y = sy + 0.5 - 0.81;
    b.vx = 0;
    b.vy = 0;
    game.digAt(sx, sy);
  }
}

function idle(seconds) {
  return { move: 0, jump: false, flip: false, slot: -1, dig: false, place: false, mouse: { x: 0, y: 0 } };
}

function aimAt(game, cx, cy) {
  game.shotMouse = {
    x: (cx + 0.5) * TILE - game.camera.x,
    y: (cy + 0.5) * TILE - game.camera.y,
  };
}

function stageMine(game) {
  const w = game.world;
  const spawnX = w.spawnX;
  game.run.mode = MODE_PLAY;

  // Three shards dug from the floor island, as a run halfway through would have them.
  const floorShards = w.state.shardCells.filter(([x, y]) => y >= w.state.floor[x]);
  collect(game, floorShards.slice(0, 3));
  game.run.shards = 3;

  // A pit dug into the moss, with a shard glinting at its bottom.
  const pitX = spawnX + 2;
  const ground = [w.floorAt(pitX), w.floorAt(pitX + 1), w.floorAt(pitX + 2)];
  for (let dx = 0; dx < 3; dx += 1) {
    const x = pitX + dx;
    if (w.get(x, ground[dx]) === LAVA || w.get(x, ground[dx] + 1) === LAVA) continue;
    w.set(x, ground[dx], AIR);
    w.set(x, ground[dx] + 1, AIR);
  }
  if (w.get(pitX + 2, ground[2] + 1) === AIR) {
    w.set(pitX + 2, ground[2] + 1, SHARD);
    w.state.shardCells.push([pitX + 2, ground[2] + 1]);
  }

  // A granite stair built up out of the pit, with amber set on the top step.
  for (let i = 0; i < 3; i += 1) {
    const x = pitX + 3 + i;
    const base = w.floorAt(x);
    for (let y = base - 1 - i; y < base; y += 1) w.set(x, y, i === 0 ? LOAM : GRANITE);
  }
  w.set(pitX + 5, w.floorAt(pitX + 5) - 4, AMBER);

  // Put the Lamplighter back on its feet, and a swing of the pickaxe just landed.
  game.player.spawn(spawnX);
  game.player.body.facing = 1;
  game.digAt(spawnX - 2, w.floorAt(spawnX - 2));

  game.run.time = 58;
  game.run.dug = 46;
  game.run.placed = 18;
  game.run.carried = { [LOAM]: 9, [GRANITE]: 2, [AMBER]: 2 };
  game.run.slot = 1;
  game.run.message = 'Shard 3 of 7';
  game.run.messageClock = 4;
  game.follow(1);
  aimAt(game, pitX + 2, ground[2] + 1);
}

function stageUpside(game) {
  const w = game.world;
  const spawnX = w.spawnX;
  game.run.mode = MODE_PLAY;

  // Five shards already dug; one of the roof's two is still up there.
  const others = w.state.shardCells.filter(([x, y]) => y >= w.state.ceiling[x]);
  collect(game, others.slice(0, 5));
  game.run.shards = 5;

  // Find a flat stretch of roof with clean stone, no glowmelt and open air beneath.
  let cx = Math.max(9, Math.min(w.width - 10, spawnX));
  for (let x = 8; x <= w.width - 9; x += 1) {
    const c = w.state.ceiling[x];
    let clear = Math.abs(x - spawnX) < 24;
    for (let dx = -2; dx <= 2 && clear; dx += 1) {
      if (w.state.ceiling[x + dx] !== c || w.get(x + dx, c) === LAVA || w.get(x + dx, c + 1) === LAVA) clear = false;
    }
    for (let dx = -5; dx <= 7 && clear; dx += 1) {
      if (w.get(x + dx, c) === LAVA || w.get(x + dx, c + 1) === LAVA || w.get(x + dx, c - 1) === SHARD) clear = false;
    }
    for (let dx = -3; dx <= 6 && clear; dx += 1) {
      for (let dy = 1; dy <= 8 && clear; dy += 1) if (w.solid(x + dx, c + dy)) clear = false;
    }
    if (clear) {
      cx = x;
      break;
    }
  }
  const c = w.state.ceiling[cx];

  // A granite shelf bolted under the roof, and amber left in the air to drop the wrong way.
  for (let dx = -4; dx <= -3; dx += 1) {
    for (let dy = 0; dy < 2; dy += 1) w.set(cx + dx, c + 1 + dy, GRANITE);
  }
  w.set(cx + 2, c + 3, AMBER);
  w.set(cx + 3, c + 5, AMBER);
  w.set(cx + 4, c + 7, AMBER);

  // Hang the Lamplighter under the roof, then let the real gravity settle player and amber.
  const b = game.player.body;
  b.x = cx - 1.4;
  b.y = c + 1.05;
  b.vx = 0;
  b.vy = 0;
  b.g = -1;
  b.onGround = true;
  b.facing = 1;
  b.tilt = Math.PI;
  b.flipClock = 0;
  for (let i = 0; i < 26; i += 1) game.step(STEP, idle());

  // Dig a bite out of the roof beside the player, with the pickaxe swing fresh in the air.
  if (w.get(cx - 5, c) !== SHARD && w.get(cx - 5, c) !== LAVA) game.digAt(cx - 5, c);

  b.y = c + 1.01;
  b.vy = 0;
  b.vx = 0;
  b.g = -1;
  b.onGround = true;
  b.facing = 1;
  b.tilt = Math.PI;
  game.run.time = 112;
  game.run.dug = 61;
  game.run.placed = 21;
  game.run.carried = { [LOAM]: 8, [GRANITE]: 2, [AMBER]: 5 };
  game.run.slot = 2;
  game.run.message = 'Shard 5 of 7';
  game.run.messageClock = 4;
  game.follow(1);
  // Sit the Lamplighter lower in the frame so the roof's lit underside, not its deep rock, leads.
  game.camera.y = Math.max(0, Math.min(w.height * TILE - VIEW.height, game.player.centre().y * TILE - 300));
  // Aim at the amber still hanging under the roof, so the frame shows the twist in the hand.
  let target = null;
  let bestDistance = Infinity;
  const m = game.player.centre();
  for (let dx = -1; dx <= 7; dx += 1) {
    for (let dy = 0; dy <= 8; dy += 1) {
      if (w.get(cx + dx, c + dy) !== AMBER) continue;
      const d = Math.hypot(cx + dx + 0.5 - m.x, c + dy + 0.5 - m.y);
      if (d < bestDistance) {
        bestDistance = d;
        target = { x: cx + dx, y: c + dy };
      }
    }
  }
  if (target && bestDistance <= 4.7) aimAt(game, target.x, target.y);
  else aimAt(game, cx - 4, c);
}

function stageWin(game) {
  game.run.mode = MODE_WON;
  game.run.shards = 7;
  game.run.time = 101;
  game.run.dug = 68;
  game.run.placed = 24;
  game.run.message = '';
  game.overview();
}

/**
 * Set `game` to the named scene (start, mine, upside or win; anything else is the title) and return
 * the best descent the screen should show.
 */
export function stageShot(name, game) {
  game.reset();
  game.shotMouse = null;
  if (name === 'mine') stageMine(game);
  else if (name === 'upside') stageUpside(game);
  else if (name === 'win') stageWin(game);
  else {
    game.run.mode = MODE_TITLE;
    game.run.message = '';
    game.overview();
  }
  return 0;
}
