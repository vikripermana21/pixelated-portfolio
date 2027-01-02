// Everything the panels show. Replace the placeholders before going live, and
// remove `isPlaceholder` from each entry that is real.
// Optional per project: image: { src: "/images/name.jpg", alt: "What it shows" }
const placeholderProject = (number) => ({
  title: `Project ${number}`,
  text: "Placeholder. One or two sentences: what it does, who it is for, and what you built.",
  tech: ["Tech", "Tech", "Tech"],
  links: [{ label: "Placeholder link", url: "https://example.com" }],
  isPlaceholder: true,
});

export const about = {
  title: "About me",
  text: "Placeholder. A few sentences about who you are, what you like to build, and how to reach you.",
  links: [{ label: "Placeholder link", url: "https://example.com" }],
  isPlaceholder: true,
};

export const projects = [1, 2, 3].map(placeholderProject);
