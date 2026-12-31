// How far loading is, from 0 to 1. Full only when every step is finished.
export default class LoadProgress {
  constructor(steps) {
    this.steps = steps.length;
    this.pending = new Set(steps);
    this.loaded = 0;
    this.total = 0;
    this.ratio = 0;
    this.hasFailed = false;
  }

  get isDone() {
    return this.pending.size === 0 && !this.hasFailed;
  }

  setFiles(loaded, total) {
    this.loaded = loaded;
    this.total = total;
    this.refresh();
  }

  finish(step) {
    this.pending.delete(step);
    this.refresh();
  }

  fail() {
    this.hasFailed = true;
  }

  refresh() {
    const finished = this.steps - this.pending.size;
    const ratio = (this.loaded + finished) / (this.total + this.steps);
    // Models ask for more files once they are read: never go back
    this.ratio = this.isDone ? 1 : Math.max(this.ratio, ratio);
  }
}
