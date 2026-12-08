// input.js — keyboard and mouse: WASD/arrows move, Shift sprints, J passes, I plays a
// through ball, K or mouse-hold charges a shot toward the aim reticle, L presses,
// Q switches player, Enter starts/restarts, P pauses, M mutes.

export function createInput(canvas, toStage) {
  const keys = new Set();
  const pressed = new Set();   // edge-triggered, cleared each frame by the loop
  const input = {
    keys, pressed,
    aim: { x: 980, y: 409 },   // mouse aim in stage pixels
    mouseDown: false,
    moveVector() {
      let x = 0, y = 0;
      if (keys.has('a') || keys.has('arrowleft')) x -= 1;
      if (keys.has('d') || keys.has('arrowright')) x += 1;
      if (keys.has('w') || keys.has('arrowup')) y -= 1;
      if (keys.has('s') || keys.has('arrowdown')) y += 1;
      const len = Math.hypot(x, y);
      return len > 0 ? { x: x / len, y: y / len } : { x: 0, y: 0 };
    },
    get sprinting() { return keys.has('shift'); },
    get pressing() { return keys.has('l'); },
    get chargingShot() { return keys.has('k') || this.mouseDown; },
    wasPressed(key) { return pressed.has(key); },
    endFrame() { pressed.clear(); },
  };

  addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) e.preventDefault();
    if (!keys.has(key)) pressed.add(key === ' ' ? 'space' : key);
    keys.add(key === ' ' ? 'space' : key);
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase() === ' ' ? 'space' : e.key.toLowerCase()));
  canvas.addEventListener('mousemove', (e) => { input.aim = toStage(e.clientX, e.clientY); });
  canvas.addEventListener('mousedown', (e) => {
    input.aim = toStage(e.clientX, e.clientY);
    input.mouseDown = true;
    pressed.add('mouse');
  });
  addEventListener('mouseup', () => { input.mouseDown = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  return input;
}
