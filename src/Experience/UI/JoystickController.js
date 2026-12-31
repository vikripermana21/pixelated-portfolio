import Experience from "../Experience";
import nipplejs from "nipplejs";
import { inputStore } from "../Utils/Store";
import { stickToVector } from "../Utils/movement";

export default class JoystickController {
  constructor() {
    this.experience = new Experience();

    this.instance;
    this.options = {
      size: 100,
      maxNumberOfNipples: 1,
      mode: "dynamic",
      restJoystick: true,
      shape: "circle",
      dynamicPage: true,
    };

    this.setInstance();
  }
  setInstance() {
    this.instance = nipplejs.create(this.options);

    this.instance.on("move", (evt, data) => {
      const radius = this.options.size / 2;
      inputStore.setState({
        stick: stickToVector(data.angle.radian, data.distance, radius),
      });
    });

    this.instance.on("end", () => {
      inputStore.setState({ stick: { x: 0, y: 0 } });
    });
  }
}
