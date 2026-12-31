import * as THREE from "three";
import gsap from "gsap";
import Experience from "../Experience";
import FootstepBank from "../Utils/FootstepBank";
import GraceTrigger, { KNEEL_DELAY } from "../Utils/GraceTrigger";
import { inputStore } from "../Utils/Store";
import Flame from "./Grace/Flame";
import Petals, { PETALS_LIFE } from "./Grace/Petals";
import Rings from "./Grace/Rings";
import Streaks from "./Grace/Streaks";

const REACH = 14; // as far as the clearing around it
const BANNER_TIME = 5; // seconds until the title has faded

export default class Grace {
  constructor({ position, title, onOpen }) {
    this.title = title;
    this.onOpen = onOpen;
    this.params = {
      color: "#ffb84d",
      restingLight: 95,
      discoveredLight: 140,
      touchedLight: 260,
    };
    this.experience = new Experience();
    this.scene = this.experience.scene;
    this.resources = this.experience.resources;
    this.world = this.experience.world;
    this.composer = this.experience.composer;
    this.banner = this.experience.banner;
    this.time = this.experience.time;
    this.camera = this.experience.camera;
    this.debug = this.experience.debug;

    this.trigger = new GraceTrigger(REACH);
    // Animated by gsap, copied to the shaders every frame
    this.state = {
      light: this.params.restingLight,
      power: 1,
      burst: 0,
      streaks: 0,
      petals: 0,
    };

    this.setAudio();
    this.setInstance(position);
    this.setTweaks();
  }

  setAudio() {
    this.listener = new THREE.AudioListener();
    this.camera.instance.add(this.listener);
    this.audio = new FootstepBank(this.listener, [
      this.resources.items.graceSound,
    ]);
  }

  setInstance(position) {
    this.instance = new THREE.Group();
    this.instance.position.set(...position);

    // One color object shared by every part
    this.color = new THREE.Color(this.params.color);
    this.flame = new Flame(this.color);
    this.rings = new Rings(this.color);
    this.streaks = new Streaks(this.color);
    this.petals = new Petals(this.color);

    // Created up front: adding a light later recompiles every material
    this.pointLight = new THREE.PointLight(this.color, this.state.light, 42, 1);
    this.pointLight.position.y = 7;

    this.instance.add(
      this.flame.instance,
      this.rings.instance,
      this.streaks.instance,
      this.petals.instance,
      this.pointLight,
    );
    this.scene.add(this.instance);
  }

  setTweaks() {
    if (!this.debug.active) return;

    this.tweaks = this.debug.ui.addFolder({
      title: `Grace: ${this.title}`,
      expanded: false,
    });
    this.tweaks.addBinding(this.params, "color").on("change", (ev) => {
      this.color.set(ev.value);
      this.pointLight.color.set(ev.value);
    });
    this.tweaks
      .addBinding(this.params, "restingLight", { min: 0, max: 300 })
      .on("change", (ev) => {
        this.state.light = ev.value;
      });
    this.tweaks.addButton({ title: "Play" }).on("click", () => {
      this.play(true);
    });
  }

  play(withBanner) {
    const { state, params } = this;

    this.audio.play(this.instance);
    this.composer.playRipple(this.instance.position);
    if (withBanner) this.banner.show(this.title);

    this.timeline?.kill();
    this.timeline = gsap
      .timeline()
      .set(state, { burst: 0, streaks: 0, petals: 0 })
      .to(state, { light: params.touchedLight, power: 3, duration: 0.25 }, 0)
      .to(
        state,
        {
          light: params.discoveredLight,
          power: 1.4,
          duration: 4,
          ease: "power2.out",
        },
        0.4,
      )
      .to(state, { burst: 1, duration: 3.5, ease: "power2.out" }, 0)
      .to(state, { streaks: 1, duration: 4, ease: "sine.out" }, 0.1)
      .to(state, { petals: PETALS_LIFE, duration: PETALS_LIFE, ease: "none" }, 0);
  }

  update() {
    const { state } = this;
    const time = this.time.elapsed * 0.001;
    const player = this.world.character.instance.position;
    const distance = Math.hypot(
      player.x - this.instance.position.x,
      player.z - this.instance.position.z,
    );

    const event = this.trigger.update(
      inputStore.getState().touchGrace,
      distance,
    );
    if (event) {
      const isFirst = event === "discover";
      gsap.delayedCall(KNEEL_DELAY, () => this.play(isFirst));
      this.opening?.kill();
      this.opening = gsap.delayedCall(
        KNEEL_DELAY + (isFirst ? BANNER_TIME : 0),
        () => {
          if (this.trigger.isNear) this.onOpen();
        },
      );
    }

    this.pointLight.intensity = state.light;
    this.flame.update(time, state.power, this.camera.instance);
    this.rings.update(time, state.power, state.burst);
    this.streaks.update(state.streaks);
    this.petals.update(state.petals);
  }
}
