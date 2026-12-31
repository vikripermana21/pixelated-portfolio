import { Pane } from "tweakpane";

export default class Debug {
  constructor() {
    this.active = window.location.hash === "#debug";

    if (this.active) {
      this.ui = new Pane({
        title: "Tweaks",
      });

      // The joystick listens on the whole page: keep presses on the panel from it
      for (const type of ["pointerdown", "mousedown", "touchstart"]) {
        this.ui.element.addEventListener(type, (event) => {
          event.stopPropagation();
        });
      }
    }
  }
}
