// The Lamplighter: a small box that walks, jumps and falls through the block grid with gravity pulling
// either way. Solid cells stop it on each axis in turn; flipping swaps which side of it is the ground,
// so the same ledge is a floor one moment and a ceiling the next. The visual tilt follows the flip.
import { FLIP_COOLDOWN, LAVA, PLAYER } from './config.js';

export function createPlayer(world) {
  const body = { x: 0, y: 0, vx: 0, vy: 0, g: 1, onGround: false, facing: 1, tilt: 0, flipClock: 0 };

  function spawn(x) {
    body.x = x + 0.5 - PLAYER.width / 2;
    body.y = world.floorAt(x) - PLAYER.height - 0.01;
    body.vx = 0;
    body.vy = 0;
    body.g = 1;
    body.onGround = true;
    body.facing = 1;
    body.tilt = 0;
    body.flipClock = 0;
  }

  function blocked(x, y) {
    const x0 = Math.floor(x + 0.001);
    const x1 = Math.floor(x + PLAYER.width - 0.001);
    const y0 = Math.floor(y + 0.001);
    const y1 = Math.floor(y + PLAYER.height - 0.001);
    for (let cy = y0; cy <= y1; cy += 1) {
      for (let cx = x0; cx <= x1; cx += 1) if (world.solid(cx, cy)) return true;
    }
    return false;
  }

  /**
   * Advance one step with `move` (-1, 0, 1), `jump`, and a request to flip gravity. Returns the events
   * the rest of the game reacts to (a flip, a jump, a hard landing, a touch of glowmelt).
   */
  function update(dt, move, jump, flip) {
    const events = { flipped: false, jumped: false, landed: false, lava: false };
    body.flipClock = Math.max(0, body.flipClock - dt);
    if (flip && body.flipClock === 0) {
      body.g *= -1;
      body.vy *= 0.22;
      body.onGround = false;
      body.flipClock = FLIP_COOLDOWN;
      events.flipped = true;
    }

    body.vx = move * PLAYER.speed;
    if (move !== 0) body.facing = move;
    if (jump && body.onGround) {
      body.vy = -PLAYER.jump * body.g;
      body.onGround = false;
      events.jumped = true;
    }
    const impact = Math.abs(body.vy);
    body.vy = Math.max(-40, Math.min(40, body.vy + PLAYER.gravity * body.g * dt));

    const nx = body.x + body.vx * dt;
    if (!blocked(nx, body.y)) body.x = nx;
    else body.vx = 0;

    body.onGround = false;
    const ny = body.y + body.vy * dt;
    if (!blocked(body.x, ny)) body.y = ny;
    else {
      if (body.vy * body.g > 0) {
        // Moving the way gravity pulls: this is the new ground.
        if (body.g > 0) body.y = Math.floor(ny + PLAYER.height) - PLAYER.height - 0.001;
        else body.y = Math.ceil(ny) + 0.001;
        body.onGround = true;
        if (impact > 13) events.landed = true;
      } else {
        // Moving against gravity: a bump on the head (or a bump on the boots, upside down).
        if (body.g > 0) body.y = Math.ceil(ny) + 0.001;
        else body.y = Math.floor(ny + PLAYER.height) - PLAYER.height - 0.001;
      }
      body.vy = 0;
    }

    // Should a block ever end up around the Lamplighter, step to the nearest free row, never through
    // the world: a short search beats shoving it and hoping.
    if (blocked(body.x, body.y)) {
      let freed = false;
      for (let step = 1; step <= 24 && !freed; step += 1) {
        for (const dir of [-1, 1]) {
          const testY = body.y + dir * step * 0.1;
          if (testY > 0 && testY + PLAYER.height < world.height && !blocked(body.x, testY)) {
            body.y = testY;
            body.vy = 0;
            body.onGround = false;
            freed = true;
            break;
          }
        }
      }
    }

    const target = body.g > 0 ? 0 : Math.PI;
    body.tilt += (target - body.tilt) * Math.min(1, dt * 15);

    const x0 = body.x + 0.12;
    const x1 = body.x + PLAYER.width - 0.12;
    const y0 = body.y + 0.12;
    const y1 = body.y + PLAYER.height - 0.12;
    for (let cx = 0; cx < 3; cx += 1) {
      for (let cy = 0; cy < 3; cy += 1) {
        if (world.get(Math.floor(x0 + ((x1 - x0) * cx) / 2), Math.floor(y0 + ((y1 - y0) * cy) / 2)) === LAVA) events.lava = true;
      }
    }
    return events;
  }

  /** Mid-body, in tiles. */
  function centre() {
    return { x: body.x + PLAYER.width / 2, y: body.y + PLAYER.height / 2 };
  }

  /** Whether a cell is within the Lamplighter's reach. */
  function reaches(cx, cy) {
    const m = centre();
    return Math.hypot(cx + 0.5 - m.x, cy + 0.5 - m.y) <= PLAYER.reach;
  }

  /** The body as a tile-space box, for the loose-block settle rule. */
  function box() {
    return { x: body.x, y: body.y, width: PLAYER.width, height: PLAYER.height };
  }

  /** Whether a cell overlaps the body (no placing a block inside yourself). */
  function overlaps(cx, cy) {
    return cx + 1 > body.x && cx < body.x + PLAYER.width && cy + 1 > body.y && cy < body.y + PLAYER.height;
  }

  return { body, spawn, update, centre, reaches, overlaps, box };
}
