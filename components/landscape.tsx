import type { Weather } from "@/lib/tasks";

const SKIES: Record<
  Weather,
  {
    top: string;
    low: string;
    sun: string;
    far: string;
    mid: string;
    near: string;
    water: string;
    spin: string;
  }
> = {
  calm: {
    top: "#6fc2c4",
    low: "#ffe6b3",
    sun: "#fff6d6",
    far: "#7bb9b3",
    mid: "#3a8f90",
    near: "#17636a",
    water: "#a9ded4",
    spin: "11s",
  },
  windy: {
    top: "#5b93ab",
    low: "#dfeae4",
    sun: "#f7f4e4",
    far: "#7fa9b0",
    mid: "#3d7f88",
    near: "#17565e",
    water: "#a5cdd1",
    spin: "3.5s",
  },
  snow: {
    top: "#8fb0c4",
    low: "#eef6f8",
    sun: "#ffffff",
    far: "#c5dae2",
    mid: "#8db3bf",
    near: "#3d7480",
    water: "#c4dde4",
    spin: "7s",
  },
  still: {
    top: "#e0a45c",
    low: "#ffe9bd",
    sun: "#fffbe6",
    far: "#c9a878",
    mid: "#7f8f73",
    near: "#2f665f",
    water: "#f3d6a0",
    spin: "0s",
  },
  dusk: {
    top: "#33416f",
    low: "#ff9d6e",
    sun: "#ffdf9e",
    far: "#7a5f87",
    mid: "#3f4a72",
    near: "#17394f",
    water: "#e08a77",
    spin: "9s",
  },
};

function Turbine({
  x,
  y,
  size,
  spin,
  delay,
}: {
  x: number;
  y: number;
  size: number;
  spin: string;
  delay: string;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <path d="M-3.2 0L-1.7 -128L1.7 -128L3.2 0Z" fill="#ffffff" />
      <path d="M0.4 0L0.4 -128L1.7 -128L3.2 0Z" fill="#c9dcdd" />
      <g transform="translate(0 -128)">
        {/* The ring keeps the blades' box centred on the hub, so they turn about it */}
        <g
          className="blades"
          style={
            {
              "--spin": spin,
              animationDelay: delay,
              ...(spin === "0s" && { animation: "none" }),
            } as React.CSSProperties
          }
        >
          <circle r="66" fill="none" />
          {[0, 120, 240].map((a) => (
            <path
              key={a}
              d="M-2 0C-5 -14 -3 -40 0 -66C2 -40 2.6 -14 2 0Z"
              fill="#ffffff"
              transform={`rotate(${a})`}
            />
          ))}
        </g>
        <circle r="4" fill="#e9f3f2" />
      </g>
    </g>
  );
}

function Pylon({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <g
      transform={`translate(${x} ${y}) scale(${size})`}
      stroke="#ff5a36"
      strokeWidth="3.4"
      fill="none"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d="M-25 0L-8 -92L-6 -168L0 -182L6 -168L8 -92L25 0" />
      <path
        d="M-25 0L15 -50L-8 -92L7 -130L-6 -168M25 0L-15 -50L8 -92L-7 -130L6 -168"
        strokeWidth="2"
      />
      <path
        d="M-36 -152L-6 -160L6 -160L36 -152M-46 -122L-7 -132L7 -132L46 -122M-36 -92L-8 -100L8 -100L36 -92"
        strokeWidth="2.6"
      />
    </g>
  );
}

const FLAKES = Array.from({ length: 36 }, (_, i) => ({
  x: (i * 397) % 1440,
  r: 2 + (i % 3),
  delay: -((i * 0.73) % 7),
}));

/** The view from the office: hills, a dam, turbines that turn as fast as the wind, and the line south. */
export function Landscape({ weather, className }: { weather: Weather; className?: string }) {
  const s = SKIES[weather];
  const sky = `sky-${weather}`;
  const snow = weather === "snow";
  return (
    <svg
      viewBox="0 0 1440 560"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden
      className={className}
    >
      <defs>
        <linearGradient id={sky} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={s.top} />
          <stop offset="0.72" stopColor={s.low} />
        </linearGradient>
      </defs>
      <rect width="1440" height="560" fill={`url(#${sky})`} />
      <circle cx="930" cy="205" r="62" fill={s.sun} />
      {weather !== "still" && (
        <g fill="#ffffff" opacity="0.55">
          <path
            transform="translate(580 -10)"
            d="M150 120h210a22 22 0 0 0 0-44h-26a40 40 0 0 0-76-8a30 30 0 0 0-54 12h-54a20 20 0 0 0 0 40Z"
          />
          <path d="M1130 92h170a18 18 0 0 0 0-36h-22a34 34 0 0 0-64-6a24 24 0 0 0-42 10h-42a16 16 0 0 0 0 32Z" />
        </g>
      )}
      <path
        d="M0 330C120 250 210 215 300 262C380 180 470 150 560 232C660 190 720 250 800 275C900 215 1010 190 1100 256C1190 200 1310 180 1440 262V560H0Z"
        fill={s.far}
      />
      {snow && (
        <path
          d="M470 171C500 164 530 190 560 232C530 214 512 224 496 206C480 220 458 206 432 214C446 194 456 180 470 171ZM250 240C270 236 290 254 300 262C312 248 326 234 340 224C330 250 316 262 300 274C284 270 262 262 230 262Z"
          fill="#ffffff"
        />
      )}
      <path
        d="M0 402C140 322 260 352 380 366C500 300 640 318 760 372C900 330 1040 322 1160 368C1260 330 1360 336 1440 360V560H0Z"
        fill={s.mid}
      />
      <Turbine x={96} y={372} size={0.8} spin={s.spin} delay="-1s" />
      <Turbine x={1010} y={340} size={0.7} spin={s.spin} delay="-2s" />
      <Turbine x={1105} y={352} size={0.9} spin={s.spin} delay="-0.4s" />
      <Turbine x={1225} y={350} size={0.66} spin={s.spin} delay="-4.1s" />
      {/* The dam: loch behind, wall, and three spillways */}
      <path d="M498 404H862L842 436H520Z" fill={s.water} />
      <path d="M488 420C600 404 760 404 872 420L846 520H514Z" fill="#f4f1e4" />
      <path d="M680 409C750 409 820 413 872 420L846 520H680Z" fill="#d5d9cd" />
      <path d="M488 420C600 404 760 404 872 420V430C760 414 600 414 488 430Z" fill="#ffffff" />
      {[590, 670, 750].map((x) => (
        <path key={x} d={`M${x} 432H${x + 22}L${x + 26} 520H${x - 4}Z`} fill={s.water} />
      ))}
      <path
        d="M0 470C160 420 330 440 500 500C640 530 760 528 880 500C1060 440 1260 420 1440 462V560H0Z"
        fill={s.near}
      />
      {snow && (
        <path
          d="M0 470C160 420 330 440 500 500C330 452 160 436 0 486ZM880 500C1060 440 1260 420 1440 462V476C1260 436 1060 454 880 500Z"
          fill="#ffffff"
        />
      )}
      <g fill="none" stroke="#0b2f35" strokeWidth="1.6" opacity="0.75">
        <path d="M0 250Q180 340 372 318Q640 420 905 400Q1180 420 1440 300M0 285Q180 368 382 343Q640 440 910 420Q1180 445 1440 340" />
      </g>
      <Pylon x={420} y={505} size={1.15} />
      <Pylon x={940} y={502} size={0.68} />
      {snow &&
        FLAKES.map((f) => (
          <circle
            key={f.x}
            className="flake"
            cx={f.x}
            cy="0"
            r={f.r}
            fill="#ffffff"
            style={{ animationDelay: `${f.delay}s` }}
          />
        ))}
    </svg>
  );
}
