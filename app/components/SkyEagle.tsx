"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

// A one-line eagle, facing right, drawn for this page. The wings are separate so they can beat:
// seen from the side, a wingbeat is the wing squashing edge-on and swinging below the body, which
// is what the .eagle-wing keyframes in app/globals.css do (a scaleY about the shoulder).
// Body and wings are filled with the page colour, so the far wing hides behind the body.
const BODY =
  "M48,52 C58,47 72,44 84,44 C88,40.5 93,39 97.5,39.6 C101.5,40.2 104.4,42 105.4,44.8 C105.8,46.3 104.8,47.6 103.4,47.2 " +
  "C103.4,46 102.6,45.4 101.4,45.6 C99.4,46.2 97.4,47.6 95.8,49.6 C92.6,55 86.4,59.6 78,61.6 C68,63.8 58,62.4 50,59.4 " +
  "C44,61.4 37,64 30,65.6 C31.6,62 31.8,58 29.6,51.2 C36,51 42.6,51.4 48,52";
const WING =
  "M74,47 C74,36 70,26 63,18 C57,11 48,6 38,3.5 C41,6 43,8 43.5,10 C40.5,9.2 37,9.4 34,10.6 C37.6,12 41,14 42.6,16.4 " +
  "C39.6,16 36.2,16.8 33.6,18.4 C37.2,19.6 40.4,21.6 42.2,24 C39.8,24.6 37.2,26 35.6,28 C39.4,28 43,29 45.6,30.8 " +
  "C46.4,33.6 48.4,35.4 51.2,36 C51.8,39 54,41.2 56.8,41.8 C57.6,45 59.8,47.6 62.6,48.6";

const SPEED = 55; // px per second across the screen: slow, so it glides rather than darts
const WIDTH = 80; // the bird's largest on-screen width, for working out where off-screen is

function Eagle() {
  return (
    <svg
      viewBox="26 0 84 86"
      className="eagle h-auto w-16 overflow-visible text-neutral-800 sm:w-20 dark:text-neutral-200"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g className="eagle-wing eagle-wing-far">
        <path d={WING} className="fill-white dark:fill-black" />
      </g>
      <path d={BODY} className="fill-white dark:fill-black" />
      <circle cx="98.6" cy="42.6" r="0.9" fill="currentColor" stroke="none" />
      <g className="eagle-wing eagle-wing-near">
        <path d={WING} className="fill-white dark:fill-black" />
      </g>
    </svg>
  );
}

type Flight = { n: number; dir: 1 | -1; from: number; to: number; duration: number; top: number };

/**
 * An eagle that flies back and forth across the top of the page, above the header: it fades in at
 * one edge, flaps and glides across, fades out at the other, and comes back the other way a while
 * later. Decorative, so it's hidden from screen readers and ignores the pointer. Off entirely for
 * reduced motion.
 */
export default function SkyEagle() {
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
            <Eagle />
          </div>
        </motion.div>
      )}
    </div>
  );
}
