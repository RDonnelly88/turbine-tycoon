import type { Seat } from "@/lib/kingsley/company";
import type { Person } from "@/lib/people";

/* Where things are in the drawing. One tile is 40 wide and 20 deep on screen. */
export type At = { x: number; y: number; z?: number };
export const sx = (x: number, y: number) => (x - y) * 20;
export const sy = (x: number, y: number, z = 0) => (x + y) * 10 - z * 22;
/** The tile at a point in the drawing. */
export const onMap = (left: number, top: number): At => ({
  x: (left / 20 + top / 10) / 2,
  y: (top / 10 - left / 20) / 2,
});

export const FRAME = { x: -290, y: -330, w: 580, h: 1010 };

/** Just above someone's head, in the drawing. */
export type Spot = [left: number, top: number];
const above = (x: number, y: number): Spot => [sx(x, y), sy(x, y, 2.1)];
/** Where you sit: by the way in, where everybody can find you */
export const YOURS = { x: 11.9, y: 9.75 };
/** Skye, out by the turbines */
export const SKYE = onMap(-196, -64);
const HEADS: Record<Person, [number, number]> = {
  isla: above(3.1, 2.65),
  kris: above(8.3, 5.15),
  priya: above(1.75, 7.1),
  morag: above(3.1, 10.35),
  dev: above(5.1, 10.35),
  ruth: above(9.1, 1),
  euan: above(10.55, 1),
  catriona: above(12, 1),
  fiona: above(12, 1),
  alasdair: above(10.4, 3.15),
  mark: [-134, 471],
  skye: above(SKYE.x, SKYE.y),
};
const SITS: Partial<Record<Person, Seat>> = {
  kris: "desk",
  priya: "office",
  morag: "risk",
  dev: "risk",
  ruth: "board",
  euan: "board",
  catriona: "board",
  fiona: "board",
  alasdair: "board",
};
/** Anyone who hasn't got a desk yet comes to yours */
const DOOR = above(YOURS.x, YOURS.y);
export const headOf = (who: Person, seats: readonly Seat[]) =>
  SITS[who] && !seats.includes(SITS[who]) ? DOOR : HEADS[who];

/** The middle of someone, from the place above their head or from where they're drawn. */
export const onFoot = Object.assign(([left, top]: Spot): Spot => [left, top + 24], {
  at: (x: number, y: number): Spot => onFoot(above(x, y)),
});

/** Sheep that can be tapped. The far ones are off the side of a phone. */
export const NEAR_SHEEP = [
  { left: -122, top: -58 },
  { left: -98, top: -70 },
  { left: 152, top: -46 },
  { left: -196, top: 505 },
  { left: -520, top: 120, far: true },
  { left: -486, top: 140, far: true },
  { left: -545, top: 150, far: true },
  { left: 470, top: 250, far: true },
  { left: 505, top: 236, far: true },
  { left: 640, top: 60, far: true },
  { left: -760, top: 300, far: true },
  { left: -730, top: 316, far: true },
];

/** Where each thing would go, for the plus sign on its plot. */
export const PLOTS: Record<
  Seat | "plant" | "battery" | "homes" | "sea" | "park",
  [number, number]
> = {
  desk: [sx(10.7, 6), sy(10.7, 6)],
  office: [sx(2.9, 7.2), sy(2.9, 7.2)],
  risk: [sx(4.1, 11.7), sy(4.1, 11.7)],
  board: [sx(10.6, 2), sy(10.6, 2)],
  plant: [0, 527],
  battery: [215, 427],
  homes: [-200, 380],
  sea: [200, -238],
  park: [225, 520],
};
export const FARM_PLOTS: [number, number][] = [
  [-170, -136],
  [20, -134],
  [190, -130],
  [262, 10],
];

/** Turns a point in the drawing into a place over it, however big it's been drawn. The box round it has to be a size container. */
export const pin = ([left, top]: [number, number]) => {
  const unit = `min(100cqw / ${FRAME.w}, 100cqh / ${FRAME.h})`;
  return {
    left: `calc(50% + ${left - FRAME.x - FRAME.w / 2} * ${unit})`,
    top: `calc(50% + ${top - FRAME.y - FRAME.h / 2} * ${unit})`,
  };
};
