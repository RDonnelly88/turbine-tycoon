import { memo, type ReactNode } from "react";

import { cn } from "@/lib/cn";
import type { Seat } from "@/lib/kingsley/company";
import type { Season } from "@/lib/kingsley/goals";
import { FRAME, NEAR_SHEEP, onMap, sx, sy, type At, SKYE, YOURS } from "@/lib/kingsley/map";
import type { Person as Name } from "@/lib/people";
import { random } from "@/lib/random";

/* Things are drawn from the back to the front, a tile at a time. */
const pts = (...ps: [number, number, number?][]) =>
  ps.map(([x, y, z]) => `${sx(x, y).toFixed(1)},${sy(x, y, z).toFixed(1)}`).join(" ");

/** The colour, darker by a share. */
function dim(hex: string, by: number) {
  const n = Number.parseInt(hex.slice(1), 16);
  const ink = [11, 47, 53];
  return `rgb(${[n >> 16, (n >> 8) & 255, n & 255].map((c, i) => Math.round(c + (ink[i] - c) * by)).join(" ")})`;
}

function Box({
  x,
  y,
  z = 0,
  w,
  d,
  h,
  fill,
  top,
}: At & { w: number; d: number; h: number; fill: string; top?: string }) {
  return (
    <g>
      <polygon
        points={pts([x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h])}
        fill={dim(fill, 0.1)}
      />
      <polygon
        points={pts([x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h])}
        fill={dim(fill, 0.26)}
      />
      <polygon
        points={pts([x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h])}
        fill={top ?? fill}
      />
    </g>
  );
}
const Flat = ({
  x,
  y,
  z = 0,
  w,
  d,
  fill,
  opacity,
}: At & { w: number; d: number; fill: string; opacity?: number }) => (
  <polygon
    points={pts([x, y, z], [x + w, y, z], [x + w, y + d, z], [x, y + d, z])}
    fill={fill}
    opacity={opacity}
  />
);

type Look = { shirt: string; skin: string; hair: string; long?: boolean; bald?: boolean };
/** Someone at (x, y). Facing us, or with their back to us. */
function Person({
  x,
  y,
  z = 0,
  look,
  back,
  stand,
  delay = 0,
  hat,
}: At & { look: Look; back?: boolean; stand?: boolean; delay?: number; hat?: string }) {
  const { shirt, skin, hair, long, bald } = look;
  return (
    <g transform={`translate(${sx(x, y)} ${sy(x, y, z)})`}>
      <ellipse cx="0" cy="1" rx="9" ry="4.5" fill="#0b2f35" opacity="0.2" />
      {!stand && <path d="M-7 -7h14v3h-14zM-1.500 -5h3v6h-3z" fill="#50696e" />}
      {stand ? (
        <path d="M-5 -14h4.6v14h-4.6zM0.6 -14h4.6v14h-4.6z" fill="#24454c" />
      ) : (
        <path d="M-8 -11h16v5q-8 4 -16 0z" fill="#24454c" />
      )}
      <g
        className="bob"
        style={{ animationDelay: `${delay}s` }}
        transform={stand ? "translate(0 -5)" : undefined}
      >
        <path d="M-8.5 -9V-19Q-8.5 -26 0 -26Q8.5 -26 8.5 -19V-9Q0 -5.500 -8.5 -9Z" fill={shirt} />
        <path d="M3 -25.6Q8.5 -25 8.5 -19V-9Q6 -7.600 3 -7.200Z" fill={dim(shirt, 0.18)} />
        {!back && !stand && (
          <path
            d="M-8 -17Q-9 -10 -3 -10M8 -17Q9 -10 3 -10"
            stroke={dim(shirt, 0.25)}
            strokeWidth="3.6"
            fill="none"
            strokeLinecap="round"
          />
        )}
        {!back && !stand && (
          <path d="M-3 -10h.01M3 -10h.01" stroke={skin} strokeWidth="4" strokeLinecap="round" />
        )}
        {long && <path d="M-8.500 -33Q-10 -21 -7 -20H7Q10 -21 8.500 -33Z" fill={hair} />}
        <circle cx="0" cy="-32" r="8" fill={skin} />
        {back ? (
          !bald && (
            <path
              d="M-8.400 -30Q-9.500 -41 0 -41Q9.500 -41 8.400 -30Q7 -25 0 -25Q-7 -25 -8.400 -30Z"
              fill={hair}
            />
          )
        ) : (
          <>
            {bald ? (
              <path
                d="M-8.200 -30Q-9 -34 -7 -36L-6.500 -31ZM8.200 -30Q9 -34 7 -36L6.500 -31Z"
                fill={hair}
              />
            ) : (
              <path
                d="M-8.400 -31Q-9.500 -41.500 0 -41.500Q9.500 -41.500 8.400 -31Q7 -36 2 -36.500Q-5 -36 -8.400 -31Z"
                fill={hair}
              />
            )}
            <path
              d="M-3 -31.500v1.200M3 -31.500v1.200"
              stroke="#0b2f35"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <path
              d="M-1.600 -27.400q1.600 1.200 3.200 0"
              stroke="#0b2f35"
              strokeWidth="1"
              fill="none"
              strokeLinecap="round"
            />
          </>
        )}
        {back && !stand && (
          <path
            d="M-9.500 -22Q-9.500 -24 -7.500 -24H7.500Q9.500 -24 9.500 -22V-10Q9.500 -8 7.500 -8H-7.500Q-9.500 -8 -9.500 -10Z"
            fill="#3a565c"
          />
        )}
        {hat && <path d="M-9.500 -34Q-9 -43 0 -43Q9 -43 9.500 -34Z" fill={hat} />}
      </g>
    </g>
  );
}

/** A screen standing on a desk. We see what's on it, or the back of it. */
function Screen({
  x,
  y,
  z,
  w = 0.9,
  seen,
  line = 0,
}: At & { z: number; w?: number; seen?: boolean; line?: number }) {
  const face = (a: number, b: number): [number, number, number] => [
    x + a * w,
    y + 0.1,
    z + 0.15 + b * 0.62,
  ];
  const lines = [
    [0.55, 0.3, 0.6, 0.45, 0.8],
    [0.8, 0.6, 0.65, 0.3, 0.2],
    [0.3, 0.5, 0.35, 0.7, 0.6],
  ];
  return (
    <g>
      <Box x={x + w / 2 - 0.08} y={y} z={z} w={0.16} d={0.1} h={0.15} fill="#50696e" />
      <Box x={x} y={y} z={z + 0.12} w={w} d={0.1} h={0.68} fill="#2b4b52" />
      {seen && (
        <>
          <polygon
            points={pts(face(0.06, 0.05), face(0.94, 0.05), face(0.94, 0.98), face(0.06, 0.98))}
            fill="#0f3d45"
          />
          <polyline
            points={pts(...lines[line % 3].map((v, i) => face(0.14 + i * 0.18, 0.12 + v * 0.75)))}
            fill="none"
            stroke={["#ffcb2e", "#ff8a6b", "#7fe3a6"][line % 3]}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </>
      )}
    </g>
  );
}

const Desk = ({
  x,
  y,
  w = 2,
  d = 1,
  fill = "#f3d9ae",
}: At & { w?: number; d?: number; fill?: string }) => (
  <g>
    <Box x={x + 0.05} y={y + 0.08} w={0.12} d={d - 0.16} h={0.9} fill="#c79f6b" />
    <Box x={x + w - 0.17} y={y + 0.08} w={0.12} d={d - 0.16} h={0.9} fill="#c79f6b" />
    <Box x={x} y={y} z={0.9} w={w} d={d} h={0.12} fill={fill} />
  </g>
);
const Paper = ({ x, y, z = 1.02, h = 0.14 }: At & { h?: number }) => (
  <Box x={x} y={y} z={z} w={0.4} d={0.5} h={h} fill="#ffffff" />
);
const Mug = ({ x, y, fill = "#ff5a36" }: At & { fill?: string }) => (
  <Box x={x} y={y} z={1.02} w={0.16} d={0.16} h={0.2} fill={fill} />
);
const Plant = ({ x, y }: At) => (
  <g>
    <Box x={x} y={y} w={0.6} d={0.6} h={0.55} fill="#ff7a52" />
    <g transform={`translate(${sx(x + 0.3, y + 0.3)} ${sy(x + 0.3, y + 0.3, 0.5)})`}>
      <path d="M0 0Q-15 -6 -14 -20Q-3 -17 0 0ZM0 0Q15 -6 15 -18Q4 -17 0 0Z" fill="#2f8f63" />
      <path d="M0 0Q-8 -17 0 -31Q8 -17 0 0Z" fill="#45ad7a" />
    </g>
  </g>
);
const Tree = ({ x, y, s = 1, snow }: At & { s?: number; snow?: boolean }) => (
  <g transform={`translate(${sx(x, y)} ${sy(x, y)}) scale(${s})`}>
    <ellipse rx="13" ry="6" fill="#0b2f35" opacity="0.18" />
    <path d="M-2 0h4v-9h-4z" fill="#7a5336" />
    <path d="M0 -52L13 -25H7L16 -7H-16L-7 -25H-13Z" fill="#1f7259" />
    <path d="M0 -52L13 -25H7L16 -7H0Z" fill="#175d4c" />
    {snow && (
      <path
        d="M0 -52L8 -35Q4 -32 0 -36Q-4 -32 -8 -35ZM-13 -25L-9 -32Q0 -24 9 -32L13 -25Q0 -19 -13 -25Z"
        fill="#ffffff"
      />
    )}
  </g>
);
const Turbine = ({
  x,
  y,
  s = 1,
  delay = 0,
  spin,
}: At & { s?: number; delay?: number; spin: string }) => (
  <g transform={`translate(${sx(x, y)} ${sy(x, y)}) scale(${s})`}>
    <ellipse rx="15" ry="7" fill="#d9d2bd" />
    <path d="M-4 0L-2 -118H2L4 0Q0 2.500 -4 0Z" fill="#ffffff" />
    <path d="M0.500 1L0.500 -118H2L4 0Q2 1.300 0.500 1Z" fill="#c4dad9" />
    <path d="M-7 -116L6 -122.500V-128L-7 -121.500Z" fill="#dfeceb" />
    <g transform="matrix(0.88 0.42 0 1 -6 -118)">
      <g
        className="blades"
        style={{ "--spin": spin, animationDelay: `${delay}s` } as React.CSSProperties}
      >
        <circle r="54" fill="none" />
        {[0, 120, 240].map((a) => (
          <path
            key={a}
            d="M-2 0C-5 -12 -3 -32 0 -54C2 -32 2.600 -12 2 0Z"
            fill="#ffffff"
            transform={`rotate(${a})`}
          />
        ))}
      </g>
      <circle r="3.600" fill="#ff5a36" />
    </g>
  </g>
);

const SKIN = { a: "#f3c9a5", b: "#8d5a3a", c: "#c98d62", d: "#e9b48c" };
const L: Record<string, Look> = {
  isla: { shirt: "#17a398", skin: SKIN.a, hair: "#c8552b", long: true },
  kris: { shirt: "#ff7a45", skin: SKIN.a, hair: "#5b3a24" },
  priya: { shirt: "#3b86d6", skin: SKIN.c, hair: "#2a1f1d", long: true },
  dev: { shirt: "#2bb3c9", skin: SKIN.b, hair: "#231a17" },
  morag: { shirt: "#a35cc4", skin: SKIN.d, hair: "#d9d4cc", long: true },
  you: { shirt: "#ffcb2e", skin: SKIN.d, hair: "#3c2a20" },
  ruth: { shirt: "#3c5fb0", skin: SKIN.a, hair: "#e2b866", long: true },
  alasdair: { shirt: "#60757e", skin: SKIN.a, hair: "#cfd4d4", bald: true },
  catriona: { shirt: "#c98a12", skin: SKIN.d, hair: "#6b2f1c", long: true },
  euan: { shirt: "#7fa650", skin: SKIN.a, hair: "#4a3323" },
  fiona: { shirt: "#d4527e", skin: SKIN.d, hair: "#231a17", long: true },
  skye: { shirt: "#2f8f63", skin: SKIN.c, hair: "#7a3b1e" },
  mark: { shirt: "#ff7a36", skin: SKIN.a, hair: "#8a8178" },
  t1: { shirt: "#7ccf9b", skin: SKIN.b, hair: "#1d1614" },
  t2: { shirt: "#f4f1e4", skin: SKIN.d, hair: "#8a5a2c", long: true },
  t3: { shirt: "#e8637d", skin: SKIN.c, hair: "#33241d" },
  m1: { shirt: "#9fc4e8", skin: SKIN.a, hair: "#b07a3f" },
};

const W = 14;
const D = 14;
const WALL = 3.1;

/** The office cat, on the sofa, with one eye open. */
const Ron = ({ x, y, z = 0 }: At) => (
  <g transform={`translate(${sx(x, y)} ${sy(x, y, z)})`}>
    <path
      d="M9 -2Q17 -2 15 -9"
      stroke="#c9600f"
      strokeWidth="4.600"
      fill="none"
      strokeLinecap="round"
    />
    <path
      d="M9 -2Q17 -2 15 -9"
      stroke="#f08a2c"
      strokeWidth="3"
      fill="none"
      strokeLinecap="round"
    />
    <ellipse cx="2" cy="-5" rx="10" ry="6" fill="#ffffff" stroke="#8a4a1c" strokeWidth="0.8" />
    <path
      d="M1 -10.900Q9 -11 11.500 -6.500Q7 -4.500 3.500 -6.500Q0.500 -8 1 -10.900Z"
      fill="#f08a2c"
    />
    <path
      d="M-13 -9L-12.500 -17L-8.500 -13.500H-5.500L-1.500 -17L-1 -9Q-1 -4 -7 -4Q-13 -4 -13 -9Z"
      fill="#ffffff"
      stroke="#8a4a1c"
      strokeWidth="0.8"
      strokeLinejoin="round"
    />
    <path
      d="M-12.600 -9.500L-12.200 -16.300L-8.500 -13.100H-7.600Q-7.800 -10 -12.600 -9.500ZM-6.400 -13.100H-5.500L-1.800 -16.300L-1.400 -9.500Q-6.200 -10 -6.400 -13.100Z"
      fill="#f08a2c"
    />
    <path
      d="M-10 -9.800v1.700M-5.200 -8.900h2"
      stroke="#0b2f35"
      strokeWidth="1.500"
      strokeLinecap="round"
    />
    <path d="M-7.800 -6.900h1.600l-0.800 0.900z" fill="#e8637d" />
  </g>
);

/** Everything on the office floor, with how far forward it stands. */
function floor(seats: readonly Seat[]): { key: number; id: string; art: ReactNode }[] {
  const out: { key: number; id: string; art: ReactNode }[] = [];
  const put = (id: string, key: number, art: ReactNode) => out.push({ id, key, art });
  const has = (seat: Seat) => seats.includes(seat);

  // Market corner: one desk under the big screen
  put("mk-p", 6.1, <Person x={3.1} y={2.65} look={L.isla} delay={-0.3} />);
  put(
    "mk-d",
    7,
    <g>
      <Desk x={2.1} y={3.1} w={2.2} />
      <Screen x={2.2} y={3.5} z={1.02} />
      <Screen x={3.25} y={3.5} z={1.02} />
    </g>,
  );
  put("mk-pl", 3, <Plant x={0.4} y={0.4} />);

  if (has("desk")) trading(put);
  if (has("office")) office(put);
  if (has("risk")) risk(put);
  if (has("board")) boardroom(put);

  // You, with a mug in the right colours
  put("you", 21.2, <Person {...YOURS} look={L.you} delay={-0.5} />);
  put(
    "you-d",
    22.1,
    <g>
      <Desk x={10.8} y={10.2} w={2.3} />
      <Screen x={11.85} y={10.55} z={1.02} />
      <Paper x={11.2} y={10.45} h={0.08} />
      <Box x={10.95} y={10.85} z={1.02} w={0.24} d={0.24} h={0.13} fill="#e3202c" />
      <Box x={10.95} y={10.85} z={1.15} w={0.24} d={0.24} h={0.13} fill="#ffcb2e" />
    </g>,
  );

  // The way in, the water cooler and a spare plant
  put(
    "cool",
    21.5,
    <g>
      <Box x={9.2} y={11.9} w={0.7} d={0.7} h={1.2} fill="#f4f1e4" />
      <Box x={9.3} y={12.0} z={1.2} w={0.5} d={0.5} h={0.7} fill="#8fd3e6" />
    </g>,
  );
  put("rk-pl", 15.5, <Plant x={0.5} y={12.6} />);
  put("pl2", 25, <Plant x={12.9} y={12.6} />);
  put(
    "sofa",
    24,
    <g>
      <Box x={10.6} y={12.4} w={2} d={0.35} h={1} fill="#ff7a52" />
      <Box x={10.6} y={12.75} w={2} d={0.8} h={0.5} fill="#ff8f6b" />
      <Ron x={11.65} y={13.15} z={0.5} />
    </g>,
  );
  return out.toSorted((a, b) => a.key - b.key);
}

type Put = (id: string, key: number, art: ReactNode) => void;

function trading(put: Put) {
  // Two rows, facing each other
  for (const [i, who] of (["kris", "t1", "t2"] as const).entries()) {
    put(
      `tr-b${i}`,
      12.2 + i * 1.7,
      <Person x={8.3 + i * 1.75} y={5.15} look={L[who]} delay={-i * 0.4} />,
    );
  }
  for (let i = 0; i < 3; i++) {
    put(
      `tr-d${i}`,
      13.4 + i * 1.75,
      <g>
        <Desk x={7.5 + i * 1.75} y={5.6} w={1.75} d={1.9} fill="#fbe7c4" />
        <Screen x={7.6 + i * 1.75} y={6.05} z={1.02} w={0.75} />
        <Screen x={8.4 + i * 1.75} y={6.05} z={1.02} w={0.75} />
        <Screen x={7.6 + i * 1.75} y={6.6} z={1.02} w={0.75} seen line={i} />
        <Screen x={8.4 + i * 1.75} y={6.6} z={1.02} w={0.75} seen line={i + 1} />
      </g>,
    );
  }
  for (const [i, who] of (["t3", "m1"] as const).entries()) {
    put(
      `tr-f${i}`,
      17 + i * 3.5,
      <Person x={8.4 + i * 3.5} y={8.05} look={L[who]} back delay={-0.7 - i * 0.5} />,
    );
  }
}

function office(put: Put) {
  // Paper, and the printer
  put("mo-p", 9, <Person x={1.75} y={7.1} look={L.priya} delay={-0.9} />);
  put(
    "mo-d",
    10.3,
    <g>
      <Desk x={0.7} y={7.6} w={2.6} />
      <Screen x={1.3} y={7.95} z={1.02} />
      <Paper x={2.5} y={7.8} h={0.5} />
      <Paper x={2.9} y={8.0} h={0.24} />
      <Mug x={0.85} y={8.2} fill="#ffcb2e" />
    </g>,
  );
  put(
    "mo-c",
    7.2,
    <g>
      <Box x={0.1} y={5.5} w={0.8} d={0.9} h={1.7} fill="#7fa9b0" />
      <Box x={0.1} y={6.45} w={0.8} d={0.9} h={1.7} fill="#7fa9b0" />
      <Box x={0.2} y={5.7} z={1.7} w={0.5} d={0.6} h={0.35} fill="#ff7a52" />
    </g>,
  );
}

function risk(put: Put) {
  // A pair of desks
  put("rk-p1", 13.6, <Person x={3.1} y={10.35} look={L.morag} delay={-0.2} />);
  put("rk-p2", 15.1, <Person x={5.1} y={10.35} look={L.dev} delay={-1.1} />);
  put(
    "rk-d",
    16.2,
    <g>
      <Desk x={2.1} y={10.8} w={4} d={1.9} />
      <Screen x={2.6} y={11.2} z={1.02} />
      <Screen x={4.6} y={11.2} z={1.02} />
      <Screen x={4.4} y={11.85} z={1.02} seen line={2} />
      <Screen x={3.35} y={11.85} z={1.02} seen line={0} />
      <Paper x={2.35} y={11.9} h={0.3} />
      <Mug x={5.6} y={12.2} />
    </g>,
  );
}

function boardroom(put: Put) {
  // Behind glass
  for (const [i, who] of (["ruth", "euan", "catriona"] as const).entries()) {
    put(
      `bd-p${i}`,
      10.5 + i / 3,
      <Person x={9.1 + i * 1.45} y={1.0} look={L[who]} delay={-i * 0.6} />,
    );
  }
  put(
    "bd-t",
    11.7,
    <g>
      <Box x={9.9} y={1.9} w={1.4} d={0.5} h={0.85} fill="#a8743f" />
      <Box x={8.5} y={1.45} z={0.85} w={4.2} d={1.3} h={0.14} fill="#c98f52" />
      <Paper x={9.2} y={1.8} z={0.99} h={0.05} />
      <Paper x={11} y={1.8} z={0.99} h={0.05} />
    </g>,
  );
  put("bd-front", 11.9, <Person x={10.4} y={3.15} look={L.alasdair} back delay={-1.3} />);
  put(
    "bd-g",
    12,
    <g>
      <polygon
        points={pts([7.2, 4, 0], [11.7, 4, 0], [11.7, 4, 2.5], [7.2, 4, 2.5])}
        fill="#d8f3f2"
        opacity="0.3"
      />
      <polyline
        points={pts([7.2, 4, 0], [7.2, 4, 2.5], [11.7, 4, 2.5], [11.7, 4, 0])}
        fill="none"
        stroke="#ffffff"
        strokeWidth="2"
      />
      <polyline points={pts([9.45, 4, 0], [9.45, 4, 2.5])} stroke="#ffffff" strokeWidth="1.4" />
    </g>,
  );
  put(
    "bd-g2",
    8.5,
    <g>
      <polygon
        points={pts([7.2, 0, 0], [7.2, 4, 0], [7.2, 4, 2.5], [7.2, 0, 2.5])}
        fill="#d8f3f2"
        opacity="0.3"
      />
      <polyline points={pts([7.2, 0, 2.5], [7.2, 4, 2.5])} stroke="#ffffff" strokeWidth="2" />
    </g>,
  );
}

function Walls() {
  const wall = (a: [number, number], b: [number, number], fill: string) => (
    <polygon
      points={pts([a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], WALL], [a[0], a[1], WALL])}
      fill={fill}
    />
  );
  // Left wall runs down the y side and right wall along the x side
  const onX = (x: number, z: number): [number, number, number] => [x, 0, z];
  const onY = (y: number, z: number): [number, number, number] => [0, y, z];
  return (
    <g>
      {wall([0, 0], [0, D], "#e9d9b8")}
      {wall([0, 0], [W, 0], "#f8ecd2")}
      <polygon points={pts(onY(0, 0), onY(D, 0), onY(D, 0.9), onY(0, 0.9))} fill="#12808a" />
      <polygon points={pts(onX(0, 0), onX(W, 0), onX(W, 0.9), onX(0, 0.9))} fill="#1a97a0" />
      {/* The price screen, over the market desk */}
      <polygon
        points={pts(onX(1.2, 1.05), onX(6.4, 1.05), onX(6.4, 2.85), onX(1.2, 2.85))}
        fill="#0f3d45"
      />
      <polyline
        points={pts(
          ...[1.3, 1.5, 1.35, 1.8, 1.7, 2.2, 2.0, 2.55].map((z, i) => onX(1.5 + i * 0.66, z)),
        )}
        fill="none"
        stroke="#ffcb2e"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <polyline
        points={pts(
          ...[2.2, 2.0, 2.1, 1.6, 1.75, 1.5, 1.6, 1.3].map((z, i) => onX(1.5 + i * 0.66, z)),
        )}
        fill="none"
        stroke="#ff8a6b"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Windows, boardroom side and left */}
      {[8, 10.9].map((x) => (
        <g key={x}>
          <polygon
            points={pts(onX(x, 1.2), onX(x + 2.4, 1.2), onX(x + 2.4, 2.7), onX(x, 2.7))}
            fill="#a9e0e6"
            stroke="#ffffff"
            strokeWidth="2.5"
          />
          <polyline
            points={pts(onX(x + 1.2, 1.2), onX(x + 1.2, 2.7))}
            stroke="#ffffff"
            strokeWidth="2"
          />
        </g>
      ))}
      {[2.2, 8.9].map((y) => (
        <g key={y}>
          <polygon
            points={pts(onY(y, 1.2), onY(y + 2.4, 1.2), onY(y + 2.4, 2.7), onY(y, 2.7))}
            fill="#8fd0d8"
            stroke="#ffffff"
            strokeWidth="2.5"
          />
          <polyline
            points={pts(onY(y + 1.2, 1.2), onY(y + 1.2, 2.7))}
            stroke="#ffffff"
            strokeWidth="2"
          />
        </g>
      ))}
      {/* Somebody here follows the football. A pennant, in bands that get shorter towards the point */}
      {[
        [8.6, 8.2],
        [8.2, 7.4],
        [7.4, 7],
        [7, 5.7],
      ].map(([from, to], i) => {
        const [near, far] = [(from - 5.7) * 0.27, (to - 5.7) * 0.27];
        return (
          <polygon
            key={from}
            points={pts(
              onY(from, 2.15 - near),
              onY(from, 2.15 + near),
              onY(to, 2.15 + far),
              onY(to, 2.15 - far),
            )}
            fill={i % 2 ? "#e3202c" : "#ffcb2e"}
          />
        );
      })}
      {/* Risk's wall chart */}
      <polygon
        points={pts(onY(11.7, 1.2), onY(13.4, 1.2), onY(13.4, 2.6), onY(11.7, 2.6))}
        fill="#ffffff"
      />
      {[0.5, 0.9, 0.7].map((h, i) => (
        <polygon
          key={h}
          points={pts(
            onY(13.2 - i * 0.5, 1.3),
            onY(12.9 - i * 0.5, 1.3),
            onY(12.9 - i * 0.5, 1.3 + h),
            onY(13.2 - i * 0.5, 1.3 + h),
          )}
          fill={["#17a398", "#ff5a36", "#ffcb2e"][i]}
        />
      ))}
      <polygon
        points={pts(
          [-0.25, -0.25, WALL],
          [W, -0.25, WALL],
          [W, 0, WALL],
          [0, 0, WALL],
          [0, D, WALL],
          [-0.25, D, WALL],
        )}
        fill="#ffffff"
      />
      <polygon
        points={pts([-0.25, D, 0], [0, D, 0], [0, D, WALL], [-0.25, D, WALL])}
        fill="#d8c7a3"
      />
      <polygon
        points={pts([W, -0.25, 0], [W, 0, 0], [W, 0, WALL], [W, -0.25, WALL])}
        fill="#c9b791"
      />
    </g>
  );
}

/** A room that's still to be filled. */
const Room = ({
  x,
  y,
  w,
  d,
  fill,
  used,
}: At & { w: number; d: number; fill: string; used: boolean }) =>
  used ? (
    <Flat x={x} y={y} w={w} d={d} fill={fill} opacity={0.75} />
  ) : (
    <polygon
      points={pts(
        [x + 0.2, y + 0.2],
        [x + w - 0.2, y + 0.2],
        [x + w - 0.2, y + d - 0.2],
        [x + 0.2, y + d - 0.2],
      )}
      fill="#f6dfb6"
      stroke="#b98d57"
      strokeWidth="1.6"
      strokeDasharray="7 6"
    />
  );

function Office({ seats }: { seats: readonly Seat[] }) {
  return (
    <g>
      <polygon points={pts([0, D, 0], [W, D, 0], [W, D, -0.5], [0, D, -0.5])} fill="#b98d57" />
      <polygon points={pts([W, 0, 0], [W, D, 0], [W, D, -0.5], [W, 0, -0.5])} fill="#93693f" />
      <Flat x={0} y={0} w={W} d={D} fill="#eacb98" />
      {Array.from({ length: 6 }, (_, i) => (
        <Flat key={i} x={0} y={i * 2.4 + 0.6} w={W} d={0.06} fill="#d9b47c" />
      ))}
      <Room x={7.2} y={0} w={W - 7.2} d={4} fill="#7fc0bd" used={seats.includes("board")} />
      <Room x={7} y={4.4} w={6.6} d={4.5} fill="#f5a988" used={seats.includes("desk")} />
      <Room x={1.2} y={9.6} w={5.8} d={4.2} fill="#c4a6dc" used={seats.includes("risk")} />
      <Room x={0.6} y={5.3} w={4.6} d={3.9} fill="#a9cbea" used={seats.includes("office")} />
      <Flat x={10.4} y={9.15} w={3.1} d={2.4} fill="#ffcb2e" opacity={0.55} />
      <Walls />
      {floor(seats).map((f) => (
        <g key={f.id}>{f.art}</g>
      ))}
    </g>
  );
}

/** The gas plant: a turbine hall, a boiler house, two stacks, a tank and Mark. */
function Firehill({ on }: { on: boolean }) {
  return (
    <g>
      <Flat x={0} y={0} w={11} d={8} fill="#c9cfc4" />
      <Flat x={0.3} y={6.3} w={10.4} d={0.9} fill="#b4bcb3" />
      {[2.2, 4].map((x, i) => (
        <g key={x}>
          <Box x={x} y={0.7} w={0.8} d={0.8} h={5.2} fill="#f4f1e4" />
          <Box x={x} y={0.7} z={4.2} w={0.8} d={0.8} h={0.6} fill="#ff5a36" />
          <g transform={`translate(${sx(x + 0.4, 1.1)} ${sy(x + 0.4, 1.1, 5.4)})`} fill="#ffffff">
            {on &&
              [0, 1, 2].map((n) => (
                <circle
                  key={n}
                  className="puff"
                  r="8"
                  style={{ animationDelay: `${-n * 1.6 - i * 0.8}s` }}
                />
              ))}
          </g>
        </g>
      ))}
      <Box x={1} y={1.7} w={4.6} d={3.6} h={3} fill="#3f9aa1" />
      <Box x={5.6} y={2.2} w={4.2} d={3.1} h={2} fill="#ffcb2e" />
      {[0, 1, 2].map((i) => (
        <polygon
          key={i}
          points={pts(
            [6 + i * 1.25, 5.3, 0.7],
            [6.9 + i * 1.25, 5.3, 0.7],
            [6.9 + i * 1.25, 5.3, 1.5],
            [6 + i * 1.25, 5.3, 1.5],
          )}
          fill="#0f5a63"
        />
      ))}
      {[0, 1, 2, 3].map((i) => (
        <polygon
          key={i}
          points={pts(
            [1.4 + i * 1.05, 5.3, 0],
            [1.6 + i * 1.05, 5.3, 0],
            [1.6 + i * 1.05, 5.3, 3],
            [1.4 + i * 1.05, 5.3, 3],
          )}
          fill="#2c7f87"
        />
      ))}
      <Person x={1.5} y={6.7} look={L.mark} stand hat="#ffcb2e" />
    </g>
  );
}

const Pylon = ({ x, y }: At) => (
  <g
    transform={`translate(${sx(x, y)} ${sy(x, y)})`}
    stroke="#ff5a36"
    fill="none"
    strokeLinejoin="round"
    strokeLinecap="round"
  >
    <path
      d="M-13 0L-4 -48L0 -96L4 -48L13 0M-13 0L7 -26L-4 -48L3 -68M13 0L-7 -26L4 -48L-3 -68"
      strokeWidth="2"
    />
    <path d="M-20 -78L0 -84L20 -78M-24 -60L0 -66L24 -60" strokeWidth="2" />
  </g>
);

const House = ({
  x,
  y,
  wall = "#fff6e2",
  roof = "#e0623f",
}: At & { wall?: string; roof?: string }) => (
  <g>
    <Box x={x} y={y} w={1.5} d={1.2} h={0.95} fill={wall} />
    <polygon
      points={pts(
        [x + 0.55, y + 1.2, 0],
        [x + 0.9, y + 1.2, 0],
        [x + 0.9, y + 1.2, 0.6],
        [x + 0.55, y + 1.2, 0.6],
      )}
      fill="#12808a"
    />
    <polygon
      points={pts([x + 1.5, y, 0.95], [x + 1.5, y + 1.2, 0.95], [x + 1.5, y + 0.6, 1.65])}
      fill={dim(wall, 0.26)}
    />
    <polygon
      points={pts(
        [x - 0.1, y + 1.35, 0.85],
        [x + 1.6, y + 1.35, 0.85],
        [x + 1.6, y + 0.6, 1.72],
        [x - 0.1, y + 0.6, 1.72],
      )}
      fill={roof}
    />
  </g>
);

const Battery = () => (
  <g>
    <Flat x={0} y={0} w={4} d={3} fill="#c9cfc4" />
    {[0.3, 1.6].map((y) =>
      [0.3, 1.5, 2.7].map((x) => (
        <g key={`${x}${y}`}>
          <Box x={x} y={y} w={0.9} d={1} h={1.1} fill="#f4f1e4" />
          <polygon
            points={pts(
              [x + 0.2, y + 1, 0.75],
              [x + 0.7, y + 1, 0.75],
              [x + 0.7, y + 1, 0.92],
              [x + 0.2, y + 1, 0.92],
            )}
            fill="#45ad7a"
          />
        </g>
      )),
    )}
  </g>
);

/** Out past the shore, so they're small. Each one stands on a yellow post. */
const AtSea = ({ delay, spin, ...at }: At & { delay: number; spin: string }) => (
  <g>
    <g transform={`translate(${sx(at.x, at.y)} ${sy(at.x, at.y)})`}>
      <ellipse rx="9" ry="3" fill="#ffffff" opacity="0.7" />
      <path d="M-2.200 0V-9H2.200V0Z" fill="#ffcb2e" />
    </g>
    <Turbine {...onMap(sx(at.x, at.y), sy(at.x, at.y) - 8)} s={0.4} delay={delay} spin={spin} />
  </g>
);
const OFFSHORE = [
  onMap(196, -262),
  onMap(264, -258),
  onMap(98, -256),
  onMap(146, -248),
  onMap(228, -238),
];

/** Land that nothing's been built on yet. */
const Plot = ({ x, y, w, d }: At & { w: number; d: number }) => (
  <polygon
    points={pts([x, y], [x + w, y], [x + w, y + d], [x, y + d])}
    fill="#ffffff"
    fillOpacity="0.14"
    stroke="#ffffff"
    strokeWidth="1.8"
    strokeDasharray="8 7"
  />
);

const FARMS = [
  [onMap(-210, -112), onMap(-128, -160)],
  [onMap(-20, -150), onMap(58, -118)],
  [onMap(150, -160), onMap(232, -100)],
  [onMap(-268, 8), onMap(266, 6)],
];
const VILLAGE = [
  onMap(-240, 268),
  onMap(-160, 336),
  onMap(-222, 372),
  onMap(-156, 400),
  onMap(-236, 438),
];
const TREES = [
  onMap(-278, -60),
  onMap(-262, -40),
  onMap(-70, -190),
  onMap(102, -200),
  onMap(208, -20),
  onMap(222, 16),
  onMap(-236, 58),
  onMap(60, 350),
  onMap(262, 330),
  onMap(278, 352),
  onMap(-262, 560),
  onMap(-236, 586),
  onMap(228, 590),
  onMap(252, 612),
  onMap(-120, 640),
];

/** Out past the edges of the frame, for wide screens. */
const scatter = random(11);
const FAR = Array.from({ length: 52 }, (_, i) => ({
  ...onMap((i % 2 ? 1 : -1) * (350 + scatter() * 1150), -170 + scatter() * 830),
  s: 0.7 + (i % 4) * 0.12,
})).toSorted((a, b) => a.x + a.y - b.x - b.y);
const SHEEP = NEAR_SHEEP.map((n) => onMap(n.left, n.top));
/** Forty of them, more or less, in the way */
const FLOCK = [
  [17, 9.7],
  [17.9, 10.4],
  [18.5, 9.6],
  [19.3, 10.2],
  [20.2, 9.7],
  [20.8, 10.5],
  [21.7, 9.9],
].map(([x, y]) => ({ x, y }));
const Sheep = ({ x, y }: At) => (
  <g transform={`translate(${sx(x, y)} ${sy(x, y)})`}>
    <path d="M-5 -3V3M5 -3V3" stroke="#2b2b2b" strokeWidth="2" />
    <ellipse cx="0" cy="-6" rx="10" ry="6.5" fill="#ffffff" />
    <ellipse cx="-10" cy="-8" rx="4" ry="3.4" fill="#2b2b2b" />
  </g>
);

const THISTLES = [
  onMap(-248, -78),
  onMap(-60, -92),
  onMap(-46, -84),
  onMap(118, -72),
  onMap(246, 62),
  onMap(-276, 96),
  onMap(-262, 104),
  onMap(150, 330),
  onMap(-268, 480),
  onMap(118, 560),
  onMap(134, 568),
];
const Thistle = ({ x, y }: At) => (
  <g transform={`translate(${sx(x, y)} ${sy(x, y)})`}>
    <path
      d="M0 0V-15M0 -4L-7 -10M0 -5L7 -11M0 -9L-5 -14"
      stroke="#2f7a58"
      strokeWidth="2"
      strokeLinecap="round"
      fill="none"
    />
    <path d="M-5 -20L-6 -27L-2.500 -24L0 -29L2.500 -24L6 -27L5 -20Z" fill="#9b5fc0" />
    <ellipse cx="0" cy="-18" rx="4.8" ry="4.2" fill="#3f8f69" />
  </g>
);

const LAND: Record<
  Season,
  { grass: string; hill: string; low: string; water: string; road: string }
> = {
  spring: { grass: "#6db795", hill: "#7fc6a1", low: "#62aa8a", water: "#8fd3d4", road: "#b8bfae" },
  summer: { grass: "#83bd7c", hill: "#97cb88", low: "#74ae72", water: "#86d2dc", road: "#c6c3a6" },
  autumn: { grass: "#b5ab68", hill: "#c8b873", low: "#a39a5d", water: "#8dbcc0", road: "#b9b09a" },
  winter: { grass: "#8fb0a0", hill: "#a3bfaf", low: "#81a293", water: "#9fc0c8", road: "#aeb5ae" },
  freeze: { grass: "#dcebee", hill: "#eef7f8", low: "#c9dfe4", water: "#b4d4de", road: "#c4cfd2" },
};
const FLAKES = Array.from({ length: 40 }, (_, i) => ({
  x: ((i * 397) % 620) - 310,
  r: 1.6 + (i % 3),
  delay: -((i * 0.73) % 7),
}));

export type Built = {
  farms: number;
  plant: boolean;
  plantOn: boolean;
  battery: boolean;
  homes: number;
  seats: readonly Seat[];
  /** The share of the one at sea, and the battery park */ sea?: boolean;
  park?: boolean;
};

/** Kingsley from above: what's been built, who works there, and what the weather's up to. `wind` is still, light or strong. */
export const World = memo(function World({
  farms,
  plant,
  plantOn,
  battery,
  sea,
  park,
  homes,
  seats,
  season,
  wind,
  flock,
  bare,
  className,
}: Omit<Built, "seats"> & {
  seats: string;
  season: Season;
  wind: 0 | 1 | 2;
  /** Sheep in the road */ flock?: boolean;
  /** Leaves the land to the left empty, for words to go on */ bare?: boolean;
  className?: string;
}) {
  const land = LAND[season];
  const snow = season === "freeze";
  const spin = ["26s", "8s", "3.6s"][wind];
  const rooms = seats.split(" ") as Seat[];
  return (
    <svg viewBox={`${FRAME.x} ${FRAME.y} ${FRAME.w} ${FRAME.h}`} aria-hidden className={className}>
      <rect x="-2400" y="-1400" width="4800" height="3400" fill={land.grass} />
      <path
        d="M-2400 -1400H2400V-250Q900 -205 520 -262Q300 -186 120 -246Q-60 -206 -260 -236Q-700 -300 -2400 -220Z"
        fill={land.water}
      />
      {sea && OFFSHORE.map((t, i) => <AtSea key={t.x} {...t} delay={-i * 1.7} spin={spin} />)}
      <path
        d="M-2400 -220Q-700 -300 -260 -236Q-60 -206 120 -246Q300 -186 520 -262Q900 -205 2400 -250"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.7"
        strokeWidth="5"
      />
      <path
        d="M-420 -30Q-230 -210 -20 -120Q60 -200 260 -170Q420 -140 520 -20Q200 60 -420 -30Z"
        fill={land.hill}
      />
      <path d="M-2400 420Q-300 330 -200 470Q-60 640 500 520L2400 480V2000H-2400Z" fill={land.low} />
      <polygon points={pts([14, 9.4], [60, 9.4], [60, 10.8], [14, 10.8])} fill={land.road} />
      <polygon points={pts([10.2, 14.1], [11.8, 14.1], [11.8, 60], [10.2, 60])} fill={land.road} />
      {FAR.filter((t) => !bare || t.x > t.y).map((t) => (
        <Tree key={`${t.x}${t.y}`} {...t} snow={snow} />
      ))}
      {SHEEP.filter((t) => !bare || t.x > t.y).map((t) => (
        <Sheep key={t.x} {...t} />
      ))}
      {TREES.slice(0, 7).map((t, i) => (
        <Tree key={t.x} {...t} s={0.68 + (i % 3) * 0.12} snow={snow} />
      ))}
      {FARMS.slice(0, farms)
        .flat()
        .map((t, i) => (
          <Turbine key={t.x} {...t} s={0.86 + (i % 3) * 0.07} delay={-i * 1.3} spin={spin} />
        ))}
      {farms > 0 && !bare && <Person {...SKYE} look={L.skye} stand hat="#e3202c" delay={-0.8} />}
      {!snow && THISTLES.slice(0, 7).map((t) => <Thistle key={t.x} {...t} />)}
      <Office seats={rooms} />
      {flock && FLOCK.map((t) => <Sheep key={t.x} {...t} />)}
      {VILLAGE.slice(0, homes).map((v, i) => (
        <g key={v.x}>
          <House
            x={v.x - 1.9}
            y={v.y}
            wall={i % 2 ? "#ffe9c9" : "#ffffff"}
            roof={["#e0623f", "#3f7f9a", "#c98a12"][i % 3]}
          />
          <House x={v.x + 0.3} y={v.y + 0.2} roof={["#3f7f9a", "#e0623f", "#7a5f87"][i % 3]} />
        </g>
      ))}
      {!homes && <Plot x={VILLAGE[1].x - 2.2} y={VILLAGE[1].y} w={4.4} d={2} />}
      <g transform="translate(205 392)">
        {battery ? <Battery /> : <Plot x={0} y={0} w={4} d={3} />}
      </g>
      {park && (
        <g transform="translate(222 488)">
          <Battery />
        </g>
      )}
      {park && (
        <g transform="translate(150 524)">
          <Battery />
        </g>
      )}
      <Pylon {...onMap(122, 392)} />
      <g transform="translate(-30 432)">
        {plant ? <Firehill on={plantOn} /> : <Plot x={0} y={0} w={11} d={8} />}
      </g>
      {TREES.slice(7).map((t, i) => (
        <Tree key={t.x} {...t} s={0.75 + (i % 3) * 0.14} snow={snow} />
      ))}
      {!snow && THISTLES.slice(7).map((t) => <Thistle key={t.x} {...t} />)}
      {snow &&
        FLAKES.map((f) => (
          <circle
            key={f.x}
            className="flake"
            cx={f.x}
            cy={-330}
            r={f.r}
            fill="#ffffff"
            style={{ animationDelay: `${f.delay}s`, "--fall": "1080px" } as React.CSSProperties}
          />
        ))}
    </svg>
  );
});

/** Someone's face, for beside what they're saying. */
export const Portrait = ({ who, className }: { who: Name; className?: string }) => (
  <svg
    viewBox="-13 -44 26 26"
    aria-hidden
    className={cn("shrink-0 rounded-full bg-soft", className)}
  >
    <Person
      x={0}
      y={0}
      look={L[who]}
      stand={who === "mark" || who === "skye"}
      hat={who === "mark" ? "#ffcb2e" : who === "skye" ? "#e3202c" : undefined}
    />
  </svg>
);
