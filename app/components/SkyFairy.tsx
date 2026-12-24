"use client";

import { useReducedMotion } from "framer-motion";
import { useEffect, useId, useRef } from "react";
import { sound } from "@/lib/sound";

// Where on the boy's hair it can land, as fractions of the drawing: points along the top of the hair.
const HAIR_TOP: [number, number][] = [
  [0.32, 0.122],
  [0.4, 0.035],
  [0.48, 0.013],
  [0.56, 0.011],
  [0.64, 0.012],
  [0.72, 0.035],
];

type Pt = { x: number; y: number };
type Box = { x0: number; x1: number; y0: number; y1: number };

const rand = (a: number, b: number) => a + Math.random() * (b - a);

// A glowing fairy, drawn for this page: a small body with a bright core, pale see-through wings and
// a halo, seen from the front. The wings flutter by squashing towards the body about the shoulder
// (the .fairy-wing keyframes in app/globals.css); the left pair is the right pair mirrored, so the
// same origin is its own shoulder.
const WISP_WINGS = [
  "M19,19.5 C15.5,13 9.5,9.4 7.4,12 C5.4,14.6 9.6,19.4 19,20.6",
  "M19,21.4 C15.2,23 12,26.4 13,28.4 C14,30.2 17.4,27 19.2,22.6",
];

function WispFairy({ id }: { id: string }) {
  const wings = (
    <g className="fairy-wing" style={{ transformOrigin: "20px 20px" }}>
      {WISP_WINGS.map((d, i) => (
        <path
          key={i}
          d={d}
          className="fill-sky-200 stroke-sky-300 dark:fill-sky-100 dark:stroke-sky-200"
          fillOpacity={i ? 0.6 : 0.75}
          strokeWidth={0.6}
        />
      ))}
    </g>
  );
  return (
    <svg
      viewBox="0 0 40 40"
      width={26}
      height={26}
      className="overflow-visible"
      aria-hidden
    >
      <defs>
        <radialGradient id={`${id}-halo`}>
          <stop
            offset="0"
            className="[stop-color:#38bdf8] dark:[stop-color:#7dd3fc]"
            stopOpacity="0.5"
          />
          <stop offset="1" stopColor="#38bdf8" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-core`} cx="0.42" cy="0.38" r="0.7">
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.45" stopColor="#a5f3fc" />
          <stop
            offset="1"
            className="[stop-color:#0ea5e9] dark:[stop-color:#38bdf8]"
          />
        </radialGradient>
      </defs>
      <circle cx="20" cy="21" r="17" fill={`url(#${id}-halo)`} />
      {wings}
      <g transform="matrix(-1 0 0 1 40 0)">{wings}</g>
      <ellipse cx="20" cy="21.5" rx="3.6" ry="5" fill={`url(#${id}-core)`} />
      <circle cx="20" cy="15" r="2.4" fill={`url(#${id}-core)`} />
    </svg>
  );
}

const FEET: Pt = { x: 13, y: 17.6 }; // the point, in px from the sprite's top left, that rests on a perch
const SPEED = 130; // top cruising speed, px/s
const DARTS: [number, number] = [0.12, 0.5]; // seconds between sudden darts
const FIRST_AT = 2; // seconds after load before it first appears

/**
 * A fairy that lives in the space above the header. It wanders there erratically, drifting and
 * darting with a faint trail of sparkles; now and then it lands on the top of the name or on the
 * boy's hair, rests a few seconds and takes off again; and sometimes it vanishes in a puff of
 * sparkles and turns up somewhere else.
 *
 * Perches are elements marked data-perch: "text" (it lands along the top of the text) or "hair"
 * (the points in HAIR_TOP, on the drawing). Its sky is the area above the element marked
 * data-fairy-sky, a little wider than it. All of the motion runs in one requestAnimationFrame loop
 * that sets transforms directly, so React never re-renders while it flies. Decorative: hidden from
 * screen readers and absent with reduced motion. The only thing that takes the pointer is the wisp
 * itself: pressing it pops it (burst()), and it comes back 6.5 seconds later.
 */
export default function SkyFairy() {
  const reduced = useReducedMotion();
  const layer = useRef<HTMLDivElement>(null);
  const sprite = useRef<HTMLDivElement>(null);
  const id = useId().replace(/:/g, "");

  useEffect(() => {
    if (reduced) return;
    const root = layer.current;
    const el = sprite.current;
    if (!root || !el) return;

    const local = (r: DOMRect) => {
      const o = root.getBoundingClientRect();
      return {
        left: r.left - o.left,
        top: r.top - o.top,
        right: r.right - o.left,
        bottom: r.bottom - o.top,
        width: r.width,
        height: r.height,
      };
    };

    const sky = (): Box => {
      const w = root.clientWidth;
      const head = root.parentElement?.querySelector("[data-fairy-sky]");
      if (!head) return { x0: 12, x1: w - 12, y0: 14, y1: 90 };
      const r = local(head.getBoundingClientRect());
      return {
        x0: Math.max(12, r.left - 40),
        x1: Math.min(w - 12, r.right + 40),
        y0: 14,
        y1: r.top + 16,
      };
    };

    const perches = (): Pt[] => {
      const out: Pt[] = [];
      root.parentElement
        ?.querySelectorAll<HTMLElement>("[data-perch]")
        .forEach((p) => {
          if (p.dataset.perch === "hair") {
            const r = local(p.getBoundingClientRect());
            for (const [fx, fy] of HAIR_TOP)
              out.push({ x: r.left + fx * r.width, y: r.top + fy * r.height });
          } else {
            const range = document.createRange();
            range.selectNodeContents(p);
            const r = local(range.getBoundingClientRect());
            const size = parseFloat(getComputedStyle(p).fontSize) || 16;
            // the top of the letters sits a little below the top of the text box
            for (let i = 0; i < 5; i++)
              out.push({
                x: rand(r.left + 6, r.right - 6),
                y: r.top + size * 0.16,
              });
          }
        });
      return out;
    };

    const somewhere = (b: Box): Pt => ({
      x: rand(b.x0, b.x1),
      y: rand(b.y0, b.y1),
    });

    type Mode = "fly" | "perch" | "vanish" | "hidden";
    let box = sky();
    let p: Pt = somewhere(box);
    let v: Pt = { x: 0, y: 0 };
    let target: Pt & { perch?: boolean } = somewhere(box);
    let aimed = 0; // when the current target was picked; a target not reached in 8s is given up
    let mode: Mode = "hidden";
    let until = performance.now() / 1000 + FIRST_AT; // first appearance a moment after load
    let nextDart = 0;
    let nextSpark = 0;
    let tilt = 0;
    let prev = 0;
    let frame = 0;
    const phase = { x: rand(0, 6), y: rand(0, 6) };

    const spark = (at: Pt, spread = 0) => {
      if (root.childElementCount > 40) return;
      const s = document.createElement("span");
      s.className = "fairy-spark";
      s.style.left = `${at.x + rand(-spread, spread)}px`;
      s.style.top = `${at.y + rand(-spread, spread)}px`;
      s.addEventListener("animationend", () => s.remove());
      root.appendChild(s);
    };

    const show = (on: boolean) => {
      el.style.opacity = on ? "1" : "0";
      el.dataset.gone = on ? "" : "1";
    };

    // Clicking it: it pops in a burst of sparks, stars and a shockwave ring, and comes back 6.5s later.
    const burst = (at: Pt) => {
      const add = (cls: string, style: Record<string, string>) => {
        const b = document.createElement("span");
        b.className = cls;
        for (const [k, val] of Object.entries(style))
          b.style.setProperty(k, val);
        b.style.left = `${at.x}px`;
        b.style.top = `${at.y}px`;
        b.addEventListener("animationend", () => b.remove());
        root.appendChild(b);
      };
      add("fairy-flash", {});
      add("fairy-ring", {});
      add("fairy-ring fairy-ring-late", {});
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * Math.PI * 2 + rand(-0.12, 0.12);
        const d = rand(22, 85);
        const size = rand(2, 5);
        add("fairy-burst", {
          "--dx": `${(Math.cos(a) * d).toFixed(1)}px`,
          "--dy": `${(Math.sin(a) * d).toFixed(1)}px`,
          "--t": `${rand(0.65, 1.35).toFixed(2)}s`,
          width: `${size.toFixed(1)}px`,
          height: `${size.toFixed(1)}px`,
          "animation-delay": `${rand(0, 0.12).toFixed(2)}s`,
        });
      }
      for (let i = 0; i < 7; i++) {
        const a = rand(0, Math.PI * 2);
        const d = rand(14, 46);
        add("fairy-star", {
          "--dx": `${(Math.cos(a) * d).toFixed(1)}px`,
          "--dy": `${(Math.sin(a) * d).toFixed(1)}px`,
          "--r": `${rand(-120, 120).toFixed(0)}deg`,
          "--s": rand(0.7, 1.4).toFixed(2),
          "animation-delay": `${rand(0.02, 0.25).toFixed(2)}s`,
        });
      }
    };

    // where it is across the screen, for its sounds: -1 at the left edge, 1 at the right
    const pan = () => {
      const o = root.getBoundingClientRect();
      return Math.max(
        -1,
        Math.min(1, ((o.left + p.x) / window.innerWidth) * 2 - 1),
      );
    };
    let nextChime = 0;

    const pop = (e: PointerEvent) => {
      if (mode !== "fly" && mode !== "perch") return;
      e.preventDefault();
      burst({ x: p.x, y: p.y - FEET.y * 0.45 });
      sound.pop(pan());
      el.dataset.pop = "1";
      el.dataset.perched = "";
      show(false);
      mode = "hidden";
      until = performance.now() / 1000 + 6.5;
    };

    const choose = (now: number) => {
      const r = Math.random();
      const spots = perches();
      aimed = now;
      if (r < 0.3 && spots.length) {
        target = {
          ...spots[Math.floor(Math.random() * spots.length)],
          perch: true,
        };
      } else if (r < 0.4) {
        mode = "vanish";
        until = now + 0.5;
        show(false);
        for (let i = 0; i < 7; i++) spark({ x: p.x, y: p.y - FEET.y / 2 }, 9);
      } else {
        target = somewhere(box);
      }
    };

    const tick = (ms: number) => {
      const now = ms / 1000;
      const dt = Math.min(0.05, now - (prev || now));
      prev = now;

      if (mode === "hidden" && now >= until) {
        box = sky();
        p = somewhere(box);
        v = { x: rand(-30, 30), y: rand(-20, 20) };
        target = somewhere(box);
        aimed = now;
        mode = "fly";
        el.dataset.pop = "";
        show(true);
        sound.appear(pan());
        for (let i = 0; i < 6; i++) spark({ x: p.x, y: p.y - FEET.y / 2 }, 8);
      } else if (mode === "vanish" && now >= until) {
        mode = "hidden";
        until = now + rand(3, 9);
      } else if (mode === "perch" && now >= until) {
        mode = "fly";
        el.dataset.perched = "";
        v = { x: rand(-50, 50), y: rand(-80, -50) }; // a hop up and away
        target = somewhere(box);
        aimed = now;
      } else if (mode === "fly") {
        const dx = target.x - p.x;
        const dy = target.y - p.y;
        const dist = Math.hypot(dx, dy);
        // steer for the target, slowing on approach...
        const speed = Math.min(SPEED, dist * (target.perch ? 2.6 : 1.8));
        const want =
          dist > 0.01
            ? { x: (dx / dist) * speed, y: (dy / dist) * speed }
            : { x: 0, y: 0 };
        const k = Math.min(1, 2.4 * dt);
        v = { x: v.x + (want.x - v.x) * k, y: v.y + (want.y - v.y) * k };
        // ...but wander and dart, so it never flies straight
        if (!target.perch || dist > 30) {
          v.x += Math.sin(now * 3.1 + phase.x) * 70 * dt;
          v.y += Math.cos(now * 4.3 + phase.y) * 70 * dt;
          if (now >= nextDart) {
            const a = rand(0, Math.PI * 2);
            const f = rand(35, 90);
            v = { x: v.x + Math.cos(a) * f, y: v.y + Math.sin(a) * f * 0.7 };
            nextDart = now + rand(DARTS[0], DARTS[1]);
          }
        }
        p = { x: p.x + v.x * dt, y: p.y + v.y * dt };
        // stay in the sky, except on the way down to a perch
        if (!target.perch) {
          if (p.x < box.x0 || p.x > box.x1) v.x = -v.x * 0.6;
          if (p.y < box.y0 || p.y > box.y1) v.y = -v.y * 0.6;
          p = {
            x: Math.min(box.x1, Math.max(box.x0, p.x)),
            y: Math.min(box.y1, Math.max(box.y0, p.y)),
          };
        }
        if (now >= nextChime) {
          if (nextChime) sound.twinkle(pan());
          nextChime = now + rand(2.5, 6);
        }
        if (now >= nextSpark) {
          spark({ x: p.x + rand(-3, 3), y: p.y - FEET.y * 0.45 });
          nextSpark = now + rand(0.06, 0.14);
        }
        if (now - aimed > 8) choose(now);
        else if (dist < (target.perch ? 1.5 : 6)) {
          if (target.perch) {
            p = { x: target.x, y: target.y };
            v = { x: 0, y: 0 };
            mode = "perch";
            el.dataset.perched = "1";
            sound.land(pan());
            until = now + rand(1.8, 5);
          } else choose(now);
        }
      }

      const flying = mode === "fly";
      tilt +=
        ((flying ? Math.max(-16, Math.min(16, v.x * 0.14)) : 0) - tilt) *
        Math.min(1, 6 * dt);
      const bob = flying ? Math.sin(now * 5.2) * 1.6 : 0;
      el.style.transform = `translate3d(${(p.x - FEET.x).toFixed(1)}px, ${(p.y - FEET.y + bob).toFixed(1)}px, 0) rotate(${tilt.toFixed(1)}deg)`;
      frame = requestAnimationFrame(tick);
    };

    show(false);
    const onResize = () => {
      box = sky();
      if (mode === "perch") mode = "fly"; // its perch may have moved: fly off rather than float
    };
    window.addEventListener("resize", onResize);
    // on press rather than click: it can dart out from under the pointer before the click completes
    el.addEventListener("pointerdown", pop);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", onResize);
      el.removeEventListener("pointerdown", pop);
    };
  }, [reduced]);

  if (reduced) return null;

  return (
    <div
      ref={layer}
      aria-hidden
      className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
    >
      <div
        ref={sprite}
        className="fairy pointer-events-auto absolute left-0 top-0 cursor-pointer"
        style={{ opacity: 0, transformOrigin: `${FEET.x}px ${FEET.y}px` }}
      >
        {/* a bigger, invisible target than the wisp itself, which is small and never still */}
        <span className="absolute -inset-3 rounded-full" />
        <WispFairy id={id} />
      </div>
    </div>
  );
}
