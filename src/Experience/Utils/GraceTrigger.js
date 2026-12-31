// Decides when a Grace reacts: once per press, and only if the press started
// within reach. Returns "discover" the first time, "rest" after that.
export default class GraceTrigger {
  constructor(reach) {
    this.reach = reach;
    this.wasPressed = false;
    this.discovered = false;
  }

  update(pressed, distance) {
    const justPressed = pressed && !this.wasPressed;
    this.wasPressed = pressed;

    if (!justPressed || distance > this.reach) return null;
    if (this.discovered) return "rest";

    this.discovered = true;
    return "discover";
  }
}
