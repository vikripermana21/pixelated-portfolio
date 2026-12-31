import { createStore } from "zustand/vanilla";

export const inputStore = createStore(() => ({
  forward: false,
  backward: false,
  left: false,
  right: false,
  run: false,
  stick: { x: 0, y: 0 }, // joystick, screen direction with length 0 to 1
  touchGrace: false,
  isClicking: false,
  mouse: {},
}));
