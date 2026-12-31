import * as THREE from "three";
import Stats from "three/examples/jsm/libs/stats.module.js";
import Camera from "./Camera";
import Composer from "./Composer";
import Renderer from "./Renderer";
import sources from "./sources";
import Banner from "./UI/Banner";
import GraceButton from "./UI/GraceButton";
import Panel from "./UI/Panel";
import Preloader from "./UI/Preloader";
import InputController from "./UI/InputController";
import Debug from "./Utils/Debug";
import Resources from "./Utils/Resources";
import Sizes from "./Utils/Sizes";
import Time from "./Utils/Time";
import World from "./World/World";
import nipplejs from "nipplejs";
import { inputStore } from "./Utils/Store";
import JoystickController from "./UI/JoystickController";

const FIRST_FRAMES = 5;

let instance;
export default class Experience {
  constructor(_canvas) {
    // Singleton
    if (instance) {
      return instance;
    }
    instance = this;

    this.framesShown = 0;
    this.outlineObject = [];

    this.canvas = _canvas;
    this.bloomLayer = new THREE.Layers();
    this.bloomLayer.set(2);

    this.debug = new Debug();
    if (this.debug.active) {
      this.stats = new Stats();
      this.stats.showPanel(0); // 0: fps, 1: ms, 2: mb, 3+: custom
      document.body.appendChild(this.stats.dom);
    }
    this.inputController = new InputController();
    this.joystickController = new JoystickController();
    this.sizes = new Sizes();
    this.time = new Time();
    this.scene = new THREE.Scene();
    this.preloader = new Preloader();
    this.resources = new Resources(sources, this.preloader);
    this.camera = new Camera();
    this.renderer = new Renderer();
    this.composer = new Composer();
    this.banner = new Banner();
    this.graceButton = new GraceButton();
    this.panel = new Panel();
    this.world = new World();

    this.sizes.on("resize", () => {
      this.resize();
    });

    this.time.on("tick", () => {
      this.update();
    });
  }

  resize() {
    this.camera.resize();
    this.renderer.resize();
    this.composer.resize();
    this.world.resize();
  }

  update() {
    this.stats?.begin();
    this.camera.update();
    this.world.update();
    this.composer.update();
    // The first frames are slow, so they are part of loading
    if (this.world.isBuilt && ++this.framesShown === FIRST_FRAMES) {
      this.world.finishLoading();
      this.preloader.finish("world");
    }
    this.stats?.end();
  }
}
