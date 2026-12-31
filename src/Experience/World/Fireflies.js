import * as THREE from "three";
import gsap from "gsap";
import Experience from "../Experience";
import GraceTrigger, { KNEEL_DELAY } from "../Utils/GraceTrigger";
import { flight } from "../Utils/flight";
import { scatterOnGrass } from "../Utils/scatterOnGrass";
import { inputStore } from "../Utils/Store";
import vertexShader from "../Shaders/Fireflies/fireflies.vert";
import fragmentShader from "../Shaders/Fireflies/fireflies.frag";
import { BLOOM_LAYER, createGlowMaterial } from "./Grace/createMaterial";
import { LEAD_HOMES } from "./ruinsLayout";

const COUNT = 36;
const SIZE = 0.75; // halo included
const LEADS = LEAD_HOMES.length; // the first few carry a real light
const SHADOWS = 4; // more would run out of texture units on the character
const LIGHT_REACH = 14;
// The grass around the ruins where the others live. The dirt ends about 19
// units out.
const GRASS = { inner: 23, outer: 48, gap: 6, margin: 4 };
const ROAM = 7; // how far the small ones fly from their home
const REACH = 17; // the platform keeps the player almost 12 units away

export default class Fireflies {
  constructor({ position, onOpen }) {
    this.params = { color: "#e6e04a", light: 60 };
    this.onOpen = onOpen;
    this.experience = new Experience();
    this.scene = this.experience.scene;
    this.camera = this.experience.camera;
    this.time = this.experience.time;
    this.debug = this.experience.debug;
    this.world = this.experience.world;

    this.trigger = new GraceTrigger(REACH);

    this.instance = new THREE.Group();
    this.instance.position.set(...position);
    this.color = new THREE.Color(this.params.color);
    this.setLeads();
    this.setSwarm();
    this.scene.add(this.instance);
    this.setTweaks();
  }

  setLeads() {
    this.leads = LEAD_HOMES.map((_, i) => {
      const light = new THREE.PointLight(this.color, 0, LIGHT_REACH, 1);
      light.castShadow = i < SHADOWS;
      light.shadow.mapSize.set(512, 512);
      light.shadow.normalBias = 0.12; // stones would shade themselves
      light.shadow.needsUpdate = true; // drawn once, even when out of view
      this.instance.add(light);
      return light;
    });
    // Position and glow of each lead, for the sprites
    this.leadStates = this.leads.map(() => new THREE.Vector4());
  }

  setSwarm() {
    const plane = new THREE.PlaneGeometry(SIZE, SIZE);
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.index = plane.index;
    geometry.setAttribute("position", plane.attributes.position);
    geometry.setAttribute("uv", plane.attributes.uv);
    geometry.setAttribute(
      "aSeed",
      new THREE.InstancedBufferAttribute(
        Float32Array.from({ length: COUNT * 4 }, Math.random),
        4,
      ),
    );
    const { x, z } = this.instance.position;
    const homes = scatterOnGrass(COUNT, { x, z, ...GRASS });
    geometry.setAttribute(
      "aHome",
      new THREE.InstancedBufferAttribute(
        Float32Array.from(homes.flatMap((home) => [home.x - x, home.z - z])),
        2,
      ),
    );
    geometry.instanceCount = homes.length;

    // Offset from home and glow of each firefly, new every frame
    this.flights = new THREE.InstancedBufferAttribute(
      new Float32Array(homes.length * 4),
      4,
    );
    this.flights.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute("aFlight", this.flights);
    this.seeds = homes.map(() => Math.random());

    this.material = createGlowMaterial(vertexShader, fragmentShader, {
      uTime: { value: 0 },
      uColor: { value: this.color },
      uLeads: { value: this.leadStates },
    });
    this.material.defines = { LEADS };
    this.swarm = new THREE.Mesh(geometry, this.material);
    this.swarm.frustumCulled = false; // moved in the shader
    this.swarm.layers.set(BLOOM_LAYER);
    this.instance.add(this.swarm);
  }

  setTweaks() {
    if (!this.debug.active) return;

    this.tweaks = this.debug.ui.addFolder({
      title: "Fireflies",
      expanded: false,
    });
    this.tweaks.addBinding(this.params, "color").on("change", (ev) => {
      this.color.set(ev.value);
      for (const light of this.leads) light.color.set(ev.value);
    });
    this.tweaks.addBinding(this.params, "light", { min: 0, max: 150 });
  }

  updateTrigger() {
    const player = this.world.character.instance.position;
    const { x, z } = this.instance.position;
    const distance = Math.hypot(player.x - x, player.z - z);

    if (this.trigger.update(inputStore.getState().touchGrace, distance)) {
      this.opening?.kill();
      this.opening = gsap.delayedCall(KNEEL_DELAY, () => {
        if (this.trigger.isNear) this.onOpen();
      });
    }
  }

  update() {
    this.updateTrigger();
    const time = this.time.elapsed * 0.001;
    this.material.uniforms.uTime.value = time;

    const { focus, groundRadius } = this.camera;
    const { x, z } = this.instance.position;
    const isInView =
      Math.hypot(focus.x - x, focus.z - z) < groundRadius + 50;

    this.leads.forEach((light, i) => {
      const [homeX, homeZ, height, roam] = LEAD_HOMES[i];
      const { offset, glow } = flight(time, this.seeds[i]);
      const [x, y, z] = offset;
      light.position.set(homeX + x * roam, height + y, homeZ + z * roam);
      light.intensity = this.params.light * glow;
      light.shadow.autoUpdate = isInView;
      this.leadStates[i].set(...light.position, glow);
    });

    for (let i = LEADS; i < this.seeds.length; i++) {
      const { offset, glow } = flight(time, this.seeds[i]);
      this.flights.setXYZW(
        i,
        offset[0] * ROAM,
        offset[1] * 1.8,
        offset[2] * ROAM,
        glow,
      );
    }
    this.flights.needsUpdate = true;
  }
}
