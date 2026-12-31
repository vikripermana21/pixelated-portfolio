import { setInput } from "../Utils/Store";

// Shown while a Grace or the fireflies are in reach. Does what the E key does, and tells keyboard
// players about that key.
export default class GraceButton {
  constructor() {
    this.isVisible = false;
    this.label = document.createElement("span");
    this.element = document.createElement("button");
    this.element.type = "button";
    this.element.className = "grace-button";

    const key = document.createElement("kbd");
    key.className = "grace-button__key";
    key.textContent = "E";
    this.element.append(key, this.label);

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
    if (this.isVisible) setInput({ touchGrace: true });
  }

  // Without a label it hides, and keeps the last one while fading out
  show(label) {
    if (label && label !== this.label.textContent) this.label.textContent = label;

    const isVisible = label !== null;
    if (isVisible === this.isVisible) return;

    this.isVisible = isVisible;
    this.element.classList.toggle("grace-button--visible", isVisible);
  }
}
