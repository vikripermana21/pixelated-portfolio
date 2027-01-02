import { closePanel, openPanel } from "../Utils/Store";

const create = (tag, className, ...children) => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.append(...children);
  return element;
};

// Content over the dimmed game. A native dialog, so the browser takes care of
// Escape, the focus, and blocking everything behind it.
export default class Panel {
  constructor() {
    this.title = create("h2", "panel__title");
    this.title.id = "panel-title";
    this.closeButton = create("button", "panel__close", "Close");
    this.closeButton.type = "button";
    this.entries = create("div", "panel__entries");

    this.element = create(
      "dialog",
      "panel",
      create(
        "div",
        "panel__content",
        create("header", "panel__header", this.title, this.closeButton),
        this.entries,
      ),
    );
    this.element.setAttribute("aria-labelledby", this.title.id);
    document.body.appendChild(this.element);

    // The joystick listens on the page and would start under the finger
    for (const type of ["pointerdown", "touchstart", "mousedown"]) {
      this.element.addEventListener(type, (event) => event.stopPropagation());
    }
    this.closeButton.addEventListener("click", () => this.element.close());
    // The content fills the dialog, so only clicks outside hit the dialog itself
    this.element.addEventListener("click", (event) => {
      if (event.target === this.element) this.element.close();
    });
    this.element.addEventListener("close", closePanel);
  }

  // One entry reads as a page titled like it, several as a list
  open(title, entries) {
    if (this.element.open) return;

    this.title.textContent = title;
    this.entries.replaceChildren(
      ...entries.map((entry) => this.createEntry(entry, entry.title !== title)),
    );
    openPanel();
    this.element.showModal();
    this.entries.scrollTop = 0;
  }

  createEntry({ title, text, tech = [], links = [], image }, hasTitle) {
    const entry = create("article", "panel__entry");

    if (image) {
      const picture = create("img", "panel__image");
      picture.src = image.src;
      picture.alt = image.alt;
      entry.append(picture);
    }
    if (hasTitle) entry.append(create("h3", "panel__entry-title", title));
    entry.append(create("p", "", text));
    if (tech.length > 0) {
      entry.append(
        create("ul", "panel__tech", ...tech.map((name) => create("li", "", name))),
      );
    }
    if (links.length > 0) {
      const anchors = links.map(({ label, url }) => {
        const anchor = create("a", "", label);
        anchor.href = url;
        anchor.target = "_blank";
        anchor.rel = "noopener noreferrer";
        return anchor;
      });
      entry.append(create("div", "panel__links", ...anchors));
    }
    return entry;
  }
}
