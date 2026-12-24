"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

// The ink bottle in the drawing, as fractions of the image: its box, and the nozzle the ink
// pours from. Measured from public/media/boy-outline.png (1254 x 1254).
const BOTTLE = { x: 0.173, y: 0.881, w: 0.176, h: 0.081 };
const NOZZLE = { x: 0.335, y: 0.9 };

const POINTS = 72; // vertices of the ink blot's outline
const FRAMES = 14;

/** A wobbly blot growing from (cx, cy) until it covers the viewport. Each keyframe is a polygon
 *  with the same number of points, so the browser can tween between them; the wobble shifts a
 *  little each frame so the edge creeps like liquid instead of growing as a clean circle. */
function blot(cx: number, cy: number) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const far = Math.max(Math.hypot(cx, cy), Math.hypot(vw - cx, cy), Math.hypot(cx, vh - cy), Math.hypot(vw - cx, vh - cy));
  const R = far / 0.72; // the deepest dent in the edge still reaches past the farthest corner
  const frames: string[] = [];
  for (let k = 0; k <= FRAMES; k++) {
    const t = k / FRAMES;
    const r = R * t;
    const pts: string[] = [];
    for (let p = 0; p < POINTS; p++) {
      const a = (p / POINTS) * Math.PI * 2;
      const wobble =
        0.14 * Math.sin(3 * a + 1.3 + t * 2.2) + 0.09 * Math.sin(5 * a + 0.4 - t * 3.1) + 0.05 * Math.sin(11 * a + 2.1 + t * 4);
      const rr = Math.max(0, r * (1 + wobble));
      pts.push(`${(cx + rr * Math.cos(a)).toFixed(1)}px ${(cy + rr * Math.sin(a)).toFixed(1)}px`);
    }
    frames.push(`polygon(${pts.join(",")})`);
  }
  return frames;
}

/** Clicking the ink bottle switches light and dark mode: ink spreads out from the bottle into the
 *  dark page, and is sucked back into it on the way to light. */
export default function InkBottle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const dark = mounted && resolvedTheme === "dark";

  const toggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    const next = resolvedTheme === "dark" ? "light" : "dark";
    const html = document.documentElement;
    // Set the class by hand so the new look is in place when the browser takes its snapshot;
    // next-themes applies the same class (and saves the choice) when it re-renders.
    const apply = () => {
      setTheme(next);
      html.classList.remove("light", "dark");
      html.classList.add(next);
      html.style.colorScheme = next;
    };

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || reduced) return apply();

    // The nozzle, in viewport pixels.
    const img = e.currentTarget.parentElement!.getBoundingClientRect();
    const frames = blot(img.left + NOZZLE.x * img.width, img.top + NOZZLE.y * img.height);
    const spreading = next === "dark";

    html.dataset.ink = spreading ? "out" : "in";
    const vt = document.startViewTransition(apply);
    vt.ready.then(() => {
      html.animate(
        { clipPath: spreading ? frames : [...frames].reverse() },
        spreading
          ? { duration: 1100, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)", pseudoElement: "::view-transition-new(root)" }
          : { duration: 850, easing: "cubic-bezier(0.6, 0, 0.8, 0.3)", pseudoElement: "::view-transition-old(root)" },
      );
    });
    vt.finished.finally(() => delete html.dataset.ink);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title={dark ? "light mode" : "dark mode"}
      className="absolute cursor-pointer rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500"
      // a little larger than the bottle, so it's easy to hit
      style={{
        left: `${(BOTTLE.x - 0.02) * 100}%`,
        top: `${(BOTTLE.y - 0.03) * 100}%`,
        width: `${(BOTTLE.w + 0.04) * 100}%`,
        height: `${(BOTTLE.h + 0.06) * 100}%`,
      }}
    />
  );
}
