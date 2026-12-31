import { inputStore } from "../Utils/Store";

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
    inputStore.setState({
      forward: false,
      backward: false,
      left: false,
      right: false,
      run: false,
      stick: { x: 0, y: 0 },
    });
  }

  onKeyDown(event) {
    if (this.keyPressed[event.code]) return;

    switch (event.code) {
      case "KeyE":
        inputStore.setState({ touchGrace: true });
        break;
      case "KeyW":
      case "ArrowUp":
        inputStore.setState({ forward: true });
        break;
      case "KeyA":
      case "ArrowLeft":
        inputStore.setState({ left: true });
        break;
      case "KeyS":
      case "ArrowDown":
        inputStore.setState({ backward: true });
        break;
      case "KeyD":
      case "ArrowRight":
        inputStore.setState({ right: true });
        break;
      case "ShiftLeft":
      case "ShiftRight":
        inputStore.setState({ run: true });
        break;
    }
    this.keyPressed[event.code] = true;
  }

  onKeyUp(event) {
    switch (event.code) {
      case "KeyW":
      case "ArrowUp":
        inputStore.setState({ forward: false });
        break;
      case "KeyA":
      case "ArrowLeft":
        inputStore.setState({ left: false });
        break;
      case "KeyS":
      case "ArrowDown":
        inputStore.setState({ backward: false });
        break;
      case "KeyD":
      case "ArrowRight":
        inputStore.setState({ right: false });
        break;
      case "ShiftLeft":
      case "ShiftRight":
        inputStore.setState({ run: false });
        break;
    }
    this.keyPressed[event.code] = false;
  }
}
