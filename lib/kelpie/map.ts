import type { Person } from "@/lib/people";
import type { Seat } from "@/lib/kelpie/company";

/* Where things are in the drawing. One tile is 40 wide and 20 deep on screen. */
export type At = { x: number; y: number; z?: number };
export const sx = (x: number, y: number) => (x - y) * 20;
export const sy = (x: number, y: number, z = 0) => (x + y) * 10 - z * 22;
/** The tile at a point in the drawing. */
export const onMap = (left: number, top: number): At => ({ x: (left / 20 + top / 10) / 2, y: (top / 10 - left / 20) / 2 });

export const FRAME = { x: -290, y: -330, w: 580, h: 1010 };

/** Just above someone's head, in the drawing. */
const above = (x: number, y: number): [number, number] => [sx(x, y), sy(x, y, 2.1)];
const HEADS: Record<Person, [number, number]> = {
  isla: above(3.1, 2.65),
  callum: above(8.3, 5.15),
  priya: above(1.75, 7.1),
  morag: above(3.1, 10.35),
  dev: above(5.1, 10.35),
  ruth: above(9.1, 1),
  euan: above(10.55, 1),
  catriona: above(12, 1),
  fiona: above(12, 1),
  alasdair: above(10.4, 3.15),
  gordon: [-18, 528],
};
const SITS: Partial<Record<Person, Seat>> = { callum: "desk", priya: "office", morag: "risk", dev: "risk", ruth: "board", euan: "board", catriona: "board", fiona: "board", alasdair: "board" };
/** By the door, for anyone who hasn't got a desk yet */
const DOOR: [number, number] = [0, 180];
export const headOf = (who: Person, seats: readonly Seat[]) => (SITS[who] && !seats.includes(SITS[who]) ? DOOR : HEADS[who]);

/** Where each thing would go, for the plus sign on its plot. */
export const PLOTS: Record<Seat | "plant" | "battery" | "homes", [number, number]> = {
  desk: [sx(10.3, 6.6), sy(10.3, 6.6)],
  office: [sx(2.9, 7.2), sy(2.9, 7.2)],
  risk: [sx(4.1, 11.7), sy(4.1, 11.7)],
  board: [sx(10.6, 2), sy(10.6, 2)],
  plant: [0, 527],
  battery: [215, 427],
  homes: [-200, 380],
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
  return { left: `calc(50% + ${left - FRAME.x - FRAME.w / 2} * ${unit})`, top: `calc(50% + ${top - FRAME.y - FRAME.h / 2} * ${unit})` };
};
