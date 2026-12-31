import * as THREE from "three";
import Experience from "../Experience";
import TrailMap from "../Utils/TrailMap";
import { isOnRoad } from "../Utils/road";

// Path of pressed grass behind the character
export default class GrassTrail {
  constructor() {
    this.experience = new Experience();
    this.world = this.experience.world;
    this.time = this.experience.time;
    this.camera = this.experience.camera;

    this.setMap();
  }

  setMap() {
    this.map = new TrailMap(this.camera.groundSize);
    this.texture = new THREE.DataTexture(
      this.map.data,
      this.map.size,
      this.map.size,
    );
    this.texture.wrapS = THREE.RepeatWrapping;
    this.texture.wrapT = THREE.RepeatWrapping;
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.magFilter = THREE.LinearFilter;
    this.texture.needsUpdate = true;
  }

  resize() {
    this.texture.dispose();
    this.setMap();
  }

  update() {
    const { x, z } = this.world.character.instance.position;
    if (!isOnRoad(x, z)) this.map.press(x, z);

    const changed = this.map.update(this.time.delta * 0.001, this.camera.focus);
    if (changed) this.texture.needsUpdate = true;
  }
}
