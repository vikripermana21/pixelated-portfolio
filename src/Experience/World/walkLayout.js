import { besideRoad } from "../Utils/road.js";

// What is left of the old world along the walk from the Grace to the ruins.
// `radius` is the space each one takes, kept free of trees and rocks.

const place = (along, right, radius) => ({
  ...besideRoad(along, right),
  side: Math.sign(right),
  radius,
});

export const LANTERNS = [
  place(21, -11.6, 1.5),
  place(35, 11.6, 1.5),
  place(49, -11.6, 1.5),
  place(63, 11.6, 1.5),
  place(77, -11.6, 1.5),
];

// Both feet of the broken arch over the road: the left one still stands
export const ARCH = [place(56, -13.5, 3), place(56, 13.5, 3)];

// Middles of the groups of fallen pillars
export const FALLEN = [place(29, 19, 7), place(41, -19, 7), place(66, -19, 7)];

export const TRACES = [...LANTERNS, ...ARCH, ...FALLEN];
