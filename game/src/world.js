// NOVA SALVAGE — world.js
// One job: the whole simulation — player, bolts, enemies, pickups, particles,
// scoring, combo, graze, waves and lives. It knows nothing about drawing or
// the DOM; render.js turns this state into pixels.

import {
  VIEW_WIDTH,
  VIEW_HEIGHT,
  PLAY_TOP,
  PLAY_BOTTOM,
  PLAYER_Y,
  PLAYER_SPEED,
  PLAYER_RADIUS,
  BOLT_SPEED,
  BOLT_COOLDOWN,
  START_HULLS,
  COMBO_WINDOW,
  MAX_COMBO,
  GRAZE_RADIUS,
  GRAZE_POINTS,
  POINTS,
  wavePlan,
} from './config.js';
import { mulberry32, range, pick, chance } from './random.js';

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < 110; i++) {
    stars.push({
      x: rng() * VIEW_WIDTH,
      y: rng() * VIEW_HEIGHT,
      size: 1 + rng() * 2,
      twinkle: rng() * Math.PI * 2,
      speed: 6 + rng() * 18,
    });
  }
  return {
    rng,
    stars,
    time: 0,
    score: 0,
    best: 0,
    hulls: START_HULLS,
    wave: 1,
    combo: 0,
    comboTimer: 0,
    kills: 0,
    grazes: 0,
    player: { x: VIEW_WIDTH / 2, y: PLAYER_Y, radius: PLAYER_RADIUS, invulnerable: 0, tilt: 0 },
    bolts: [],
    enemies: [],
    cells: [],
    particles: [],
    floats: [],
    boltCooldown: 0,
    spawnQueue: [],
    spawnTimer: 0,
    waveState: 'fighting',
    waveTimer: 0,
    shake: 0,
    flash: 0,
    over: false,
    overAt: 0,
  };
}

export function startWave(world, wave) {
  const plan = wavePlan(wave);
  world.wave = wave;
  world.waveState = 'fighting';
  world.spawnQueue = [];
  const kinds = [];
  for (let i = 0; i < plan.shard; i++) kinds.push('shard');
  for (let i = 0; i < plan.weaver; i++) kinds.push('weaver');
  for (let i = 0; i < plan.splitter; i++) kinds.push('splitter');
  for (let i = 0; i < plan.nova; i++) kinds.push('nova');
  // Shuffle the spawn order so no two waves play the same.
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = Math.floor(world.rng() * (i + 1));
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }
  for (const kind of kinds) world.spawnQueue.push({ kind, delay: plan.spawnGap });
  world.spawnTimer = 0.6;
}

function spawnEnemy(world, kind) {
  const plan = wavePlan(world.wave);
  const base = {
    kind,
    x: range(world.rng, 40, VIEW_WIDTH - 40),
    y: -30,
    vx: 0,
    vy: plan.fallSpeed * range(world.rng, 0.85, 1.2),
    radius: 18,
    hp: 1,
    spin: range(world.rng, -1.6, 1.6),
    angle: world.rng() * Math.PI * 2,
    grazed: false,
    pulse: world.rng() * Math.PI * 2,
  };
  if (kind === 'weaver') {
    base.radius = 16;
    base.vy *= 1.35;
    base.vx = pick(world.rng, [-90, 90]);
    base.hp = 1;
  } else if (kind === 'splitter') {
    base.radius = 26;
    base.hp = 2;
  } else if (kind === 'nova') {
    base.radius = 22;
    base.vy *= 0.6;
    base.hp = 3;
  }
  world.enemies.push(base);
}

export function fireBolt(world, sounds) {
  if (world.boltCooldown > 0 || world.over) return;
  world.boltCooldown = BOLT_COOLDOWN;
  world.bolts.push({
    x: world.player.x,
    y: world.player.y - 22,
    vy: -BOLT_SPEED,
    radius: 4,
  });
  sounds.shoot();
}

function addFloat(world, x, y, text, color) {
  world.floats.push({ x, y, text, color, life: 0.9, maxLife: 0.9 });
}

function burst(world, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = world.rng() * Math.PI * 2;
    const speed = range(world.rng, 40, 220);
    world.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: range(world.rng, 0.3, 0.7),
      maxLife: 0.7,
      size: range(world.rng, 2, 5),
      color,
    });
  }
}

function awardPoints(world, base, x, y) {
  const multiplier = 1 + Math.min(world.combo, MAX_COMBO - 1) * 0.5;
  const gained = Math.round(base * multiplier);
  world.score += gained;
  addFloat(world, x, y, `+${gained}`, '#ffe45e');
  return gained;
}

function destroyEnemy(world, enemy, sounds, byBolt) {
  const colors = { shard: '#ff5d7a', weaver: '#ff9a3d', splitter: '#c77dff', nova: '#ffd94d', shardling: '#ff5d7a' };
  burst(world, enemy.x, enemy.y, colors[enemy.kind] ?? '#ffffff', enemy.kind === 'nova' ? 26 : 14);
  world.kills += 1;
  world.combo += 1;
  world.comboTimer = COMBO_WINDOW;
  awardPoints(world, POINTS[enemy.kind] ?? 100, enemy.x, enemy.y);
  if (enemy.kind === 'splitter') {
    for (const dx of [-26, 26]) {
      world.enemies.push({
        kind: 'shardling',
        x: enemy.x + dx,
        y: enemy.y,
        vx: dx * 2.4,
        vy: 90,
        radius: 12,
        hp: 1,
        spin: 2.4,
        angle: 0,
        grazed: false,
        pulse: 0,
      });
    }
  }
  if (chance(world.rng, enemy.kind === 'nova' ? 1 : 0.35)) {
    world.cells.push({ x: enemy.x, y: enemy.y, vy: 70, radius: 10, pulse: 0 });
  }
  if (byBolt) sounds.hit();
}

function hurtPlayer(world, sounds) {
  if (world.player.invulnerable > 0 || world.over) return;
  world.hulls -= 1;
  world.combo = 0;
  world.comboTimer = 0;
  world.player.invulnerable = 2.2;
  world.shake = 10;
  world.flash = 0.5;
  burst(world, world.player.x, world.player.y, '#37f2d4', 22);
  sounds.hurt();
  if (world.hulls <= 0) {
    world.over = true;
    world.overAt = world.time;
    world.best = Math.max(world.best, world.score);
    sounds.gameOver();
  }
}

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function updateWorld(world, input, sounds, dt) {
  world.time += dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 26);
  if (world.flash > 0) world.flash = Math.max(0, world.flash - dt * 1.4);
  if (world.boltCooldown > 0) world.boltCooldown -= dt;
  if (world.player.invulnerable > 0) world.player.invulnerable -= dt;
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 0;
  }

  for (const star of world.stars) {
    star.y += star.speed * dt;
    if (star.y > VIEW_HEIGHT) {
      star.y = -4;
      star.x = world.rng() * VIEW_WIDTH;
    }
    star.twinkle += dt * 3;
  }

  if (world.over) {
    updateParticles(world, dt);
    updateFloats(world, dt);
    return;
  }

  // Player movement: keyboard first, mouse steers when it moved recently.
  const player = world.player;
  let targetX = player.x;
  if (input.left) targetX -= PLAYER_SPEED * dt;
  if (input.right) targetX += PLAYER_SPEED * dt;
  if (input.pointerX !== null && !input.left && !input.right) {
    const diff = input.pointerX - player.x;
    targetX = player.x + diff * Math.min(1, dt * 14);
  }
  player.tilt = Math.max(-0.4, Math.min(0.4, (targetX - player.x) * 0.02));
  player.x = Math.max(28, Math.min(VIEW_WIDTH - 28, targetX));
  if (input.fire) fireBolt(world, sounds);

  // Spawning.
  if (world.spawnQueue.length > 0) {
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      const next = world.spawnQueue.shift();
      spawnEnemy(world, next.kind);
      world.spawnTimer = next.delay;
    }
  } else if (world.enemies.length === 0 && world.waveState === 'fighting') {
    world.waveState = 'cleared';
    world.waveTimer = 2.2;
    const bonus = POINTS.waveClear * world.wave;
    world.score += bonus;
    addFloat(world, VIEW_WIDTH / 2, VIEW_HEIGHT / 2 - 40, `WAVE ${world.wave} CLEAR  +${bonus}`, '#7dff8a');
    sounds.waveClear();
  }
  if (world.waveState === 'cleared') {
    world.waveTimer -= dt;
    if (world.waveTimer <= 0) startWave(world, world.wave + 1);
  }

  // Bolts.
  for (const bolt of world.bolts) bolt.y += bolt.vy * dt;
  world.bolts = world.bolts.filter((bolt) => bolt.y > -12);

  // Enemies.
  for (const enemy of world.enemies) {
    enemy.angle += enemy.spin * dt;
    enemy.pulse += dt * 4;
    if (enemy.kind === 'weaver') {
      enemy.x += enemy.vx * dt;
      if (enemy.x < 30 || enemy.x > VIEW_WIDTH - 30) enemy.vx *= -1;
    }
    if (enemy.kind === 'nova') {
      enemy.x += Math.sin(enemy.pulse) * 46 * dt;
    }
    enemy.y += enemy.vy * dt;
    // Graze: a shard slipping past the skiff pays for the risk.
    if (!enemy.grazed && enemy.y > player.y - 4 && enemy.y < player.y + 60) {
      const d = distance(enemy.x, enemy.y, player.x, player.y);
      if (d < player.radius + GRAZE_RADIUS && d > player.radius + enemy.radius) {
        enemy.grazed = true;
        world.grazes += 1;
        world.score += GRAZE_POINTS;
        addFloat(world, player.x, player.y - 34, `GRAZE +${GRAZE_POINTS}`, '#9ffbe9');
        sounds.graze();
      }
    }
  }

  // Bolt hits.
  for (const bolt of world.bolts) {
    for (const enemy of world.enemies) {
      if (enemy.hp <= 0) continue;
      if (distance(bolt.x, bolt.y, enemy.x, enemy.y) < bolt.radius + enemy.radius) {
        bolt.y = -100;
        enemy.hp -= 1;
        if (enemy.hp <= 0) destroyEnemy(world, enemy, sounds, true);
        break;
      }
    }
  }
  world.enemies = world.enemies.filter((enemy) => enemy.hp > 0 && enemy.y < PLAY_BOTTOM + 60);

  // Enemy hits the player: a clear reason for every death.
  for (const enemy of world.enemies) {
    if (distance(enemy.x, enemy.y, player.x, player.y) < enemy.radius + player.radius - 4) {
      enemy.hp = 0;
      burst(world, enemy.x, enemy.y, '#ff5d7a', 16);
      hurtPlayer(world, sounds);
    }
  }
  world.enemies = world.enemies.filter((enemy) => enemy.hp > 0);

  // Cells drift down; catching one keeps the combo alive.
  for (const cell of world.cells) {
    cell.y += cell.vy * dt;
    cell.pulse += dt * 5;
    if (distance(cell.x, cell.y, player.x, player.y) < cell.radius + player.radius + 6) {
      cell.y = PLAY_BOTTOM + 999;
      world.score += POINTS.cell;
      world.comboTimer = COMBO_WINDOW;
      addFloat(world, cell.x, cell.y - 12, `CELL +${POINTS.cell}`, '#7dff8a');
      sounds.pickup();
    }
  }
  world.cells = world.cells.filter((cell) => cell.y < PLAY_BOTTOM + 40);

  updateParticles(world, dt);
  updateFloats(world, dt);
}

function updateParticles(world, dt) {
  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.98;
    p.vy *= 0.98;
    p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
}

function updateFloats(world, dt) {
  for (const f of world.floats) {
    f.y -= 34 * dt;
    f.life -= dt;
  }
  world.floats = world.floats.filter((f) => f.life > 0);
}

export function resetWorld(world, seed) {
  const fresh = createWorld(seed);
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
  startWave(world, 1);
}
