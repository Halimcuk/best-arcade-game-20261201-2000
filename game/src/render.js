// NOVA SALVAGE — render.js
// One job: turn world state into pixels on the canvas — starfield, player,
// enemies, particles, the HUD (score top, hulls top-left, wave top-right)
// and the title, pause and game-over screens. No simulation lives here.

import { VIEW_WIDTH, VIEW_HEIGHT, PLAY_TOP, PALETTE, TITLE, TAGLINE } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawBackground(ctx, world) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  for (const star of world.stars) {
    const alpha = 0.35 + 0.65 * Math.abs(Math.sin(star.twinkle));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#dfe8ff';
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = PALETTE.grid;
  ctx.globalAlpha = 0.25;
  ctx.lineWidth = 1;
  for (let y = PLAY_TOP + 60; y < VIEW_HEIGHT; y += 60) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW_WIDTH, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export function drawPlayer(ctx, world) {
  const p = world.player;
  if (world.over) return;
  if (p.invulnerable > 0 && Math.floor(world.time * 12) % 2 === 0) return;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.tilt);
  ctx.shadowColor = PALETTE.player;
  ctx.shadowBlur = 18;
  ctx.fillStyle = PALETTE.player;
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(14, 12);
  ctx.lineTo(6, 8);
  ctx.lineTo(0, 14);
  ctx.lineTo(-6, 8);
  ctx.lineTo(-14, 12);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.playerGlow;
  ctx.beginPath();
  ctx.arc(0, -4, 4, 0, Math.PI * 2);
  ctx.fill();
  const flame = 10 + Math.sin(world.time * 24) * 4;
  ctx.fillStyle = '#ff9a3d';
  ctx.beginPath();
  ctx.moveTo(-5, 14);
  ctx.lineTo(0, 14 + flame);
  ctx.lineTo(5, 14);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawShardShape(ctx, enemy, color, dark) {
  ctx.save();
  ctx.translate(enemy.x, enemy.y);
  ctx.rotate(enemy.angle);
  ctx.fillStyle = color;
  ctx.strokeStyle = dark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  const spikes = 7;
  for (let i = 0; i < spikes; i++) {
    const a = (i / spikes) * Math.PI * 2;
    const r = i % 2 === 0 ? enemy.radius : enemy.radius * 0.55;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.arc(0, 0, enemy.radius * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawEnemies(ctx, world) {
  for (const enemy of world.enemies) {
    if (enemy.kind === 'shard' || enemy.kind === 'shardling') {
      drawShardShape(ctx, enemy, PALETTE.shard, PALETTE.shardDark);
    } else if (enemy.kind === 'weaver') {
      ctx.save();
      ctx.translate(enemy.x, enemy.y);
      ctx.rotate(enemy.angle * 0.5);
      ctx.fillStyle = PALETTE.weaver;
      ctx.shadowColor = PALETTE.weaver;
      ctx.shadowBlur = 12;
      ctx.fillRect(-enemy.radius, -6, enemy.radius * 2, 12);
      ctx.beginPath();
      ctx.moveTo(enemy.radius, 0);
      ctx.lineTo(enemy.radius + 12, -8);
      ctx.lineTo(enemy.radius + 12, 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (enemy.kind === 'splitter') {
      drawShardShape(ctx, enemy, PALETTE.splitter, '#7b2fbe');
      ctx.save();
      ctx.translate(enemy.x, enemy.y);
      ctx.strokeStyle = '#e9d5ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, enemy.radius * 0.55, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (enemy.kind === 'nova') {
      const pulse = 1 + Math.sin(enemy.pulse) * 0.15;
      ctx.save();
      ctx.translate(enemy.x, enemy.y);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = PALETTE.nova;
      ctx.shadowColor = PALETTE.nova;
      ctx.shadowBlur = 24;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const r = i % 2 === 0 ? enemy.radius : enemy.radius * 0.5;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    if (enemy.hp > 1) {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`x${enemy.hp}`, enemy.x, enemy.y - enemy.radius - 6);
    }
  }
}

export function drawBoltsCellsParticles(ctx, world) {
  for (const bolt of world.bolts) {
    ctx.fillStyle = PALETTE.bolt;
    ctx.shadowColor = PALETTE.bolt;
    ctx.shadowBlur = 10;
    roundRect(ctx, bolt.x - 3, bolt.y - 12, 6, 22, 3);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  for (const cell of world.cells) {
    const bob = Math.sin(cell.pulse) * 2;
    ctx.save();
    ctx.translate(cell.x, cell.y + bob);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = PALETTE.cell;
    ctx.shadowColor = PALETTE.cell;
    ctx.shadowBlur = 12;
    ctx.fillRect(-7, -7, 14, 14);
    ctx.restore();
  }
  ctx.shadowBlur = 0;
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'center';
  for (const f of world.floats) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

// The HUD: score dead centre at the top, hulls top-left, wave top-right.
export function drawHud(ctx, world) {
  ctx.fillStyle = 'rgba(5, 8, 24, 0.55)';
  ctx.fillRect(0, 0, VIEW_WIDTH, PLAY_TOP);
  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, PLAY_TOP);
  ctx.lineTo(VIEW_WIDTH, PLAY_TOP);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = 'bold 12px monospace';
  ctx.fillText('HULLS', 18, 22);
  for (let i = 0; i < 3; i++) {
    const x = 26 + i * 30;
    const y = 42;
    ctx.fillStyle = i < world.hulls ? PALETTE.player : 'rgba(120,130,170,0.35)';
    ctx.beginPath();
    ctx.moveTo(x, y - 6);
    ctx.lineTo(x + 8, y + 5);
    ctx.lineTo(x, y + 10);
    ctx.lineTo(x - 8, y + 5);
    ctx.closePath();
    ctx.fill();
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = 'bold 12px monospace';
  ctx.fillText('SCORE', VIEW_WIDTH / 2, 20);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 30px monospace';
  ctx.fillText(String(world.score).padStart(6, '0'), VIEW_WIDTH / 2, 52);
  if (world.combo >= 2) {
    ctx.fillStyle = '#ffe45e';
    ctx.font = 'bold 15px monospace';
    ctx.fillText(`COMBO x${1 + Math.min(world.combo, 4) * 0.5}  (${world.combo} HITS)`, VIEW_WIDTH / 2, 68);
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = 'bold 12px monospace';
  ctx.fillText('WAVE', VIEW_WIDTH - 18, 22);
  ctx.fillStyle = PALETTE.banner;
  ctx.font = 'bold 30px monospace';
  ctx.fillText(String(world.wave).padStart(2, '0'), VIEW_WIDTH - 18, 52);
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = '11px monospace';
  ctx.fillText(`BEST ${world.best}`, VIEW_WIDTH - 18, 68);
}

export function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(5, 8, 24, 0.62)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.banner;
  ctx.font = 'bold 64px monospace';
  ctx.shadowColor = PALETTE.banner;
  ctx.shadowBlur = 26;
  ctx.fillText(TITLE, VIEW_WIDTH / 2, 210);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.text;
  ctx.font = '20px monospace';
  ctx.fillText(TAGLINE, VIEW_WIDTH / 2, 252);
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = '17px monospace';
  ctx.fillText('ARROWS / MOUSE to steer   —   SPACE / CLICK to fire', VIEW_WIDTH / 2, 320);
  ctx.fillText('Graze a shard for +25   —   Chain kills for a combo   —   P pause   M mute', VIEW_WIDTH / 2, 348);
  ctx.fillStyle = '#ffe45e';
  ctx.font = 'bold 22px monospace';
  ctx.fillText('PRESS SPACE OR CLICK TO LAUNCH', VIEW_WIDTH / 2, 420);
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = '14px monospace';
  ctx.fillText('3 hulls. Every wave is faster. Nova stars are worth 500.', VIEW_WIDTH / 2, 470);
  if (world.best > 0) {
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 16px monospace';
    ctx.fillText(`BEST SCORE ${world.best}`, VIEW_WIDTH / 2, 510);
  }
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(5, 8, 24, 0.6)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 44px monospace';
  ctx.fillText('PAUSED', VIEW_WIDTH / 2, 300);
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = '18px monospace';
  ctx.fillText('Press P to keep flying', VIEW_WIDTH / 2, 340);
}

export function drawWaveBanner(ctx, world) {
  if (world.waveState !== 'cleared') return;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7dff8a';
  ctx.font = 'bold 40px monospace';
  ctx.shadowColor = '#7dff8a';
  ctx.shadowBlur = 18;
  ctx.fillText(`WAVE ${world.wave} CLEAR`, VIEW_WIDTH / 2, VIEW_HEIGHT / 2 - 90);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.text;
  ctx.font = '20px monospace';
  ctx.fillText(`Next wave in ${Math.max(0, world.waveTimer).toFixed(1)}s — it flies faster`, VIEW_WIDTH / 2, VIEW_HEIGHT / 2 - 52);
}

export function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(8, 4, 12, 0.72)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.danger;
  ctx.font = 'bold 58px monospace';
  ctx.shadowColor = PALETTE.danger;
  ctx.shadowBlur = 24;
  ctx.fillText('GAME OVER', VIEW_WIDTH / 2, 220);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = 'bold 15px monospace';
  ctx.fillText('FINAL SCORE', VIEW_WIDTH / 2, 272);
  ctx.fillStyle = '#ffe45e';
  ctx.font = 'bold 72px monospace';
  ctx.fillText(String(world.score), VIEW_WIDTH / 2, 348);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '20px monospace';
  ctx.fillText(`WAVE ${world.wave}   —   ${world.kills} SHARDS DOWN   —   ${world.grazes} GRAZES`, VIEW_WIDTH / 2, 396);
  if (world.score >= world.best && world.score > 0) {
    ctx.fillStyle = '#7dff8a';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('NEW BEST SCORE', VIEW_WIDTH / 2, 432);
  } else {
    ctx.fillStyle = PALETTE.dimText;
    ctx.font = '18px monospace';
    ctx.fillText(`BEST ${world.best}`, VIEW_WIDTH / 2, 432);
  }
  ctx.fillStyle = '#ffe45e';
  ctx.font = 'bold 22px monospace';
  ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', VIEW_WIDTH / 2, 500);
}
