// NOVA SALVAGE — main.js
// One job: wire everything together — the frame loop, the screen state
// machine (title / playing / paused / over), canvas scaling, and the
// deterministic screenshot mode (?shot=...). Simulation lives in world.js,
// drawing in render.js, input in input.js, sound in audio.js.

import { VIEW_WIDTH, VIEW_HEIGHT } from './config.js';
import { createWorld, startWave, updateWorld, resetWorld } from './world.js';
import { createInput, consumePresses } from './input.js';
import { createSoundBank } from './audio.js';
import {
  drawBackground,
  drawPlayer,
  drawEnemies,
  drawBoltsCellsParticles,
  drawHud,
  drawTitle,
  drawPaused,
  drawWaveBanner,
  drawGameOver,
} from './render.js';
import { applyShot, shotSeed } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = shotSeed(params);

const sounds = createSoundBank();
const input = createInput(canvas);
const world = createWorld(seed);
world.best = 0;

let screen = 'title';
let lastTime = 0;
let announced = '';

function resizeCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_WIDTH, window.innerHeight / VIEW_HEIGHT);
  canvas.width = Math.round(VIEW_WIDTH * scale);
  canvas.height = Math.round(VIEW_HEIGHT * scale);
  canvas.style.width = `${canvas.width}px`;
  canvas.style.height = `${canvas.height}px`;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function announce(text) {
  if (text === announced) return;
  announced = text;
  statusEl.textContent = text;
}

function startGame() {
  sounds.unlock();
  resetWorld(world, (Math.random() * 1e9) | 0);
  screen = 'playing';
}

function render() {
  ctx.save();
  ctx.scale(canvas.width / VIEW_WIDTH, canvas.height / VIEW_HEIGHT);
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawBackground(ctx, world);
  drawBoltsCellsParticles(ctx, world);
  drawEnemies(ctx, world);
  drawPlayer(ctx, world);
  drawHud(ctx, world);
  if (screen === 'title') drawTitle(ctx, world);
  if (screen === 'paused') drawPaused(ctx);
  if (screen === 'playing' || screen === 'paused') drawWaveBanner(ctx, world);
  if (screen === 'over') drawGameOver(ctx, world);
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255, 77, 109, ${world.flash * 0.35})`;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  }
  ctx.restore();
}

function frame(time) {
  const dt = Math.min(0.05, (time - lastTime) / 1000 || 0.016);
  lastTime = time;
  const pressed = consumePresses(input);
  if (pressed.mute) {
    const muted = sounds.toggleMute();
    announce(muted ? 'Sound off' : 'Sound on');
  }
  if (screen === 'title') {
    world.time += dt;
    for (const star of world.stars) {
      star.y += star.speed * dt;
      if (star.y > VIEW_HEIGHT) star.y = -4;
    }
    if (pressed.fire || pressed.restart) startGame();
    announce('Nova Salvage title screen. Press space to launch.');
  } else if (screen === 'playing') {
    if (pressed.pause) {
      screen = 'paused';
    } else {
      updateWorld(world, input, sounds, dt);
      if (world.over) screen = 'over';
      announce(`Score ${world.score}. Wave ${world.wave}. Hulls ${world.hulls}.`);
    }
  } else if (screen === 'paused') {
    if (pressed.pause || pressed.fire) screen = 'playing';
    announce('Paused. Press P to keep flying.');
  } else if (screen === 'over') {
    world.time += dt;
    if (pressed.restart || pressed.fire) startGame();
    announce(`Game over. Final score ${world.score}. Press R to fly again.`);
  }
  render();
  requestAnimationFrame(frame);
}

if (shotName) {
  // Screenshot mode: build the scene once, render it, keep it still.
  const result = applyShot(world, shotName, seed);
  if (result === 'title') screen = 'title';
  else if (result === 'playing') screen = 'playing';
  else if (result === 'over') screen = 'over';
  else screen = 'title';
  world.time = 3;
  render();
  document.title = `NOVA SALVAGE — ${shotName}`;
} else {
  startWave(world, 1);
  requestAnimationFrame(frame);
}
