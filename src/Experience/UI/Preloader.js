import gsap from "gsap";
import LoadProgress from "../Utils/LoadProgress";

// Loading screen: shows the progress, and lets the visitor in once the files and
// physics are loaded and the world is on screen behind it
export default class Preloader {
  constructor() {
    this.progress = new LoadProgress(["files", "physics", "world"]);
    this.wrapper = document.querySelector(".loading-wrapper");
    this.text = document.querySelector(".loading-wrapper>p");
    this.bar = document.querySelector(".loading-bar");
  }

  setFiles(loaded, total) {
    this.progress.setFiles(loaded, total);
    this.updateBar();
  }

  finish(step) {
    if (!this.progress.pending.has(step)) return;

    this.progress.finish(step);
    this.updateBar();
    if (this.progress.isDone) this.waitForClick();
  }

  fail() {
    if (this.progress.hasFailed) return;

    this.progress.fail();
    this.text.textContent = "Something didn't load. Click to try again";
    this.text.setAttribute("role", "alert");
    gsap.to(this.text, { opacity: 1, duration: 0.5 });
    window.addEventListener("click", () => window.location.reload(), {
      once: true,
    });
  }

  updateBar() {
    this.bar.style.transform = `scaleX(${this.progress.ratio})`;
  }

  waitForClick() {
    this.pulse = gsap.to(this.text, {
      opacity: 1,
      duration: 1,
      yoyo: true,
      repeat: Infinity,
      ease: "sine.inOut",
    });
    window.addEventListener("click", () => this.leave(), { once: true });
  }

  leave() {
    // The game is playable while the screen fades: let presses through
    this.wrapper.style.pointerEvents = "none";
    gsap.to(this.wrapper, {
      opacity: 0,
      duration: 3,
      ease: "sine",
      onComplete: () => {
        this.pulse.kill();
        this.wrapper.remove();
      },
    });
  }
}
