"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

// A doodle of a flying creature, seen from the front the way birds are scribbled in a sky: two wavy
// wings with a curl at each tip and a scalloped trailing edge, and a little squiggle of a body. No
// eye or beak, so it could be anything that flies. Each wing beats by rotating about its shoulder
// (the .doodle-wing keyframes in app/globals.css); the left one is the right one mirrored.
const BODY =
  "M60,24 C63,24.6 64,28.2 62.6,32 C61.6,35 61,38 62.4,41.2 C59.8,39.8 58.2,36.2 58.4,32.4 " +
  "C58.6,28.2 57.6,24.6 60,24 C59,21.6 60.6,19.8 62.2,21.4";
const WING =
  "M63,28.6 C70,20.4 78,17.4 86,20.2 C94,23 102,16.2 110,14.2 C113.6,13.2 115.2,16 112.8,17.6 " +
  "C110.8,19 108.6,16.8 110.4,15.6 M112.6,17.8 C108.6,22 103.4,22.8 99.2,22.2 C97.2,25.8 93.2,26.6 89.8,25.2 " +
  "C87.6,28.8 83.2,29.6 79.8,27.8 C77,31.2 71.6,31.8 63.2,31.2";

const SPEED = 55; // px per second across the screen: slow, so it glides rather than darts
const WIDTH = 80; // the doodle's largest on-screen width, for working out where off-screen is

function Doodle() {
  return (
    <svg
      viewBox="0 -14 120 92"
      className="doodle h-auto w-16 overflow-visible text-neutral-800 sm:w-20 dark:text-neutral-200"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.3}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={WING} className="doodle-wing" />
      <g transform="matrix(-1 0 0 1 120 0)">
        <path d={WING} className="doodle-wing" />
      </g>
      <path d={BODY} />
    </svg>
  );
}

type Flight = { n: number; dir: 1 | -1; from: number; to: number; duration: number; top: number };

/**
 * A doodled creature that flies back and forth across the top of the page, above the header: it fades in at
 * one edge, flaps and glides across, fades out at the other, and comes back the other way a while
 * later. Decorative, so it's hidden from screen readers and ignores the pointer. Off entirely for
 * reduced motion.
 */
export default function SkyDoodle() {
  const reduced = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const [flight, setFlight] = useState<Flight | null>(null);
  const next = useRef<{ n: number; dir: 1 | -1 }>({ n: 0, dir: 1 });

  const launch = (delay: number) => {
    const t = window.setTimeout(() => {
      const w = box.current?.clientWidth ?? window.innerWidth;
      const { n, dir } = next.current;
      const left = -WIDTH - 20;
      const right = w + 20;
      setFlight({
        n,
        dir,
        from: dir === 1 ? left : right,
        to: dir === 1 ? right : left,
        duration: (w + WIDTH + 40) / SPEED,
        top: 6 + Math.random() * 14,
      });
      next.current = { n: n + 1, dir: dir === 1 ? -1 : 1 };
    }, delay);
    return () => window.clearTimeout(t);
  };

  useEffect(() => {
    if (reduced) return;
    return launch(2500);
  }, [reduced]); // eslint-disable-line react-hooks/exhaustive-deps

  if (reduced) return null;

  return (
    <div ref={box} aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-24 overflow-hidden">
      {flight && (
        <motion.div
          key={flight.n}
          className="absolute left-0"
          style={{ top: flight.top }}
          initial={{ x: flight.from, y: 0, opacity: 0 }}
          animate={{ x: flight.to, y: [0, -8, 5, -6, 3, 0], opacity: [0, 1, 1, 0] }}
          transition={{
            x: { duration: flight.duration, ease: "linear" },
            y: { duration: flight.duration, ease: "easeInOut" },
            opacity: { duration: flight.duration, times: [0, 0.12, 0.85, 1], ease: "easeInOut" },
          }}
          onAnimationComplete={() => {
            setFlight(null);
            launch(6000 + Math.random() * 8000);
          }}
        >
          <div style={{ transform: `scaleX(${flight.dir})` }}>
            <Doodle />
          </div>
        </motion.div>
      )}
    </div>
  );
}
