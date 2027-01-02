import { inputStore, releaseInput, setInput } from "../Utils/Store";

export default class InputController {
  constructor() {
    this.startListening();
    this.inputStore = inputStore;
    this.keyPressed = {};
    this.isClicking = false;

    inputStore.subscribe((state) => {
      this.isClicking = state.isClicking;
    });
  }

  startListening() {
    window.addEventListener("keydown", (event) => {
      this.onKeyDown(event);
    });

    window.addEventListener("keyup", (event) => {
      this.onKeyUp(event);
    });

    // Key releases are lost while the window is not focused
    window.addEventListener("blur", () => {
      this.releaseAll();
    });
  }

  releaseAll() {
    this.keyPressed = {};
    releaseInput();
  }

  onKeyDown(event) {
    if (this.keyPressed[event.code]) return;

    switch (event.code) {
      case "KeyE":
        setInput({ touchGrace: true });
        break;
      case "KeyW":
      case "ArrowUp":
        setInput({ forward: true });
        break;
      case "KeyA":
      case "ArrowLeft":
        setInput({ left: true });
        break;
      case "KeyS":
      case "ArrowDown":
        setInput({ backward: true });
        break;
      case "KeyD":
      case "ArrowRight":
        setInput({ right: true });
        break;
      case "ShiftLeft":
      case "ShiftRight":
        setInput({ run: true });
        break;
    }
    this.keyPressed[event.code] = true;
  }

  onKeyUp(event) {
    switch (event.code) {
      case "KeyW":
      case "ArrowUp":
        setInput({ forward: false });
        break;
      case "KeyA":
      case "ArrowLeft":
        setInput({ left: false });
        break;
      case "KeyS":
      case "ArrowDown":
        setInput({ backward: false });
        break;
      case "KeyD":
      case "ArrowRight":
        setInput({ right: false });
        break;
      case "ShiftLeft":
      case "ShiftRight":
        setInput({ run: false });
        break;
    }
    this.keyPressed[event.code] = false;
  }
}
