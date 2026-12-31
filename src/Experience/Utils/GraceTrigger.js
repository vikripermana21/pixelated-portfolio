// Decides when a Grace reacts: once per press, and only if the press started
// within reach. Returns "discover" the first time, "rest" after that.
export default class GraceTrigger {
  constructor(reach) {
    this.reach = reach;
    this.wasPressed = false;
    this.discovered = false;
    this.isAvailable = false; // whether a press would do something now
  }

  update(pressed, distance) {
    const justPressed = pressed && !this.wasPressed;
    this.wasPressed = pressed;
    this.isAvailable = !pressed && distance <= this.reach;

    if (!justPressed || distance > this.reach) return null;
    if (this.discovered) return "rest";

    this.discovered = true;
    return "discover";
  }
}
