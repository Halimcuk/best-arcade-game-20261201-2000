// NOVA SALVAGE — shots.js
// One job: deterministic screenshot scenes. `?shot=title|play|wave5|end`
// builds a fixed world (seeded RNG, scripted play) and steps it a fixed
// number of frames, so a screenshot is the same render every time. Normal
// play never reads this file's query param.

import { VIEW_WIDTH, PLAYER_Y } from './config.js';
import { createWorld, startWave, updateWorld } from './world.js';

function scriptedInput(world) {
  // A simple autopilot: drift toward the nearest enemy's x, always firing.
  const target = world.enemies.length > 0 ? world.enemies[0].x : VIEW_WIDTH / 2;
  return {
    left: world.player.x > target + 8,
    right: world.player.x < target - 8,
    fire: true,
    pointerX: null,
  };
}

function silentSounds() {
  return {
    shoot() {},
    hit() {},
    graze() {},
    pickup() {},
    hurt() {},
    waveClear() {},
    gameOver() {},
  };
}

function stepWorld(world, steps, dt) {
  const sounds = silentSounds();
  for (let i = 0; i < steps; i++) {
    updateWorld(world, scriptedInput(world), sounds, dt);
    if (world.over) break;
  }
}

function placeEnemies(world, specs) {
  for (const spec of specs) {
    world.enemies.push({
      kind: spec.kind,
      x: spec.x,
      y: spec.y,
      vx: spec.vx ?? 0,
      vy: spec.vy ?? 60,
      radius: spec.radius ?? 18,
      hp: spec.hp ?? 1,
      spin: spec.spin ?? 0.8,
      angle: spec.angle ?? 0.5,
      grazed: false,
      pulse: spec.pulse ?? 0,
    });
  }
}

export function applyShot(world, shot, seed) {
  const sounds = silentSounds();
  if (shot === 'title') {
    world.best = 1240;
    return 'title';
  }
  if (shot === 'play') {
    startWave(world, 2);
    world.score = 2450;
    world.best = 4200;
    world.combo = 3;
    world.comboTimer = 2.0;
    placeEnemies(world, [
      { kind: 'shard', x: 180, y: 150, vy: 70 },
      { kind: 'shard', x: 420, y: 110, vy: 80 },
      { kind: 'weaver', x: 640, y: 190, vx: 90, vy: 110 },
      { kind: 'nova', x: 780, y: 130, vy: 40 },
      { kind: 'shard', x: 300, y: 260, vy: 75 },
      { kind: 'shard', x: 560, y: 230, vy: 72 },
      { kind: 'weaver', x: 90, y: 210, vx: -80, vy: 105 },
      { kind: 'splitter', x: 700, y: 260, vy: 65, radius: 26, hp: 2 },
    ]);
    world.cells.push({ x: 520, y: 300, vy: 70, radius: 10, pulse: 0 });
    world.player.x = 430;
    stepWorld(world, 55, 1 / 60);
    return 'playing';
  }
  if (shot === 'wave5') {
    startWave(world, 5);
    world.score = 12850;
    world.best = 15200;
    world.combo = 6;
    world.comboTimer = 2.2;
    world.hulls = 2;
    placeEnemies(world, [
      { kind: 'shard', x: 120, y: 120, vy: 120 },
      { kind: 'weaver', x: 260, y: 180, vx: -110, vy: 150 },
      { kind: 'splitter', x: 480, y: 140, vy: 100, radius: 26, hp: 2 },
      { kind: 'shard', x: 620, y: 100, vy: 130 },
      { kind: 'nova', x: 760, y: 170, vy: 60 },
      { kind: 'weaver', x: 860, y: 230, vx: 100, vy: 140 },
      { kind: 'shard', x: 380, y: 250, vy: 120 },
      { kind: 'shardling', x: 540, y: 300, vx: 60, vy: 110, radius: 12 },
    ]);
    world.cells.push({ x: 300, y: 320, vy: 70, radius: 10, pulse: 1 });
    world.cells.push({ x: 700, y: 280, vy: 70, radius: 10, pulse: 2 });
    world.player.x = 480;
    stepWorld(world, 150, 1 / 60);
    return 'playing';
  }
  if (shot === 'end') {
    startWave(world, 4);
    world.score = 9730;
    world.best = 9730;
    world.kills = 87;
    world.grazes = 12;
    world.wave = 4;
    world.hulls = 0;
    world.over = true;
    world.overAt = world.time;
    placeEnemies(world, [
      { kind: 'shard', x: 200, y: 200, vy: 80 },
      { kind: 'shard', x: 700, y: 160, vy: 90 },
    ]);
    world.player.y = PLAYER_Y;
    return 'over';
  }
  return null;
}

export function shotSeed(params) {
  const raw = Number(params.get('seed'));
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 7;
}
