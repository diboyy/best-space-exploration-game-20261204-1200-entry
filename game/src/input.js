// Starforge Drift — keyboard and mouse input.
// One clear job: turn raw browser events into the game's input state and
// the one-frame action flags (scanPressed, pausePressed, click) the loop reads.
export function createInput() {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    brake: false,
    scan: false,
    scanPressed: false,
    pausePressed: false,
    startPressed: false,
    clickX: null,
    clickY: null,
    clicked: false,
    mouseX: 0,
    mouseY: 0,
  };
}

const KEY_ACTIONS = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  Space: 'brake',
  KeyE: 'scan',
};

export function attachInput(input, canvas) {
  window.addEventListener('keydown', (event) => {
    const action = KEY_ACTIONS[event.code];
    if (action) {
      input[action] = true;
      if (action === 'scan' && !event.repeat) input.scanPressed = true;
      event.preventDefault();
    }
    if ((event.code === 'KeyP' || event.code === 'Escape') && !event.repeat) input.pausePressed = true;
    if (event.code === 'Enter' && !event.repeat) input.startPressed = true;
  });
  window.addEventListener('keyup', (event) => {
    const action = KEY_ACTIONS[event.code];
    if (action) input[action] = false;
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (event.clientX - rect.left) * (canvas.width / rect.width);
    input.mouseY = (event.clientY - rect.top) * (canvas.height / rect.height);
  });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.clickX = (event.clientX - rect.left) * (canvas.width / rect.width);
    input.clickY = (event.clientY - rect.top) * (canvas.height / rect.height);
    input.clicked = true;
  });
}

export function consumeFrameFlags(input) {
  input.scanPressed = false;
  input.pausePressed = false;
  input.startPressed = false;
  input.clicked = false;
  input.clickX = null;
  input.clickY = null;
}
