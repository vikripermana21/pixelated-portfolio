import { createStore } from "zustand/vanilla";

// What the player holds down
const released = {
  forward: false,
  backward: false,
  left: false,
  right: false,
  run: false,
  stick: { x: 0, y: 0 }, // joystick, screen direction with length 0 to 1
};

export const inputStore = createStore(() => ({
  ...released,
  touchGrace: false,
  isPanelOpen: false,
  isClicking: false,
  mouse: {},
}));

// For everything the player presses: ignored while a panel covers the game
export const setInput = (input) => {
  if (!inputStore.getState().isPanelOpen) inputStore.setState(input);
};
export const releaseInput = () => inputStore.setState(released);
export const openPanel = () => inputStore.setState({ ...released, isPanelOpen: true });
export const closePanel = () => inputStore.setState({ isPanelOpen: false });
