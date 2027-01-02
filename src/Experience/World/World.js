import Experience from "../Experience";
import Environment from "./Environment";
import Floor from "./Floor";
import Grass from "./Grass";
import Pillars from "./Pillars";
import Grass2 from "./Grass2";
import Grass3 from "./Grass3";
import GrassTrail from "./GrassTrail";
import Grace from "./Grace";
import Fireflies from "./Fireflies";
import Wilderness from "./Wilderness";
import Traces from "./Traces";
import Physics from "./Physics";
import Character from "./Character";
import { about, projects } from "../../content";
import { inputStore } from "../Utils/Store";

export default class World {
  constructor() {
    this.experience = new Experience();
    this.scene = this.experience.scene;
    this.resources = this.experience.resources;
    this.camera = this.experience.camera;
    this.preloader = this.experience.preloader;
    this.physics = new Physics();
    this.isBuilt = false;
    this.isLoading = true; // until the first frames are drawn

    this.start().catch((error) => {
      console.error(error);
      this.preloader.fail();
    });
  }

  async start() {
    await Promise.all([this.physics.ready, this.resources.ready]);

    this.grassTrail = new GrassTrail(); // used by the floor and the grass
    this.floor = new Floor();
    this.character = new Character();
    this.grass = new Grass();
    this.grass2 = new Grass2();
    this.grass3 = new Grass3();
    this.pillars = new Pillars();
    this.environment = new Environment();
    const { panel } = this.experience;
    this.grace = new Grace({
      position: [0, 0, 0],
      title: about.title,
      onOpen: () => panel.open(about.title, [about]),
    });
    const ruins = [-70, 0, -70];
    this.wilderness = new Wilderness();
    this.traces = new Traces();
    this.fireflies = new Fireflies({
      position: ruins,
      onOpen: () => panel.open("Projects", projects),
    });
    this.groundSize = this.camera.groundSize;
    this.isBuilt = true;
  }

  // While loading, everything is drawn into the firefly shadows, also what is far
  // away. Otherwise the game freezes when a shadow shader is needed the first
  // time. One frame is not enough: three only knows the lights from the second.
  finishLoading() {
    this.isLoading = false;
    this.character.finishLoading();
  }

  resize() {
    if (!this.isBuilt) return;
    this.environment.setShadowView();
    this.wilderness.resize();

    // Wait until the window stops changing: planting the grass takes a moment
    clearTimeout(this.groundTimer);
    this.groundTimer = setTimeout(() => this.growGround(), 150);
  }

  // The ground is only as big as the view was. Smaller views still fit.
  growGround() {
    if (this.camera.groundSize <= this.groundSize) return;

    this.groundSize = this.camera.groundSize;
    this.grassTrail.resize();
    this.floor.resize();
    this.grass.resize();
    this.grass2.resize();
    this.grass3.resize();
  }

  update() {
    this.physics.update();
    // Moves the camera, so it goes before everything that follows it
    if (this.character) this.character.update();
    if (this.grassTrail && this.character) this.grassTrail.update();
    if (this.environment) this.environment.update();
    if (this.floor) this.floor.update();
    if (this.grass) this.grass.update();
    if (this.grass2) this.grass2.update();
    if (this.grass3) this.grass3.update();
    if (this.wilderness) this.wilderness.update();
    if (this.traces) this.traces.update();
    if (this.grace) this.grace.update();
    if (this.fireflies) {
      this.fireflies.update();
      this.updateButton();
    }
  }

  updateButton() {
    let label = null;
    if (this.grace.trigger.isAvailable) label = "Touch Grace";
    if (this.fireflies.trigger.isAvailable) label = "View projects";
    if (inputStore.getState().isPanelOpen) label = null;
    this.experience.graceButton.show(label);
  }
}
