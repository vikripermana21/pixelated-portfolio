import Experience from "../Experience";
import * as THREE from "three";
import { FlexibleToonMaterial } from "../Materials/FlexibleToonMaterial";
import { label } from "three/tsl";

export default class Grass2 {
  constructor() {
    this.params = {
      color: "#a9a37c",
    };
    this.density = 200 / 200 ** 2; // blades per square unit
    this.experience = new Experience();
    this.scene = this.experience.scene;
    this.time = this.experience.time;
    this.camera = this.experience.camera;
    this.debug = this.experience.debug;
    this.resources = this.experience.resources;

    this.alphaGrass2 = this.resources.items.alphaGrass2;
    this.alphaGrass2.minFilter = THREE.NearestFilter;
    this.alphaGrass2.magFilter = THREE.NearestFilter;
    this.alphaGrass2.generateMipmaps = false;
    this.alphaGrass2.wrapS = THREE.ClampToEdgeWrapping;
    this.alphaGrass2.wrapT = THREE.ClampToEdgeWrapping;

    this.setParams();
    this.setInstance();
  }

  setParams() {
    if (this.debug.active) {
      this.debug.ui
        .addBinding(this.params, "color", {
          label: "Grass 2 Color",
        })
        .on("change", (ev) => {
          this.instance.material.color = new THREE.Color(ev.value);
        });
    }
  }

  setInstance() {
    this.geo = new THREE.PlaneGeometry(3.0, 3.0);
    this.mat = new FlexibleToonMaterial({
      color: new THREE.Color(this.params.color),
      alphaMap: this.alphaGrass2,
      alphaTest: 0.1,
      isGrass: true,
    });

    // this.mat = new THREE.ShaderMaterial({
    //   lights: true,
    //   uniforms: {
    //     ...THREE.UniformsLib.lights,
    //     uColor: { value: new THREE.Color(this.params.color) },
    //     uAlphaGrass: { value: this.alphaGrass2 },
    //   },
    //   vertexShader,
    //   fragmentShader,
    //   transparent: true,
    //   depthTest: true,
    //   depthWrite: true,
    // });

    this.plant();
  }

  // Blades spread over the visible ground
  plant() {
    this.patchSize = this.camera.groundSize;
    this.count = Math.round(this.density * this.patchSize ** 2);
    this.instance = new THREE.InstancedMesh(this.geo, this.mat, this.count);
    this.instance.layers.set(1);
    this.instance.receiveShadow = true;
    this.instance.frustumCulled = false; // blades are moved in the shader
    this.mat.setPatch(this.patchSize);
    this.mat.setTrail(this.experience.world.grassTrail.texture);

    this.dummy = new THREE.Object3D();
    this.matrix = new THREE.Matrix4();

    for (let i = 0; i < this.count; i++) {
      this.dummy.position.x = (0.5 - Math.random()) * this.patchSize;
      this.dummy.position.y = 1.5 / 2;
      this.dummy.position.z = (0.5 - Math.random()) * this.patchSize;

      this.dummy.lookAt(new THREE.Vector3(300, 0, 300));
      this.dummy.updateMatrix();
      this.instance.setMatrixAt(i, this.dummy.matrix);
    }
    this.scene.add(this.instance);
  }

  resize() {
    this.scene.remove(this.instance);
    this.instance.dispose();
    this.plant();
  }

  update() {
    this.mat.time = this.time.elapsed * 0.001;
    this.mat.setCenter(this.camera.focus);
  }
}
