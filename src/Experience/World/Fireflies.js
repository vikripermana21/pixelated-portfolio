import * as THREE from "three";
import Experience from "../Experience";
import vertexShader from "../Shaders/Fireflies/fireflies.vert";
import fragmentShader from "../Shaders/Fireflies/fireflies.frag";
import { BLOOM_LAYER, createGlowMaterial } from "./Grace/createMaterial";

const COUNT = 60;
const SIZE = 1.5; // halo included
// The first few carry a real light. Each one redraws the ruins six times per
// frame for its shadows, so the others only glow.
const LEADS = 3;
const LIGHT_REACH = 34;

export default class Fireflies {
  constructor({ position }) {
    this.params = { color: "#d4f25a", light: 32 };
    this.experience = new Experience();
    this.scene = this.experience.scene;
    this.camera = this.experience.camera;
    this.time = this.experience.time;
    this.debug = this.experience.debug;

    this.instance = new THREE.Group();
    this.instance.position.set(...position);
    this.color = new THREE.Color(this.params.color);
    this.setLeads();
    this.setSwarm();
    this.scene.add(this.instance);
    this.setTweaks();
  }

  setLeads() {
    this.leads = Array.from({ length: LEADS }, () => {
      const light = new THREE.PointLight(this.color, 0, LIGHT_REACH, 1);
      light.castShadow = true;
      light.shadow.mapSize.set(512, 512);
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
    geometry.instanceCount = COUNT;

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
    this.tweaks.addBinding(this.params, "light", { min: 0, max: 60 });
  }

  update() {
    const time = this.time.elapsed * 0.001;
    this.material.uniforms.uTime.value = time;

    const { focus, groundRadius } = this.camera;
    const { x, z } = this.instance.position;
    const isInView =
      Math.hypot(focus.x - x, focus.z - z) < groundRadius + LIGHT_REACH;

    this.leads.forEach((light, i) => {
      // Between the platform and the pillars, low enough for long shadows
      const angle = (i / LEADS) * Math.PI * 2 + Math.sin(time * 0.13 + i * 2.1) * 0.6;
      const reach = 13 + Math.sin(time * 0.31 + i * 1.7) * 1.5;
      light.position.set(
        Math.cos(angle) * reach,
        6 + Math.sin(time * 0.43 + i * 2.9) * 1.5,
        Math.sin(angle) * reach,
      );
      // They never go dark: that would switch whole shadows on and off
      const glow = 0.8 + 0.2 * Math.sin(time * 0.9 + i * 1.9);
      light.intensity = this.params.light * glow;
      light.shadow.autoUpdate = isInView;
      this.leadStates[i].set(...light.position, glow);
    });
  }
}
