import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/Addons.js";

export default class Resources {
  constructor(sources, preloader) {
    this.preloader = preloader;
    this.sources = sources;

    this.items = {};
    this.toLoad = this.sources.length;
    this.loaded = 0;

    this.setLoaders();
    // A promise, so it doesn't matter whether anyone listens before it happens
    this.ready = new Promise((resolve) => {
      this.resolveReady = resolve;
    });
    this.startLoading();
  }

  setLoaders() {
    this.loadingManager = new THREE.LoadingManager(
      undefined,
      (itemUrl, itemsLoaded, itemsTotal) => {
        this.preloader.setFiles(itemsLoaded, itemsTotal);
      },
      (itemUrl) => {
        console.error(`Could not load ${itemUrl}`);
        this.preloader.fail();
      },
    );
    this.loaders = {};
    this.loaders.gltfLoader = new GLTFLoader(this.loadingManager);
    this.dracoLoader = new DRACOLoader(this.loadingManager);
    this.dracoLoader.setDecoderPath("draco/");
    this.loaders.gltfLoader.setDRACOLoader(this.dracoLoader);
    this.loaders.textureLoader = new THREE.TextureLoader(this.loadingManager);
    this.loaders.cubeTextureLoader = new THREE.CubeTextureLoader(
      this.loadingManager,
    );
    this.loaders.audioLoader = new THREE.AudioLoader(this.loadingManager);
  }

  startLoading() {
    // Load each source
    for (const source of this.sources) {
      if (source.type === "gltfModel") {
        this.loaders.gltfLoader.load(source.path, (file) => {
          this.sourceLoaded(source, file);
        });
      } else if (source.type === "texture") {
        this.loaders.textureLoader.load(source.path, (file) => {
          this.sourceLoaded(source, file);
        });
      } else if (source.type === "cubeTexture") {
        this.loaders.cubeTextureLoader.load(source.path, (file) => {
          this.sourceLoaded(source, file);
        });
      } else if (source.type === "audio") {
        this.loaders.audioLoader.load(source.path, (file) => {
          this.sourceLoaded(source, file);
        });
      }
    }
  }

  sourceLoaded(source, file) {
    this.items[source.name] = file;

    this.loaded++;

    if (this.loaded === this.toLoad) {
      this.preloader.finish("files");
      this.resolveReady();
    }
  }
}
