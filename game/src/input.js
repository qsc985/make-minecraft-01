// Keyboard and mouse. Held keys walk, jump and dig; one-shot presses (start, pause, flip, mute) are
// queued as flags and taken once by the loop, so a tap never gets lost between frames.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

export function createInput(canvas, view, onGesture) {
  const held = new Set();
  const mouse = { x: view.width / 2, y: view.height / 2, left: false, right: false };
  let actions = 0;
  let slot = -1;
  let flip = false;

  const gesture = () => {
    if (onGesture) onGesture();
  };

  window.addEventListener('keydown', (event) => {
    gesture();
    if (['Space', 'Enter', 'KeyR'].includes(event.code) && !event.repeat) actions |= ACTION_CONFIRM;
    if (['KeyP', 'Escape'].includes(event.code) && !event.repeat) actions |= ACTION_PAUSE;
    if (event.code === 'KeyM' && !event.repeat) actions |= ACTION_MUTE;
    if (['KeyF', 'ShiftLeft', 'ShiftRight'].includes(event.code) && !event.repeat) flip = true;
    if (/^Digit[1-3]$/.test(event.code)) slot = Number(event.code.slice(5)) - 1;
    held.add(event.code);
    if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => {
    held.clear();
    mouse.left = false;
    mouse.right = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  function aim(event) {
    const box = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - box.left) / box.width) * view.width;
    mouse.y = ((event.clientY - box.top) / box.height) * view.height;
  }

  canvas.addEventListener('pointermove', aim);
  canvas.addEventListener('pointerdown', (event) => {
    gesture();
    aim(event);
    if (event.button === 0) mouse.left = true;
    if (event.button === 2) mouse.right = true;
    actions |= ACTION_CONFIRM;
  });
  window.addEventListener('pointerup', (event) => {
    if (event.button === 0) mouse.left = false;
    if (event.button === 2) mouse.right = false;
  });

  return {
    mouse,
    move() {
      const left = held.has('KeyA') || held.has('ArrowLeft');
      const right = held.has('KeyD') || held.has('ArrowRight');
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    jump() {
      return held.has('KeyW') || held.has('ArrowUp') || held.has('Space');
    },
    takeFlip() {
      const taken = flip;
      flip = false;
      return taken;
    },
    takeSlot() {
      const taken = slot;
      slot = -1;
      return taken;
    },
    takeClicks() {
      const clicks = { dig: mouse.left, place: mouse.right };
      return clicks;
    },
    clearClicks() {
      mouse.left = false;
      mouse.right = false;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
