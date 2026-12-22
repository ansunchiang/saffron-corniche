// Keyboard and mouse input handling: maps physical keys and key names to driving controls and
// edge-triggered menu/system actions, and converts canvas clicks into 1280x800 logical coordinates.

import { W, H } from './track-projection.js';

const PREVENT = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', ' ']);

export function createInput(canvas, onGesture) {
  const held = new Set();
  const pressed = new Set();
  let click = null;
  let pointer = { x: -1, y: -1 };
  let gestured = false;

  const triggerGesture = () => {
    if (!gestured) { gestured = true; if (onGesture) onGesture(); }
  };

  function normKey(e) {
    if (e.code && e.code.startsWith('Arrow')) return e.code;
    if (e.code === 'Space' || e.key === ' ') return 'Space';
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.key === 'Shift') return 'Shift';
    if (e.code === 'ControlLeft' || e.code === 'ControlRight' || e.key === 'Control') return 'Control';
    if (e.code === 'Enter' || e.key === 'Enter') return 'Enter';
    if (e.code === 'Escape' || e.key === 'Escape') return 'Escape';
    if (e.code === 'Backspace' || e.key === 'Backspace') return 'Backspace';
    if (e.key && e.key.length === 1) return e.key.toLowerCase();
    return e.key || e.code;
  }

  window.addEventListener('keydown', (e) => {
    triggerGesture();
    if (PREVENT.has(e.code) || PREVENT.has(e.key)) e.preventDefault();
    const k = normKey(e);
    if (!held.has(k)) pressed.add(k);
    held.add(k);
  });

  window.addEventListener('keyup', (e) => {
    held.delete(normKey(e));
  });

  window.addEventListener('blur', () => { held.clear(); });

  function canvasPoint(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / Math.max(1, r.width)) * W,
      y: ((e.clientY - r.top) / Math.max(1, r.height)) * H,
    };
  }

  canvas.addEventListener('mousemove', (e) => { pointer = canvasPoint(e); });
  canvas.addEventListener('mousedown', (e) => {
    triggerGesture();
    if (e.button === 0) click = canvasPoint(e);
  });

  return {
    held,
    pointer: () => pointer,
    consumeClick() { const c = click; click = null; return c; },
    wasPressed(...keys) { return keys.some((k) => pressed.has(k)); },
    clearPressed() { pressed.clear(); },
    driving() {
      const left = held.has('ArrowLeft') || held.has('a');
      const right = held.has('ArrowRight') || held.has('d');
      const down = held.has('ArrowDown') || held.has('s');
      return {
        throttle: held.has('ArrowUp') || held.has('w'),
        brake: down,
        steer: (right ? 1 : 0) - (left ? 1 : 0),
        drift: held.has('Space') || held.has('Shift'),
        useItem: pressed.has('e') || pressed.has('x') || pressed.has('Control'),
        backwards: down,
      };
    },
  };
}
