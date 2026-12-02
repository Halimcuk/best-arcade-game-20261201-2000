// NOVA SALVAGE — input.js
// One job: turn keyboard and mouse into one clean input state the game loop
// reads each frame. No game logic lives here, only keys and pointer x.

export function createInput(canvas) {
  const keys = new Set();
  const state = {
    left: false,
    right: false,
    up: false,
    down: false,
    fire: false,
    firePressed: false,
    pausePressed: false,
    restartPressed: false,
    mutePressed: false,
    pointerX: null,
    pointerDown: false,
  };

  function refresh() {
    state.left = keys.has('ArrowLeft') || keys.has('KeyA');
    state.right = keys.has('ArrowRight') || keys.has('KeyD');
    state.up = keys.has('ArrowUp') || keys.has('KeyW');
    state.down = keys.has('ArrowDown') || keys.has('KeyS');
    state.fire = keys.has('Space') || state.pointerDown;
  }

  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space') event.preventDefault();
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space') state.firePressed = true;
    if (event.code === 'KeyP') state.pausePressed = true;
    if (event.code === 'KeyR') state.restartPressed = true;
    if (event.code === 'KeyM') state.mutePressed = true;
    refresh();
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
    refresh();
  });
  window.addEventListener('blur', () => {
    keys.clear();
    state.pointerDown = false;
    refresh();
  });

  function pointerToX(event) {
    const rect = canvas.getBoundingClientRect();
    return ((event.clientX - rect.left) / rect.width) * canvas.width;
  }
  canvas.addEventListener('pointermove', (event) => {
    state.pointerX = pointerToX(event);
  });
  canvas.addEventListener('pointerdown', (event) => {
    state.pointerX = pointerToX(event);
    state.pointerDown = true;
    state.firePressed = true;
    refresh();
  });
  window.addEventListener('pointerup', () => {
    state.pointerDown = false;
    refresh();
  });

  return state;
}

// Edge-triggered presses are consumed once per frame by the loop.
export function consumePresses(state) {
  const pressed = {
    fire: state.firePressed,
    pause: state.pausePressed,
    restart: state.restartPressed,
    mute: state.mutePressed,
  };
  state.firePressed = false;
  state.pausePressed = false;
  state.restartPressed = false;
  state.mutePressed = false;
  return pressed;
}
