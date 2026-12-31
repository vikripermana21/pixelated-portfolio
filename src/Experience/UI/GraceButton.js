import { inputStore } from "../Utils/Store";

// Does what the E key does, for touch screens. Shown while a Grace is in reach.
export default class GraceButton {
  constructor() {
    this.isVisible = false;
    this.element = document.createElement("button");
    this.element.type = "button";
    this.element.className = "grace-button";
    this.element.textContent = "Touch Grace";

    // The joystick listens on the page and would start under the finger
    for (const type of ["pointerdown", "touchstart", "mousedown"]) {
      this.element.addEventListener(type, (event) => event.stopPropagation());
    }
    // Not just click: phones skip it while another finger holds the joystick
    this.element.addEventListener("pointerdown", () => this.press());
    this.element.addEventListener("click", () => this.press());

    document.body.appendChild(this.element);
  }

  press() {
    // The character sets it back to false after standing up
    if (this.isVisible) inputStore.setState({ touchGrace: true });
  }

  toggle(isVisible) {
    if (isVisible === this.isVisible) return;

    this.isVisible = isVisible;
    this.element.classList.toggle("grace-button--visible", isVisible);
  }
}
