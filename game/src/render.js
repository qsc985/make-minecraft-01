// Drawing: the layered cavern, its blocks and shards, the Lamplighter, particles, the HUD (shards,
// clock, gravity dial, hotbar, nearest-shard compass) and the title, paused, victory and lost cards.
// Flat hand-drawn colours, no images: every pixel here is the game's own.
import { AIR, AMBER, BLOCKS, FLIP_COOLDOWN, FLIP_FX, GRANITE, HOTBAR, LAVA, LOAM, MOSS, PLAYER, RUN_SECONDS, SHARD, SHARDS, TILE, VIEW, YIELD } from './config.js';
import { MODE_LOST, MODE_PAUSED, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';

const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
const MONO = '"Consolas", "Cascadia Mono", monospace';

export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function hash(x, y, n) {
  const v = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5453;
  return v - Math.floor(v);
}

export function createRenderer(canvas) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const g = canvas.getContext('2d');
  let now = 0;

  function panel(x, y, w, h, radius = 12, fill = 'rgba(8, 18, 24, 0.74)', stroke = 'rgba(126, 224, 208, 0.2)') {
    g.beginPath();
    g.roundRect(x, y, w, h, radius);
    g.fillStyle = fill;
    g.fill();
    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = 1.5;
      g.stroke();
    }
  }

  function label(text, x, y, size, color, align = 'left', weight = '') {
    g.font = `${weight ? `${weight} ` : ''}${size}px ${FONT}`;
    g.fillStyle = color;
    g.textAlign = align;
    g.fillText(text, x, y);
  }

  function diamond(cx, cy, r, color, glow = 0) {
    g.save();
    if (glow > 0) {
      g.shadowColor = color;
      g.shadowBlur = glow;
    }
    g.beginPath();
    g.moveTo(cx, cy - r);
    g.lineTo(cx + r * 0.72, cy);
    g.lineTo(cx, cy + r);
    g.lineTo(cx - r * 0.72, cy);
    g.closePath();
    g.fillStyle = color;
    g.fill();
    g.restore();
  }

  function drawBackground(game) {
    const { camera, player } = game;
    const sky = g.createLinearGradient(0, 0, 0, VIEW.height);
    sky.addColorStop(0, '#061219');
    sky.addColorStop(0.42, '#0c2830');
    sky.addColorStop(0.72, '#0e2b30');
    sky.addColorStop(1, '#07161b');
    g.fillStyle = sky;
    g.fillRect(0, 0, VIEW.width, VIEW.height);

    // A far cavern the colour of deep water, drifting slower than the blocks.
    const px = -camera.x * 0.16;
    const py = -camera.y * 0.12;
    g.fillStyle = 'rgba(4, 13, 17, 0.5)';
    for (let i = 0; i < 9; i += 1) {
      const bx = ((i * 311 + 90) % 1900) + px;
      const by = 150 + ((i * 173) % 430) + py;
      g.beginPath();
      g.ellipse(bx, by, 190 + (i % 3) * 60, 60 + (i % 4) * 24, (i * 0.7) % 1.2, 0, Math.PI * 2);
      g.fill();
    }
    for (let i = 0; i < 6; i += 1) {
      const bx = ((i * 449 + 260) % 1750) + px * 1.5;
      const by = 60 + ((i * 231) % 540) + py;
      g.beginPath();
      g.ellipse(bx, by, 120, 150, 0.5, 0, Math.PI * 2);
      g.fill();
    }

    // Motes of dust, drifting the way gravity pulls: the twist's quiet tell.
    const drift = now * 16 * (player.body.g > 0 ? 1 : -1);
    for (let i = 0; i < 52; i += 1) {
      const bx = ((i * 397.31) % VIEW.width + Math.sin(now * 0.5 + i) * 9 + VIEW.width) % VIEW.width;
      const by = (((i * 173.7) % VIEW.height + drift) % VIEW.height + VIEW.height) % VIEW.height;
      const a = 0.1 + hash(i, 3, 7) * 0.22;
      g.fillStyle = `rgba(180, 240, 226, ${a})`;
      g.fillRect(bx, by, 1.6, 1.6);
    }

    // A faint seam of glow behind the middle of the cavern.
    const core = g.createRadialGradient(VIEW.width * 0.5, VIEW.height * 0.58, 40, VIEW.width * 0.5, VIEW.height * 0.58, 560);
    core.addColorStop(0, 'rgba(64, 150, 138, 0.14)');
    core.addColorStop(1, 'rgba(64, 150, 138, 0)');
    g.fillStyle = core;
    g.fillRect(0, 0, VIEW.width, VIEW.height);

    // With gravity up, the air itself shows it: thin streaks rising toward the roof.
    if (player.body.g < 0) {
      g.save();
      for (let i = 0; i < 30; i += 1) {
        const speed = 120 + hash(i, 1, 6) * 190;
        const sx = ((i * 211.7 + hash(i, 2, 8) * 400) % (VIEW.width + 80)) - 40;
        const sy = VIEW.height + 60 - ((now * speed + i * 97) % (VIEW.height + 120));
        const length = 26 + hash(i, 3, 9) * 70;
        g.strokeStyle = `rgba(140, 248, 232, ${0.04 + hash(i, 4, 10) * 0.05})`;
        g.lineWidth = 1 + hash(i, 5, 11);
        g.beginPath();
        g.moveTo(sx, sy);
        g.lineTo(sx, sy - length);
        g.stroke();
      }
      g.restore();
      const lift = g.createLinearGradient(0, 0, 0, 260);
      lift.addColorStop(0, 'rgba(95, 232, 221, 0.1)');
      lift.addColorStop(1, 'rgba(95, 232, 221, 0)');
      g.fillStyle = lift;
      g.fillRect(0, 0, VIEW.width, 260);
    }
  }

  function drawTile(id, x, y, sx, sy) {
    const block = BLOCKS[id];
    if (id === LAVA) {
      const wob = Math.sin(now * 2.2 + x * 1.1 + y * 0.4);
      g.save();
      g.shadowColor = 'rgba(255, 84, 36, 0.85)';
      g.shadowBlur = 18;
      g.fillStyle = block.color;
      g.fillRect(sx - 1, sy - 1, TILE + 2, TILE + 2);
      g.restore();
      g.fillStyle = 'rgba(255, 210, 138, 0.7)';
      g.beginPath();
      g.ellipse(sx + TILE / 2 + wob * 3, sy + TILE / 2 + 2, TILE * 0.3, TILE * 0.16, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = block.light;
      g.fillRect(sx + 3, sy + 3, TILE - 6, 3);
      g.fillStyle = 'rgba(255, 255, 255, 0.55)';
      g.fillRect(sx + 8 + wob * 2, sy + 11, 4, 2);
      return;
    }
    if (id === SHARD) {
      g.fillStyle = '#143236';
      g.fillRect(sx, sy, TILE, TILE);
      g.strokeStyle = 'rgba(0, 0, 0, 0.25)';
      g.strokeRect(sx + 0.5, sy + 0.5, TILE - 1, TILE - 1);
      const pulse = 1 + Math.sin(now * 3 + x + y) * 0.12;
      const cx = sx + TILE / 2;
      const cy = sy + TILE / 2;
      const halo = g.createRadialGradient(cx, cy, 1, cx, cy, TILE * 0.8);
      halo.addColorStop(0, 'rgba(95, 232, 221, 0.4)');
      halo.addColorStop(1, 'rgba(95, 232, 221, 0)');
      g.fillStyle = halo;
      g.fillRect(sx - TILE / 2, sy - TILE / 2, TILE * 2, TILE * 2);
      g.save();
      g.shadowColor = '#8ffff4';
      g.shadowBlur = 14;
      diamond(cx, cy, 9.5 * pulse, '#d7fffb');
      diamond(cx, cy, 6.5 * pulse, '#5fe8dd');
      g.restore();
      g.fillStyle = 'rgba(255, 255, 255, 0.85)';
      g.fillRect(cx - 2, cy - 5, 2, 6);
      return;
    }

    g.fillStyle = block.color;
    g.fillRect(sx, sy, TILE, TILE);
    const buried = BLOCKS[gameGet(x - 1, y)].solid && BLOCKS[gameGet(x + 1, y)].solid && BLOCKS[gameGet(x, y - 1)].solid && BLOCKS[gameGet(x, y + 1)].solid;
    if (buried) {
      g.fillStyle = 'rgba(0, 0, 0, 0.16)';
      g.fillRect(sx, sy, TILE, TILE);
    }
    const above = hash(x, y, 1);
    const aboveAir = !BLOCKS[gameGet(x, y - 1)].solid;
    const belowAir = !BLOCKS[gameGet(x, y + 1)].solid;

    // The exposed lip: lit on top, shadowed underneath, so both islands read as rock.
    if (id === MOSS) {
      if (aboveAir) {
        g.fillStyle = block.light;
        g.fillRect(sx, sy, TILE, 5);
        for (let i = 0; i < 4; i += 1) {
          const hx = sx + 3 + i * 6.5 + above * 2;
          g.fillRect(hx, sy, 2, 6 + hash(i, y, 3) * 4);
        }
      }
      if (belowAir) {
        g.fillStyle = block.shade;
        g.fillRect(sx, sy + TILE - 6, TILE, 6);
        for (let i = 0; i < 4; i += 1) {
          const hx = sx + 2 + i * 6.6 + Math.sin(now * 0.8 + i + x) * 0.8;
          g.fillRect(hx, sy + TILE - 2, 2.5, 2 + hash(i, x, 9) * 4);
        }
      }
    } else if (id === AMBER) {
      const glow = 0.22 + 0.1 * Math.sin(now * 2.4 + x * 0.7 + y * 1.3);
      g.fillStyle = `rgba(255, 206, 120, ${glow})`;
      g.fillRect(sx, sy, TILE, TILE);
      g.fillStyle = block.light;
      g.fillRect(sx + 2, sy + 2, TILE - 4, 3);
      g.fillStyle = 'rgba(255, 238, 190, 0.8)';
      g.fillRect(sx + 6, sy + 11, 4, 4);
      g.fillRect(sx + 16, sy + 18, 3, 3);
      g.fillStyle = block.shade;
      g.fillRect(sx + 13, sy + 8, 3, 3);
    } else {
      if (aboveAir) {
        g.fillStyle = block.light;
        g.fillRect(sx, sy, TILE, 3);
      }
      if (belowAir) {
        g.fillStyle = block.shade;
        g.fillRect(sx, sy + TILE - 4, TILE, 4);
      }
    }

    // A speckle or two, seeded from the cell, so stone never looks like wallpaper.
    const flecks = id === GRANITE ? 3 : id === LOAM ? 2 : 1;
    for (let i = 0; i < flecks; i += 1) {
      const fx = sx + 3 + hash(x, y, i + 5) * (TILE - 8);
      const fy = sy + 4 + hash(x, y, i + 11) * (TILE - 9);
      g.fillStyle = i % 2 === 0 ? 'rgba(0, 0, 0, 0.13)' : 'rgba(255, 255, 255, 0.07)';
      g.fillRect(fx, fy, 3, 3);
    }
    g.strokeStyle = 'rgba(0, 0, 0, 0.16)';
    g.lineWidth = 1;
    g.strokeRect(sx + 0.5, sy + 0.5, TILE - 1, TILE - 1);
  }

  // A tiny indirection so drawTile reads cells without needing the whole game object every call.
  let worldRef = null;
  function gameGet(x, y) {
    return worldRef.get(x, y);
  }

  /** A detached bead of glowmelt in flight, if this cell holds one. */
  function dripAt(world, x, y) {
    for (const drip of world.state.drips) if (drip.x === x && drip.y === y) return drip;
    return null;
  }

  function drawTiles(game) {
    const { camera, world } = game;
    worldRef = world;
    const x0 = Math.floor(camera.x / TILE) - 1;
    const x1 = Math.ceil((camera.x + VIEW.width) / TILE) + 1;
    const y0 = Math.floor(camera.y / TILE) - 1;
    const y1 = Math.ceil((camera.y + VIEW.height) / TILE) + 1;
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const id = world.get(x, y);
        if (id === AIR) continue;
        // A falling bead is drawn as a bead with its tail, not as a full tile of glowmelt.
        if (id === LAVA && dripAt(world, x, y)) continue;
        drawTile(id, x, y, Math.round(x * TILE - camera.x), Math.round(y * TILE - camera.y));
      }
    }
  }

  /** The glowmelt a flip knocks off the roof: a bright bead with a tail trailing the way it falls. */
  function drawDrips(game) {
    const { camera, world } = game;
    const dir = game.player.body.g;
    for (const drip of world.state.drips) {
      const cx = (drip.x + 0.5) * TILE - camera.x;
      const cy = (drip.y + 0.5) * TILE - camera.y;
      g.save();
      const halo = g.createRadialGradient(cx, cy, 2, cx, cy, TILE * 1.3);
      halo.addColorStop(0, 'rgba(255, 150, 60, 0.5)');
      halo.addColorStop(1, 'rgba(255, 84, 36, 0)');
      g.fillStyle = halo;
      g.fillRect(cx - TILE * 1.3, cy - TILE * 1.3, TILE * 2.6, TILE * 2.6);
      g.strokeStyle = 'rgba(255, 110, 40, 0.7)';
      g.lineWidth = 6;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(cx, cy - dir * TILE * 0.55);
      g.lineTo(cx, cy);
      g.stroke();
      g.fillStyle = '#ff6a2a';
      g.beginPath();
      g.arc(cx, cy, TILE * 0.26, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#ffe0a0';
      g.beginPath();
      g.arc(cx - 1.5, cy - 1.5, TILE * 0.11, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  }

  function drawAim(game, mouse) {
    const { camera, world } = game;
    const cell = game.cellAt(mouse.x, mouse.y);
    if (!game.player.reaches(cell.x, cell.y)) return;
    const sx = cell.x * TILE - camera.x;
    const sy = cell.y * TILE - camera.y;
    const shard = world.get(cell.x, cell.y) === SHARD;
    g.save();
    g.strokeStyle = shard ? 'rgba(255, 233, 160, 0.95)' : 'rgba(236, 255, 250, 0.8)';
    g.lineWidth = 2;
    const c = 7;
    const corners = [
      [sx + 1, sy + 1, 1, 1],
      [sx + TILE - 1, sy + 1, -1, 1],
      [sx + 1, sy + TILE - 1, 1, -1],
      [sx + TILE - 1, sy + TILE - 1, -1, -1],
    ];
    for (const [cx, cy, dx, dy] of corners) {
      g.beginPath();
      g.moveTo(cx, cy + dy * c);
      g.lineTo(cx, cy);
      g.lineTo(cx + dx * c, cy);
      g.stroke();
    }
    g.restore();
  }

  function drawPlayer(game) {
    const b = game.player.body;
    const { camera } = game;
    const cx = (b.x + PLAYER.width / 2) * TILE - camera.x;
    const cy = (b.y + PLAYER.height / 2) * TILE - camera.y;
    const bob = b.onGround ? Math.sin(now * 5.5) * 0.9 : 0;
    g.save();
    g.translate(cx, cy + bob);
    g.rotate(b.tilt);

    // Lamp light first, a soft pool around the helmet.
    const halo = g.createRadialGradient(0, -24, 2, 0, -24, 34);
    halo.addColorStop(0, 'rgba(255, 226, 150, 0.4)');
    halo.addColorStop(1, 'rgba(255, 226, 150, 0)');
    g.fillStyle = halo;
    g.fillRect(-40, -60, 80, 80);

    g.scale(b.facing * 1.12, 1.12);
    // Pickaxe, held out on the side it faces.
    g.strokeStyle = '#8a6234';
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(9, 5);
    g.lineTo(17, -5);
    g.stroke();
    g.fillStyle = '#b9c6c4';
    g.beginPath();
    g.moveTo(13, -9);
    g.lineTo(21, -8);
    g.lineTo(17, -2);
    g.closePath();
    g.fill();
    // Boots and legs.
    g.fillStyle = '#3e4a52';
    g.fillRect(-8, 13, 7, 9);
    g.fillRect(1, 13, 7, 9);
    g.fillStyle = '#171f24';
    g.fillRect(-9, 19, 9, 4);
    g.fillRect(0, 19, 9, 4);
    // Body.
    g.fillStyle = '#e8dcc0';
    g.beginPath();
    g.roundRect(-9, -8, 18, 23, 4);
    g.fill();
    g.fillStyle = '#c7b792';
    g.fillRect(-9, 8, 18, 4);
    g.fillStyle = '#6a4a2c';
    g.fillRect(-9, 4, 18, 2.5);
    // A satchel of the blocks it carries.
    g.fillStyle = '#3f7a6b';
    g.beginPath();
    g.roundRect(-13, -2, 5, 11, 2);
    g.fill();
    // Head and helmet.
    g.fillStyle = '#f0c98f';
    g.beginPath();
    g.arc(0, -16, 8.5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#f2b544';
    g.beginPath();
    g.arc(0, -18, 9.5, Math.PI * 1.02, Math.PI * 1.98);
    g.fill();
    g.fillStyle = '#d4942a';
    g.fillRect(-10.5, -18.6, 21, 3.2);
    // Visor and the lamp.
    g.fillStyle = '#1c2a2c';
    g.fillRect(1, -18, 6.5, 3.5);
    g.fillStyle = '#ffe08a';
    g.beginPath();
    g.arc(0, -27.5, 3.6, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#a5761f';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(-3, -27.5);
    g.lineTo(3, -27.5);
    g.stroke();
    g.restore();
  }

  function drawFx(game) {
    const { camera } = game;
    for (const p of game.fx) {
      const a = Math.max(0, Math.min(1, p.life / p.max));
      g.globalAlpha = a;
      g.fillStyle = p.color;
      g.fillRect(p.x * TILE - camera.x - p.size / 2, p.y * TILE - camera.y - p.size / 2, p.size, p.size);
    }
    g.globalAlpha = 1;
  }

  function drawVignette() {
    const v = g.createRadialGradient(VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.42, VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.95);
    v.addColorStop(0, 'rgba(0, 0, 0, 0)');
    v.addColorStop(1, 'rgba(0, 8, 10, 0.55)');
    g.fillStyle = v;
    g.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  function drawCompass(game) {
    const target = game.nearestShard();
    const y = 116;
    label('NEAREST SHARD', 30, y, 10, 'rgba(190, 225, 218, 0.6)', 'left', 'bold');
    if (!target) {
      label('none — the roof is clear', 30, y + 18, 12, 'rgba(255, 215, 140, 0.8)');
      return;
    }
    const m = game.player.centre();
    const angle = Math.atan2(target.y - m.y, target.x - m.x);
    g.save();
    g.translate(120, y - 4);
    g.rotate(angle);
    g.fillStyle = 'rgba(95, 232, 221, 0.9)';
    g.beginPath();
    g.moveTo(8, 0);
    g.lineTo(-4, -5);
    g.lineTo(-1, 0);
    g.lineTo(-4, 5);
    g.closePath();
    g.fill();
    g.restore();
    label(`${Math.round(target.distance)} tiles`, 138, y, 12, 'rgba(200, 236, 229, 0.8)');
  }

  function drawHud(game) {
    const { run } = game;
    const timeLeft = RUN_SECONDS - run.time;
    const urgent = timeLeft < 30;

    // Dawn shards.
    panel(24, 20, 250, 80);
    diamond(50, 52, 11, '#5fe8dd', 14);
    label(`${run.shards} / ${SHARDS}`, 76, 56, 27, '#f2f7ee', 'left', 'bold');
    label('DAWN SHARDS', 77, 74, 10, 'rgba(158, 214, 203, 0.75)', 'left', 'bold');
    for (let i = 0; i < SHARDS; i += 1) {
      const cx = 178 + (i % 4) * 16;
      const cy = 46 + Math.floor(i / 4) * 18;
      if (i < run.shards) diamond(cx, cy, 5.5, '#9dfff6', 6);
      else {
        g.strokeStyle = 'rgba(140, 180, 175, 0.5)';
        g.lineWidth = 1.4;
        g.beginPath();
        g.moveTo(cx, cy - 5);
        g.lineTo(cx + 4, cy);
        g.lineTo(cx, cy + 5);
        g.lineTo(cx - 4, cy);
        g.closePath();
        g.stroke();
      }
    }
    drawCompass(game);

    // The clock.
    panel(VIEW.width / 2 - 92, 20, 184, 62);
    label('THE DARK IN', VIEW.width / 2, 39, 10, urgent ? 'rgba(255, 160, 130, 0.95)' : 'rgba(158, 214, 203, 0.75)', 'center', 'bold');
    g.font = `bold 27px ${MONO}`;
    g.textAlign = 'center';
    g.fillStyle = urgent ? `rgba(255, ${120 + Math.floor(Math.sin(now * 8) * 40)}, 100, 1)` : '#f2f7ee';
    g.fillText(formatTime(timeLeft), VIEW.width / 2, 68);
    if (urgent) {
      g.fillStyle = 'rgba(255, 90, 60, 0.05)';
      g.fillRect(0, 0, VIEW.width, VIEW.height);
    }

    // Gravity dial.
    const gp = VIEW.width - 274;
    panel(gp, 20, 250, 100);
    const up = game.player.body.g < 0;
    const accent = up ? '#7ff3e5' : '#ffcf7c';
    g.beginPath();
    g.arc(gp + 38, 61, 23, 0, Math.PI * 2);
    g.fillStyle = up ? 'rgba(95, 232, 221, 0.12)' : 'rgba(255, 196, 100, 0.1)';
    g.fill();
    g.strokeStyle = up ? 'rgba(95, 232, 221, 0.55)' : 'rgba(255, 196, 100, 0.5)';
    g.lineWidth = 1.5;
    g.stroke();
    g.fillStyle = accent;
    g.beginPath();
    if (up) {
      g.moveTo(gp + 38, 46);
      g.lineTo(gp + 48, 63);
      g.lineTo(gp + 42, 63);
      g.lineTo(gp + 42, 76);
      g.lineTo(gp + 34, 76);
      g.lineTo(gp + 34, 63);
      g.lineTo(gp + 28, 63);
    } else {
      g.moveTo(gp + 38, 76);
      g.lineTo(gp + 48, 59);
      g.lineTo(gp + 42, 59);
      g.lineTo(gp + 42, 46);
      g.lineTo(gp + 34, 46);
      g.lineTo(gp + 34, 59);
      g.lineTo(gp + 28, 59);
    }
    g.closePath();
    g.fill();

    label('GRAVITY', gp + 74, 40, 10, 'rgba(158, 214, 203, 0.75)', 'left', 'bold');
    label(up ? 'UP' : 'DOWN', gp + 72, 68, 26, accent, 'left', 'bold');
    const ready = Math.max(0, Math.min(1, 1 - game.player.body.flipClock / FLIP_COOLDOWN));
    g.fillStyle = 'rgba(255, 255, 255, 0.12)';
    g.fillRect(gp + 74, 78, 158, 6);
    g.fillStyle = ready >= 1 ? accent : 'rgba(255, 255, 255, 0.35)';
    g.fillRect(gp + 74, 78, 158 * ready, 6);
    label(ready >= 1 ? 'F · FLIP READY' : 'F · GRAVITY SETTLING', gp + 74, 99, 10, ready >= 1 ? 'rgba(226, 250, 244, 0.9)' : 'rgba(190, 210, 205, 0.5)', 'left', 'bold');
    g.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    g.lineWidth = 1;
    g.strokeRect(gp + 224, 38, 14, 14);
    label('F', gp + 231, 49, 10, 'rgba(230, 250, 244, 0.8)', 'center', 'bold');

    // Message.
    if (run.message) {
      const w = Math.min(520, Math.max(220, run.message.length * 9.4 + 44));
      panel(VIEW.width / 2 - w / 2, 96, w, 34, 17, 'rgba(10, 26, 30, 0.8)', 'rgba(126, 224, 208, 0.28)');
      label(run.message, VIEW.width / 2, 118, 15, '#e8f5ec', 'center');
    }

    // Hotbar.
    const slot = 62;
    const gap = 8;
    const total = HOTBAR.length * slot + (HOTBAR.length - 1) * gap;
    HOTBAR.forEach((id, i) => {
      const x = VIEW.width / 2 - total / 2 + i * (slot + gap);
      const y = VIEW.height - 92;
      const selected = run.slot === i;
      panel(x, y, slot, slot, 10, selected ? 'rgba(16, 44, 44, 0.92)' : 'rgba(8, 18, 24, 0.7)', selected ? 'rgba(140, 255, 238, 0.9)' : 'rgba(126, 224, 208, 0.2)');
      g.fillStyle = BLOCKS[id].color;
      g.beginPath();
      g.roundRect(x + 13, y + 10, slot - 26, slot - 30, 4);
      g.fill();
      g.fillStyle = BLOCKS[id].light;
      g.fillRect(x + 13, y + 10, slot - 26, 3);
      if (id === AMBER) {
        g.fillStyle = 'rgba(255, 232, 170, 0.9)';
        g.fillRect(x + 24, y + 22, 4, 4);
      }
      label(String(i + 1), x + 7, y + 15, 10, 'rgba(220, 245, 238, 0.7)', 'left', 'bold');
      label(String(run.carried[id]), x + slot - 7, y + 15, 11, '#eaf7f1', 'right', 'bold');
      label(BLOCKS[id].name.toUpperCase(), x + slot / 2, y + 50, 9, selected ? '#bdf6ea' : 'rgba(190, 220, 214, 0.55)', 'center', 'bold');
    });

    label('F flip gravity  ·  click dig  ·  right-click build  ·  1-3 pick a block', 26, VIEW.height - 26, 12, 'rgba(205, 232, 226, 0.55)');
    label('P pause', VIEW.width - 26, VIEW.height - 26, 12, 'rgba(205, 232, 226, 0.45)', 'right');
  }

  function centredLines(lines, startY, gap) {
    let y = startY;
    for (const line of lines) {
      label(line.text, VIEW.width / 2, y, line.size, line.color, 'center', line.weight ?? '');
      y += gap;
    }
  }

  function drawTitle(game, best) {
    const top = g.createLinearGradient(0, 0, 0, VIEW.height);
    top.addColorStop(0, 'rgba(4, 12, 16, 0.82)');
    top.addColorStop(0.34, 'rgba(4, 12, 16, 0.45)');
    top.addColorStop(0.62, 'rgba(4, 12, 16, 0.3)');
    top.addColorStop(1, 'rgba(4, 12, 16, 0.78)');
    g.fillStyle = top;
    g.fillRect(0, 0, VIEW.width, VIEW.height);

    g.save();
    g.textAlign = 'center';
    g.letterSpacing = '5px';
    label('A CAVERN TALE IN TWO GRAVITIES', VIEW.width / 2, 132, 12, 'rgba(127, 216, 205, 0.9)', 'center', 'bold');
    g.letterSpacing = '14px';
    g.font = `bold 104px ${FONT}`;
    g.shadowColor = 'rgba(95, 232, 221, 0.55)';
    g.shadowBlur = 34;
    g.fillStyle = '#f5eedb';
    g.fillText('UPHEAVAL', VIEW.width / 2 + 7, 232);
    g.restore();

    g.save();
    g.globalAlpha = 0.85;
    g.fillStyle = 'rgba(127, 216, 205, 0.5)';
    g.fillRect(VIEW.width / 2 - 240, 258, 190, 1);
    g.fillRect(VIEW.width / 2 + 50, 258, 190, 1);
    g.restore();
    diamond(VIEW.width / 2, 258, 6, '#8ffff4', 8);

    label('Mine the floor. Then fall to the ceiling.', VIEW.width / 2, 302, 25, '#d7ece5', 'center');
    label('Seven dawn shards hang in a cavern that grew upside down.', VIEW.width / 2, 334, 15, 'rgba(190, 222, 214, 0.8)', 'center');
    label('Dig them out before the dark closes in. F answers to you, not to the floor.', VIEW.width / 2, 357, 15, 'rgba(190, 222, 214, 0.8)', 'center');

    panel(VIEW.width / 2 - 330, 390, 660, 100, 14, 'rgba(7, 20, 24, 0.72)');
    label('A  D  walk   ·   W  or  SPACE  jump   ·   F  flip gravity', VIEW.width / 2, 422, 16, 'rgba(230, 245, 239, 0.92)', 'center');
    label('Click dig   ·   Right-click build   ·   1-3 pick a block   ·   P pause', VIEW.width / 2, 449, 16, 'rgba(210, 234, 228, 0.8)', 'center');
    label('Amber falls the way gravity pulls. A roof is only a floor you misjudged.', VIEW.width / 2, 474, 13, 'rgba(255, 207, 124, 0.85)', 'center');

    const pulse = 0.55 + 0.45 * Math.sin(now * 3.2);
    g.save();
    g.globalAlpha = pulse;
    label('PRESS SPACE OR CLICK TO FALL IN', VIEW.width / 2, 528, 20, '#9dfff6', 'center', 'bold');
    g.restore();
    if (best > 0) label(`BEST DESCENT  ${formatTime(best)}`, VIEW.width / 2, 558, 13, 'rgba(200, 232, 226, 0.6)', 'center', 'bold');
  }

  function drawWon(game, best) {
    g.fillStyle = 'rgba(3, 14, 16, 0.72)';
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    const glow = g.createRadialGradient(VIEW.width / 2, 300, 20, VIEW.width / 2, 300, 420);
    glow.addColorStop(0, 'rgba(95, 232, 221, 0.2)');
    glow.addColorStop(1, 'rgba(95, 232, 221, 0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, VIEW.width, VIEW.height);

    centredLines(
      [
        { text: 'THE CAVERN SINGS', size: 60, color: '#f6f1dc', weight: 'bold' },
        { text: 'All seven dawn shards, dug from both sides of the world.', size: 20, color: 'rgba(199, 236, 228, 0.9)' },
      ],
      268,
      44,
    );
    diamond(VIEW.width / 2, 350, 17, '#9dfff6', 26);

    const left = RUN_SECONDS - game.run.time;
    panel(VIEW.width / 2 - 260, 390, 520, 132, 14, 'rgba(7, 22, 26, 0.8)');
    label(`TIME TO SPARE  ${formatTime(left)}`, VIEW.width / 2, 426, 17, '#e9f8f2', 'center', 'bold');
    label(`${game.run.dug} blocks dug   ·   ${game.run.placed} placed   ·   ${formatTime(game.run.time)} elapsed`, VIEW.width / 2, 456, 14, 'rgba(196, 226, 219, 0.85)', 'center');
    label(best > 0 ? `BEST DESCENT  ${formatTime(best)}` : '', VIEW.width / 2, 484, 13, 'rgba(255, 207, 124, 0.85)', 'center', 'bold');
    label('The Lamplighter keeps the shards, and the roof keeps the sky.', VIEW.width / 2, 506, 12, 'rgba(190, 220, 214, 0.55)', 'center');

    const pulse = 0.6 + 0.4 * Math.sin(now * 3.4);
    g.save();
    g.globalAlpha = pulse;
    label('PRESS SPACE TO FALL AGAIN', VIEW.width / 2, 570, 19, '#9dfff6', 'center', 'bold');
    g.restore();
  }

  function drawLost(game) {
    g.fillStyle = 'rgba(10, 5, 7, 0.74)';
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    const warm = g.createRadialGradient(VIEW.width / 2, 330, 20, VIEW.width / 2, 330, 460);
    warm.addColorStop(0, 'rgba(255, 106, 42, 0.16)');
    warm.addColorStop(1, 'rgba(255, 106, 42, 0)');
    g.fillStyle = warm;
    g.fillRect(0, 0, VIEW.width, VIEW.height);

    const heading = game.run.cause === 'Swallowed by the glowmelt' ? 'SWALLOWED BY THE GLOWMELT' : 'THE DARK CAUGHT YOU';
    centredLines(
      [
        { text: heading, size: 54, color: '#f6d9c4', weight: 'bold' },
        { text: `${game.run.shards} of ${SHARDS} dawn shards dug before the end`, size: 21, color: 'rgba(240, 208, 190, 0.9)' },
      ],
      292,
      43,
    );
    label(`Fell in ${formatTime(game.run.time)}`, VIEW.width / 2, 392, 16, 'rgba(235, 205, 190, 0.7)', 'center');
    panel(VIEW.width / 2 - 260, 416, 520, 62, 12, 'rgba(26, 12, 10, 0.7)', 'rgba(255, 150, 100, 0.2)');
    label('A roof is just a floor above you. Flip sooner.', VIEW.width / 2, 453, 15, 'rgba(255, 200, 160, 0.85)', 'center');
    const pulse = 0.6 + 0.4 * Math.sin(now * 3.4);
    g.save();
    g.globalAlpha = pulse;
    label('PRESS SPACE TO TRY ANOTHER CAVERN', VIEW.width / 2, 532, 19, '#ffd9a8', 'center', 'bold');
    g.restore();
  }

  function drawPaused(game) {
    g.fillStyle = 'rgba(3, 12, 15, 0.6)';
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    label('FROZEN', VIEW.width / 2, 334, 56, '#eaf6ef', 'center', 'bold');
    label('The dark waits politely.', VIEW.width / 2, 376, 18, 'rgba(190, 222, 216, 0.8)', 'center');
    label('Press P or Space to go on', VIEW.width / 2, 430, 17, '#9dfff6', 'center');
  }

  /** Paint a whole frame for `game` in its mode; `best` is the best descent kept (0 for none). */
  function draw(game, mouse, best) {
    now = performance.now() / 1000;
    const flipLeft = game.run.flipFx ?? 0;
    drawBackground(game);
    g.save();
    // The flip's short knock: the world shivers, fading as the new gravity takes hold.
    if (flipLeft > 0) {
      const amp = 8 * (flipLeft / FLIP_FX);
      g.translate(Math.sin(flipLeft * 92) * amp, Math.cos(flipLeft * 67) * amp * 0.55);
    }
    drawTiles(game);
    drawDrips(game);
    if (game.run.mode === MODE_PLAY || game.run.mode === MODE_PAUSED) drawAim(game, mouse);
    drawPlayer(game);
    drawFx(game);
    g.restore();
    drawVignette();
    // And a brief pale flash, so the eye reads the turn even mid-fall.
    if (flipLeft > 0) {
      const flash = Math.min(1, flipLeft / FLIP_FX);
      g.fillStyle = `rgba(198, 255, 246, ${0.26 * flash * flash})`;
      g.fillRect(0, 0, VIEW.width, VIEW.height);
    }
    if (game.run.mode === MODE_PLAY || game.run.mode === MODE_PAUSED) drawHud(game);
    if (game.run.mode === MODE_TITLE) drawTitle(game, best);
    else if (game.run.mode === MODE_WON) drawWon(game, best);
    else if (game.run.mode === MODE_LOST) drawLost(game);
    else if (game.run.mode === MODE_PAUSED) drawPaused(game);
  }

  return { draw };
}
