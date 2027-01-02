import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const TEXTURE_SIZE = 48;
const PLANE_TILT = 0.95; // radians away from the camera, at most
const TO_CAMERA = new THREE.Vector3(1, 1, 1).normalize(); // it never turns
const FRONT = new THREE.Vector3(0, 0, 1);

export const between = (min, max) => min + Math.random() * (max - min);

// A small black and white picture of a shape, with hard pixel edges
export const createCutout = (draw) => {
  const size = TEXTURE_SIZE;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.fillStyle = context.strokeStyle = "#fff";
  draw(context, size);

  // The canvas smooths its edges, which would leave half transparent rims
  const image = context.getImageData(0, 0, size, size);
  for (let i = 0; i < image.data.length; i += 4) {
    const value = image.data[i + 3] > 127 ? 255 : 0;
    image.data.set([value, value, value, 255], i);
  }
  context.putImageData(image, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  return texture;
};

// A cluster of pointed leaves around the middle
export const createLeafTexture = () =>
  createCutout((context, size) => {
    const leaves = 10;
    for (let i = 0; i < leaves; i++) {
      const length = size * (i % 2 ? 0.34 : 0.48);
      const width = size * 0.13;
      context.setTransform(1, 0, 0, 1, size / 2, size / 2);
      context.rotate(((i + between(-0.25, 0.25)) / leaves) * Math.PI * 2);
      context.beginPath();
      context.moveTo(0, 0);
      context.quadraticCurveTo(length * 0.45, -width, length, 0);
      context.quadraticCurveTo(length * 0.45, width, 0, 0);
      context.fill();
    }
  });

// Planes with leaves on them, spread through round clumps of x, y, z and
// radius. They face the camera, so what uses them must not be turned.
export const createLeafPlanes = ({ clumps, count, size: [min, max], middle }) => {
  const area = clumps.reduce((sum, clump) => sum + clump[3] ** 2, 0);
  const center = new THREE.Vector3(...middle);
  const tilt = new THREE.Quaternion();
  const facing = new THREE.Quaternion();
  const spin = new THREE.Quaternion();
  const planes = [];

  for (const [x, y, z, radius] of clumps) {
    const share = Math.round((count * radius ** 2) / area);
    for (let i = 0; i < share; i++) {
      const out = new THREE.Vector3().randomDirection();
      const position = new THREE.Vector3(x, y, z).addScaledVector(
        out,
        radius * between(0.6, 1),
      );

      const axis = new THREE.Vector3().randomDirection().cross(TO_CAMERA);
      tilt.setFromAxisAngle(axis.normalize(), between(0, PLANE_TILT));
      facing.setFromUnitVectors(FRONT, TO_CAMERA).premultiply(tilt);
      spin.setFromAxisAngle(FRONT, between(0, Math.PI * 2));

      const size = between(min, max);
      const plane = new THREE.PlaneGeometry(size, size)
        .applyQuaternion(facing.multiply(spin))
        .translate(...position);

      // Shaded as a piece of its round clump and of the whole round shape, not
      // by how the plane is turned
      const normal = position.sub(center).normalize().add(out).normalize();
      for (let v = 0; v < 4; v++) plane.attributes.normal.setXYZ(v, ...normal);
      planes.push(plane);
    }
  }
  return mergeGeometries(planes);
};
