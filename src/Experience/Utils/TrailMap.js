const CELL = 0.75; // target size of one cell in world units
const RADIUS = 2.3; // how far around the walker grass is pressed
const FALL_TIME = 0.12; // seconds to go down
const HOLD_TIME = 4; // seconds it stays down
const RECOVER_TIME = 6; // seconds to rise again
const NEUTRAL = 128;

const smooth = (t) => t * t * (3 - 2 * t);

// Remembers where the grass was walked on. Covers one grass patch and wraps
// around like the grass does, so it works anywhere in the endless world.
// Cells are stored as bytes for the shader: push x, push z, strength.
export default class TrailMap {
  constructor(patchSize) {
    this.patchSize = patchSize;
    this.size = Math.ceil(patchSize / CELL);
    this.cell = patchSize / this.size;
    this.data = new Uint8Array(this.size * this.size * 4);
    this.active = new Map(); // cell index -> pressed cell

    for (let i = 0; i < this.data.length; i += 4) this.write(i / 4, 0, 0, 0);
  }

  indexOf(x, z) {
    const wrap = (value) => {
      const cell = Math.floor(value / this.cell) % this.size;
      return cell < 0 ? cell + this.size : cell;
    };
    return wrap(z) * this.size + wrap(x);
  }

  write(index, pushX, pushZ, strength) {
    const i = index * 4;
    this.data[i] = NEUTRAL + pushX * strength * 127;
    this.data[i + 1] = NEUTRAL + pushZ * strength * 127;
    this.data[i + 2] = strength * 255;
    this.data[i + 3] = 255;
  }

  press(x, z) {
    const reach = Math.ceil(RADIUS / this.cell);

    for (let row = -reach; row <= reach; row++) {
      for (let column = -reach; column <= reach; column++) {
        // Center of the cell in the world
        const cellX = (Math.floor(x / this.cell) + column + 0.5) * this.cell;
        const cellZ = (Math.floor(z / this.cell) + row + 0.5) * this.cell;
        const awayX = cellX - x;
        const awayZ = cellZ - z;
        const distance = Math.hypot(awayX, awayZ);
        if (distance >= RADIUS) continue;

        const force = smooth(Math.min((1 - distance / RADIUS) * 2, 1));
        const index = this.indexOf(cellX, cellZ);
        const previous = this.active.get(index);

        // Keep grass that is already down where it is, and restart its timer
        if (previous && previous.force >= force) {
          previous.age = Math.min(previous.age, FALL_TIME);
          continue;
        }
        this.active.set(index, {
          x: cellX,
          z: cellZ,
          pushX: awayX / (distance || 1),
          pushZ: awayZ / (distance || 1),
          force,
          age: previous ? Math.min(previous.age, FALL_TIME) : 0,
        });
      }
    }
  }

  // Returns whether the data changed
  update(dt, focus) {
    if (this.active.size === 0) return false;

    for (const [index, cell] of this.active) {
      cell.age += dt;
      const recovered = (cell.age - FALL_TIME - HOLD_TIME) / RECOVER_TIME;
      const isOutside =
        Math.abs(cell.x - focus.x) > this.patchSize / 2 ||
        Math.abs(cell.z - focus.z) > this.patchSize / 2;

      if (recovered >= 1 || isOutside) {
        this.active.delete(index);
        this.write(index, 0, 0, 0);
        continue;
      }

      const fall = Math.min(cell.age / FALL_TIME, 1);
      const rise = smooth(Math.max(recovered, 0));
      this.write(index, cell.pushX, cell.pushZ, cell.force * fall * (1 - rise));
    }
    return true;
  }

  strengthAt(x, z) {
    return this.data[this.indexOf(x, z) * 4 + 2] / 255;
  }

  pushAt(x, z) {
    const i = this.indexOf(x, z) * 4;
    return {
      x: (this.data[i] - NEUTRAL) / 127,
      z: (this.data[i + 1] - NEUTRAL) / 127,
    };
  }
}
