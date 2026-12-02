// NOVA SALVAGE — config.js
// One job: every tunable number, colour and wave rule in one place, so the
// rest of the game never hard-codes a value. Nothing here touches the DOM.

export const VIEW_WIDTH = 960;
export const VIEW_HEIGHT = 640;
export const PLAY_TOP = 72;
export const PLAY_BOTTOM = 616;
export const PLAYER_Y = 560;

export const PLAYER_SPEED = 420;
export const PLAYER_RADIUS = 16;
export const BOLT_SPEED = 620;
export const BOLT_COOLDOWN = 0.16;
export const START_HULLS = 3;
export const COMBO_WINDOW = 2.5;
export const MAX_COMBO = 5;
export const GRAZE_RADIUS = 30;
export const GRAZE_POINTS = 25;

export const PALETTE = {
  skyTop: '#0b1030',
  skyBottom: '#131a3d',
  grid: '#1d2a5e',
  player: '#37f2d4',
  playerGlow: '#9ffbe9',
  bolt: '#ffe45e',
  shard: '#ff5d7a',
  shardDark: '#c22e4d',
  weaver: '#ff9a3d',
  splitter: '#c77dff',
  nova: '#ffd94d',
  cell: '#7dff8a',
  text: '#f4f7ff',
  dimText: '#9fb0e8',
  danger: '#ff4d6d',
  banner: '#37f2d4',
};

export const POINTS = {
  shard: 100,
  weaver: 150,
  splitter: 200,
  shardling: 50,
  nova: 500,
  cell: 50,
  waveClear: 250,
};

// Wave N: how many of each enemy, how fast they fall, how quickly they spawn.
export function wavePlan(wave) {
  const n = Math.max(1, wave);
  return {
    shard: 6 + n * 2,
    weaver: n >= 2 ? 2 + n : 0,
    splitter: n >= 3 ? 1 + Math.floor(n / 2) : 0,
    nova: n >= 2 ? 1 : 0,
    fallSpeed: 62 + n * 11,
    spawnGap: Math.max(0.42, 1.05 - n * 0.07),
  };
}

export const TITLE = 'NOVA SALVAGE';
export const TAGLINE = 'Graze the shards for bonus points. One hit costs a hull.';
