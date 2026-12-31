import * as THREE from "three";
import { pickOther } from "./pickOther";

export default class FootstepBank {
  // pitchVariation: 0.1 plays each sound up to 10% slower or faster
  constructor(listener, buffers, { voices = 3, pitchVariation = 0 } = {}) {
    this.pitchVariation = pitchVariation;
    // Several voices per sound, so a new step doesn't cut off the previous one
    this.sounds = buffers.map((buffer) => ({
      next: 0,
      voices: Array.from({ length: voices }, () => {
        const audio = new THREE.Audio(listener);
        audio.setBuffer(buffer);
        return audio;
      }),
    }));
    this.last = -1;
  }

  play(parent, volume = 1) {
    this.last = pickOther(this.sounds.length, this.last);
    const sound = this.sounds[this.last];
    const audio = sound.voices[sound.next];
    sound.next = (sound.next + 1) % sound.voices.length;

    if (audio.isPlaying) audio.stop();

    audio.setVolume(volume);
    audio.setPlaybackRate(1 + (Math.random() * 2 - 1) * this.pitchVariation);
    parent.add(audio);
    audio.play();
  }
}
