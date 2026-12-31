import gsap from "gsap";

// Title that fades in over a dark band, with a stretched copy behind it
export default class Banner {
  constructor() {
    this.element = document.createElement("div");
    this.element.className = "grace-banner";
    this.element.setAttribute("role", "status");

    this.ghost = document.createElement("span");
    this.ghost.className = "grace-banner__ghost";
    this.ghost.setAttribute("aria-hidden", "true");

    this.title = document.createElement("span");
    this.title.className = "grace-banner__title";

    this.element.append(this.ghost, this.title);
    document.body.appendChild(this.element);
    this.warmUp();
  }

  // Loading the font and setting up gsap takes ~60 ms the first time, so do it
  // during page load instead of in the middle of the effect
  warmUp() {
    this.title.textContent = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    gsap.set(this.element, { autoAlpha: 0 });
    gsap.set([this.title, this.ghost], { scaleX: 1, opacity: 1 });
    this.title.getBoundingClientRect(); // forces the layout now
    this.title.textContent = "";
  }

  show(text) {
    this.title.textContent = text;
    this.ghost.textContent = text;

    this.timeline?.kill();
    this.timeline = gsap
      .timeline({ delay: 0.8 })
      .fromTo(
        this.element,
        { autoAlpha: 0 },
        { autoAlpha: 1, duration: 0.9, ease: "sine.out" },
      )
      .fromTo(
        this.title,
        { scaleX: 0.96 },
        { scaleX: 1, duration: 4, ease: "sine.out" },
        0,
      )
      .fromTo(
        this.ghost,
        { scaleX: 1, opacity: 0.45 },
        { scaleX: 1.14, opacity: 0.2, duration: 4, ease: "sine.out" },
        0,
      )
      .to(this.element, { autoAlpha: 0, duration: 1.1, ease: "sine.in" }, 3.3);
  }
}
