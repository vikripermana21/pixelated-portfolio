export const KNEEL_DELAY = 2; // seconds until the hand is down

// Decides when a place reacts: once per press, and only if the press started
// within reach. Returns "discover" the first time, "rest" after that.
export default class GraceTrigger {
  constructor(reach) {
    this.reach = reach;
    this.wasPressed = false;
    this.discovered = false;
    this.isNear = false;
    this.isAvailable = false; // whether a press would do something now
  }

  update(pressed, distance) {
    const justPressed = pressed && !this.wasPressed;
    this.wasPressed = pressed;
    this.isNear = distance <= this.reach;
    this.isAvailable = !pressed && this.isNear;

    if (!justPressed || !this.isNear) return null;
    if (this.discovered) return "rest";

    this.discovered = true;
    return "discover";
  }
}
