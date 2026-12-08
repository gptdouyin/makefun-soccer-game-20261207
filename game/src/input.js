// Keyboard and mouse input. The canvas listens once; the game reads this state
// every frame. Keys are tracked by code so WASD and arrows both work, and the
// page never scrolls while the game has focus.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    keys,
    // Mouse position in canvas pixels, and a queued click (consumed by the game).
    mouseX: 0,
    mouseY: 0,
    clicked: false,
    clickX: 0,
    clickY: 0,
    // Edge-triggered presses: set on keydown, cleared by the game each frame.
    pressed: new Set(),
  };

  const GAME_KEYS = new Set([
    'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space',
    'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyX', 'KeyP', 'KeyR', 'Enter',
    'ShiftLeft', 'ShiftRight',
  ]);

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (GAME_KEYS.has(event.code)) event.preventDefault();
    if (!event.repeat) {
      keys.add(event.code);
      input.pressed.add(event.code);
    }
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousemove', (event) => {
    const p = toCanvas(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = toCanvas(event);
    input.clicked = true;
    input.clickX = p.x;
    input.clickY = p.y;
  });

  return input;
}

// Read the movement direction from WASD or arrows. Returns {x, y, active}.
export function moveVector(input) {
  let x = 0;
  let y = 0;
  if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) x -= 1;
  if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) x += 1;
  if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) y -= 1;
  if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) y += 1;
  const len = Math.hypot(x, y);
  if (len > 0) {
    x /= len;
    y /= len;
  }
  return { x, y, active: len > 0 };
}

export function sprinting(input) {
  return input.keys.has('ShiftLeft') || input.keys.has('ShiftRight');
}

// Take a press out of the set once, so one keydown fires one action.
export function takePress(input, code) {
  if (input.pressed.has(code)) {
    input.pressed.delete(code);
    return true;
  }
  return false;
}

export function endFrame(input) {
  input.pressed.clear();
  input.clicked = false;
}
