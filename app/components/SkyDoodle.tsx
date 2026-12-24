"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

// A doodle of a flying creature, facing right: a soft body, a curl of a tail and two simple wings,
// with no eye or beak, so it could be a bird, a bat or something else. The wings are separate
// so they can beat: seen from the side, a wingbeat is the wing squashing edge-on and swinging below
// the body, which is what the .doodle-wing keyframes in app/globals.css do (a scaleY about the
// shoulder). Body and wings are filled with the page colour, so the far wing hides behind the body.
const BODY =
  "M44,53 C50,46.4 70,43.4 86,44 C95,44.6 101,47.4 101,51 C101,54.6 95,57.4 86,58 C70,59 52,58.4 44,53 " +
  "C38,53.6 33.4,52.4 30.4,49.4 C28.8,47.8 29.8,45.6 31.8,46.6";
const WING =
  "M73,48 C71.6,35 64,21 49,9.5 C47.4,17 48.6,23 52.4,27.6 C48.6,29.8 48.4,34.2 52,37.2 " +
  "C49.6,40.4 51.4,44.6 56,46.2 C57.8,49.6 61.6,51.4 66,51";

const SPEED = 55; // px per second across the screen: slow, so it glides rather than darts
const WIDTH = 80; // the doodle's largest on-screen width, for working out where off-screen is

function Doodle() {
  return (
    <svg
      viewBox="24 0 80 86"
      className="doodle h-auto w-16 overflow-visible text-neutral-800 sm:w-20 dark:text-neutral-200"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g className="doodle-wing doodle-wing-far">
        <path d={WING} className="fill-white dark:fill-black" />
      </g>
      <path d={BODY} className="fill-white dark:fill-black" />
      <g className="doodle-wing doodle-wing-near">
        <path d={WING} className="fill-white dark:fill-black" />
      </g>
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
