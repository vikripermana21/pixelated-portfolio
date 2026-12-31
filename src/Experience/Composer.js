import {
  EffectComposer,
  OutputPass,
  RenderPass,
  ShaderPass,
  UnrealBloomPass,
} from "three/examples/jsm/Addons.js";
import Experience from "./Experience";
import PixelationPass from "./Postprocessing/Pixelation";
import vertexShader from "./Shaders/Mix/mix.vert";
import fragmentShader from "./Shaders/Mix/mix.frag";
import * as THREE from "three";
import gsap from "gsap";

export default class Composer {
  constructor() {
    this.params = {
      bloomStrength: 0.4,
      bloomRadius: 0.4,
      bloomThreshold: 0.1,
      vignette: 0.6,
      pixelSize: 3,
    };
    this.experience = new Experience();
    this.renderer = this.experience.renderer;
    this.debug = this.experience.debug;
    this.scene = this.experience.scene;
    this.camera = this.experience.camera;
    this.sizes = this.experience.sizes;

    this.bloomLayer = this.experience.bloomLayer;

    this.darkMaterial = new THREE.MeshBasicMaterial({ color: 0x000000 });
    this.materials = {};

    this.setBloom();
    this.setInstance();
    this.setTweaks();
  }

  nonBloomed(obj) {
    if (obj.isMesh && this.bloomLayer.test(obj.layers) === false) {
      this.materials[obj.uuid] = obj.material;
      obj.material = this.darkMaterial;
    }
  }

  restoreMaterial(obj) {
    if (this.materials[obj.uuid]) {
      obj.material = this.materials[obj.uuid];
      delete this.materials[obj.uuid];
    }
  }

  setBloom() {
    // Render Pass
    this.renderPass = new RenderPass(this.scene, this.camera.instance);

    this.bloomComposer = new EffectComposer(this.renderer.instance);
    // Bloom is blurry anyway, so half resolution is enough
    this.bloomComposer.setPixelRatio(this.renderer.instance.getPixelRatio() / 2);
    this.bloomComposer.addPass(this.renderPass);

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(this.sizes.resolution),
    );
    this.bloomPass.threshold = this.params.bloomThreshold;
    this.bloomPass.strength = this.params.bloomStrength;
    this.bloomPass.radius = this.params.bloomRadius;
    this.bloomComposer.addPass(this.bloomPass);

    this.bloomComposer.renderToScreen = false;

    this.mixPass = new ShaderPass(
      new THREE.ShaderMaterial({
        uniforms: {
          baseTexture: { value: null },
          bloomTexture: { value: this.bloomComposer.renderTarget2.texture },
          uResolution: {
            value: this.renderer.instance.getDrawingBufferSize(
              new THREE.Vector2(),
            ),
          },
          uPixelSize: { value: this.params.pixelSize },
          uVignette: { value: this.params.vignette },
          uDim: { value: 0 },
          uRippleCenter: { value: new THREE.Vector2(0.5, 0.5) },
          uRippleProgress: { value: 0 },
          uRippleStrength: { value: 0.045 },
        },
        vertexShader,
        fragmentShader,
      }),
      "baseTexture",
    );
  }

  setInstance() {
    this.instance = new EffectComposer(this.renderer.instance);

    // Pixelated Pass (renders the scene itself, so no RenderPass is needed before it)
    this.pixelatedPass = new PixelationPass(
      this.params.pixelSize,
      this.scene,
      this.camera.instance,
    );
    this.pixelatedPass.normalEdgeStrength = 1;
    this.pixelatedPass.depthEdgeStrength = 1;
    this.instance.addPass(this.pixelatedPass);

    this.instance.addPass(this.mixPass);

    // Output Pass
    this.outputPass = new OutputPass();
    this.instance.addPass(this.outputPass);
  }

  resize() {
    const { width, height } = this.sizes;
    const pixelRatio = this.renderer.instance.getPixelRatio();

    this.instance.setPixelRatio(pixelRatio);
    this.instance.setSize(width, height);
    this.bloomComposer.setPixelRatio(pixelRatio / 2);
    this.bloomComposer.setSize(width, height);
    this.renderer.instance.getDrawingBufferSize(
      this.mixPass.uniforms.uResolution.value,
    );
  }

  // One shockwave from a world position, while the scene darkens for a moment
  playRipple(position) {
    const { uRippleProgress, uDim } = this.mixPass.uniforms;
    this.rippleOrigin = position;

    this.rippleTimeline?.kill();
    this.rippleTimeline = gsap
      .timeline()
      .to(uDim, { value: 0.3, duration: 1 }, 0.8)
      .to(uDim, { value: 0, duration: 2 }, 3.6);

    const { matches } = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (matches) return;
    this.rippleTimeline.fromTo(
      uRippleProgress,
      { value: 0 },
      { value: 1, duration: 1.2, ease: "power1.out" },
      0,
    );
  }

  updateRipple() {
    if (!this.rippleOrigin) return;
    const screen = this.rippleOrigin.clone().project(this.camera.instance);
    this.mixPass.uniforms.uRippleCenter.value.set(
      screen.x * 0.5 + 0.5,
      screen.y * 0.5 + 0.5,
    );
  }

  setTweaks() {
    if (this.debug.active) {
      this.tweaks = this.debug.ui.addFolder({ title: "Bloom" });
      this.tweaks.addBinding(this.params, "bloomStrength", {
        min: 0,
        max: 10,
        step: 0.1,
      });
      this.tweaks.addBinding(this.params, "bloomThreshold", {
        min: 0,
        max: 100,
        step: 0.1,
      });
      this.tweaks.addBinding(this.params, "bloomRadius", {
        min: 0,
        max: 100,
        step: 0.1,
      });
      this.tweaks.addBinding(this.params, "vignette", { min: 0, max: 1 });
    }
  }

  update() {
    this.bloomPass.strength = this.params.bloomStrength;
    this.bloomPass.threshold = this.params.bloomThreshold;
    this.bloomPass.radius = this.params.bloomRadius;
    this.mixPass.uniforms.uVignette.value = this.params.vignette;
    this.updateRipple();
    this.scene.traverse((child) => {
      this.nonBloomed(child);
    });
    // Grass (layer 1) never blooms, so skip it here
    this.camera.instance.layers.disable(1);
    this.bloomComposer.render();
    this.camera.instance.layers.enable(1);
    this.scene.traverse((child) => {
      this.restoreMaterial(child);
    });
    // Refresh the shadow map once per frame instead of once per scene render
    this.renderer.instance.shadowMap.needsUpdate = true;
    this.instance.render();
  }
}
