// The block grid of the cavern: an upside-down roof island, a floor island and floating rocks between,
// all generated from a seed, with shards buried on both sides, glowmelt pools that kill, and the
// twist's one rule: loose blocks fall the way gravity pulls, so flipping gravity flips the avalanche.
import { AIR, AMBER, BLOCKS, FALL_EVERY, GRANITE, LAVA, LOAM, MOSS, SHARD, SHARDS, WALL, WORLD } from './config.js';

const SPAWN_X = Math.floor(WORLD.width / 2);

export function createWorld(random) {
  const w = WORLD.width;
  const h = WORLD.height;
  const cells = new Uint8Array(w * h);
  const state = {
    cells,
    shardCells: [],
    ceiling: new Int16Array(w),
    floor: new Int16Array(w),
    fallClock: 0,
    drips: [],
    spawnX: SPAWN_X,
  };

  const index = (x, y) => y * w + x;
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  const get = (x, y) => (inside(x, y) ? cells[index(x, y)] : WALL);
  const set = (x, y, id) => {
    if (inside(x, y)) cells[index(x, y)] = id;
  };
  const solid = (x, y) => BLOCKS[get(x, y)].solid;

  function carveTerrain() {
    let roof = WORLD.ceilingEdge;
    let ground = WORLD.floorSurface;
    for (let x = 0; x < w; x += 1) {
      roof += Math.round((random() - 0.5) * 2.2);
      roof = Math.max(8, Math.min(15, roof));
      state.ceiling[x] = roof;
      for (let y = 0; y <= roof; y += 1) {
        // Moss on the underside, loam under it, then granite, then unbroken deep rock.
        set(x, y, y === roof ? MOSS : y >= roof - 2 ? LOAM : y >= roof - 7 ? GRANITE : WALL);
      }
      ground += Math.round((random() - 0.5) * 2.2);
      ground = Math.max(29, Math.min(35, ground));
      state.floor[x] = ground;
      for (let y = ground; y < h; y += 1) {
        set(x, y, y === ground ? MOSS : y <= ground + 3 ? LOAM : GRANITE);
      }
    }
  }

  function addFloatingRocks() {
    const centres = [];
    for (let rock = 0; rock < 8; rock += 1) {
      const cx = 9 + Math.floor(random() * (w - 18));
      const low = state.ceiling[cx] + 6;
      const high = state.floor[cx] - 7;
      if (high <= low) continue;
      const cy = low + Math.floor(random() * (high - low));
      if (Math.abs(cx - SPAWN_X) < 7 && Math.abs(cy - state.floor[SPAWN_X]) < 7) continue;
      const rx = 2 + Math.floor(random() * 2);
      const ry = 1 + Math.floor(random() * 2);
      for (let dy = -ry; dy <= ry; dy += 1) {
        for (let dx = -rx; dx <= rx; dx += 1) {
          if ((dx * dx) / (rx * rx + 1) + (dy * dy) / (ry * ry + 1) > 1) continue;
          set(cx + dx, cy + dy, Math.abs(dy) === ry ? LOAM : GRANITE);
        }
      }
      set(cx, cy, GRANITE);
      if (random() < 0.55) {
        for (let dx = -1; dx <= 1; dx += 1) {
          if (get(cx + dx, cy + ry + 1) === AIR) set(cx + dx, cy + ry + 1, AMBER);
        }
      }
      centres.push([cx, cy]);
    }
    return centres;
  }

  function addGlowmelt() {
    // Pools sunk into the floor.
    for (let pool = 0; pool < 3; pool += 1) {
      let cx = 10 + Math.floor(random() * (w - 20));
      if (Math.abs(cx - SPAWN_X) < 9) cx = cx < SPAWN_X ? cx - 10 : cx + 10;
      cx = Math.max(7, Math.min(w - 8, cx));
      const row = state.floor[cx];
      const half = 1 + Math.floor(random() * 2);
      for (let dx = -half; dx <= half; dx += 1) {
        const x = cx + dx;
        if (x < 1 || x >= w - 1) continue;
        const top = Math.min(state.floor[x], row);
        set(x, top, LAVA);
        set(x, top + 1, LAVA);
      }
    }
    // Beads of glowmelt hanging from the roof: just as deadly when you fall up into them.
    for (let pool = 0; pool < 2; pool += 1) {
      let cx = 10 + Math.floor(random() * (w - 20));
      if (Math.abs(cx - SPAWN_X) < 10) cx = cx < SPAWN_X ? cx - 12 : cx + 12;
      cx = Math.max(6, Math.min(w - 7, cx));
      for (let dx = -1; dx <= 1; dx += 1) {
        const x = cx + dx;
        if (x < 1 || x >= w - 1) continue;
        set(x, state.ceiling[x], LAVA);
      }
    }
  }

  /**
   * The roof lets go: when gravity turns to pull the hanging beads away from it, every bead detaches
   * into a falling drop, so a flip rains the roof's glowmelt the way gravity now pulls. (With gravity
   * up the beads are pressed into the roof, which is where they stay.) Returns how many let go.
   */
  function detachGlowmelt(gravity) {
    if (gravity <= 0) return 0;
    let detached = 0;
    for (let x = 1; x < w - 1; x += 1) {
      const y = state.ceiling[x];
      if (get(x, y) !== LAVA || !solid(x, y - 1)) continue;
      set(x, y, AIR);
      state.drips.push({ x, y });
      detached += 1;
    }
    return detached;
  }

  function buryShard(x, y) {
    const id = get(x, y);
    if (id !== GRANITE && id !== LOAM) return false;
    set(x, y, SHARD);
    state.shardCells.push([x, y]);
    return true;
  }

  function addShards(rockCentres) {
    state.shardCells.length = 0;
    let placed = 0;
    // Three in the floor island, deep enough that the shaft is a decision.
    for (let i = 0; i < 3 && placed < SHARDS; i += 1) {
      const x = 8 + Math.floor(((i + 0.5) / 3) * (w - 16) + (random() - 0.5) * 8);
      const depth = 4 + Math.floor(random() * 6);
      if (buryShard(Math.max(2, Math.min(w - 3, x)), Math.min(h - 2, state.floor[x] + depth))) placed += 1;
    }
    // Two in the roof island: you have to flip to even see them.
    for (let i = 0; i < 2 && placed < SHARDS; i += 1) {
      const x = 12 + Math.floor(((i + 0.5) / 2) * (w - 26) + (random() - 0.5) * 10);
      const depth = 2 + Math.floor(random() * 4);
      if (buryShard(x, Math.max(2, Math.min(w - 3, state.ceiling[x] - depth))) === false) {
        if (buryShard(x + 1, Math.max(2, state.ceiling[x + 1] - depth))) placed += 1;
      } else placed += 1;
    }
    // Two in the floating rocks, so the open dark has a reason of its own.
    for (let i = 0; placed < SHARDS && i < rockCentres.length * 2; i += 1) {
      const [cx, cy] = rockCentres[i % rockCentres.length];
      if (buryShard(cx, cy) || buryShard(cx + 1, cy) || buryShard(cx, cy + 1)) placed += 1;
    }
    // Anything still missing goes into the floor, never skipped.
    while (placed < SHARDS) {
      const x = 3 + Math.floor(random() * (w - 6));
      const y = Math.min(h - 2, state.floor[x] + 2 + Math.floor(random() * 6));
      if (buryShard(x, y)) placed += 1;
    }
  }

  function generate() {
    cells.fill(AIR);
    state.fallClock = 0;
    state.drips.length = 0;
    carveTerrain();
    for (let y = 0; y < h; y += 1) {
      set(0, y, WALL);
      set(w - 1, y, WALL);
    }
    for (let x = 0; x < w; x += 1) set(x, h - 1, WALL);
    addGlowmelt();
    const rocks = addFloatingRocks();
    addShards(rocks);
  }

  /** Dig a cell out; returns the block that was there, or AIR when nothing could be dug. */
  function dig(x, y) {
    const id = get(x, y);
    if (id === AIR || id === WALL || id === LAVA || !inside(x, y)) return AIR;
    set(x, y, AIR);
    return id;
  }

  /** Put block `id` into an empty cell; false when the cell is taken. */
  function place(x, y, id) {
    if (!inside(x, y) || get(x, y) !== AIR) return false;
    set(x, y, id);
    return true;
  }

  /**
   * Falling glowmelt: a detached bead slips one tile a step the way gravity pulls and settles where the
   * next tile is solid or already molten. It is still LAVA either way, so a touch is still fatal.
   */
  function flowGlowmelt(gravity) {
    let moved = 0;
    for (let i = state.drips.length - 1; i >= 0; i -= 1) {
      const drip = state.drips[i];
      const ny = drip.y + gravity;
      const ahead = inside(drip.x, ny) ? get(drip.x, ny) : WALL;
      if (ahead === AIR) {
        set(drip.x, drip.y, AIR);
        set(drip.x, ny, LAVA);
        drip.y = ny;
        moved += 1;
        continue;
      }
      // Landed: leave its bead of glowmelt where it stopped and forget the drop.
      set(drip.x, drip.y, LAVA);
      state.drips.splice(i, 1);
    }
    return moved;
  }

  /**
   * The twist, made physical: every loose block with nothing solid on the side gravity pulls toward
   * slides one tile that way, so with gravity up an amber spill climbs to the roof.
   */
  function settle(dt, gravity, body = null) {
    state.fallClock += dt;
    if (state.fallClock < FALL_EVERY) return 0;
    state.fallClock -= FALL_EVERY;
    const onBody = (x, y) =>
      body !== null && x + 1 > body.x && x < body.x + body.width && y + 1 > body.y && y < body.y + body.height;
    let moved = 0;
    const start = gravity > 0 ? h - 2 : 1;
    const end = gravity > 0 ? -1 : h;
    const step = gravity > 0 ? -1 : 1;
    for (let y = start; y !== end; y += step) {
      for (let x = 1; x < w - 1; x += 1) {
        const id = get(x, y);
        if (!BLOCKS[id].loose) continue;
        const ny = y + gravity;
        if (!inside(x, ny) || onBody(x, ny)) continue;
        const ahead = get(x, ny);
        if (ahead === AIR) {
          set(x, ny, id);
          set(x, y, AIR);
          moved += 1;
        } else if (ahead === LAVA) {
          set(x, y, AIR);
          moved += 1;
        }
      }
    }
    moved += flowGlowmelt(gravity);
    return moved;
  }

  /** The surface row of the floor island at column x. */
  function floorAt(x) {
    const cx = Math.max(0, Math.min(w - 1, x));
    return state.floor[cx];
  }

  generate();
  return { state, get, set, solid, dig, place, settle, detachGlowmelt, floorAt, generate, width: w, height: h, spawnX: SPAWN_X };
}
