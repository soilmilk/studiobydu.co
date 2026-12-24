"use client";

import { forwardRef, useEffect, useId, useRef } from "react";
import { sound } from "@/lib/sound";
import { HAIR_MASK, HAIR_OUTLINE } from "./hair";

const N = 1254; // the drawing's size in pixels; the SVG works in these units
const MAX_WARP = 28; // how far a strand can be pushed, in drawing pixels (about 3.5 screen px), at full energy
const MAX_SHIFT = 90; // the noise is slid around at most this far (the filter region has this much margin)

function inHair(x: number, y: number) {
  let inside = false;
  for (
    let i = 0, j = HAIR_OUTLINE.length - 1;
    i < HAIR_OUTLINE.length;
    j = i++
  ) {
    const [xi, yi] = HAIR_OUTLINE[i];
    const [xj, yj] = HAIR_OUTLINE[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)
      inside = !inside;
  }
  return inside;
}

/**
 * The line drawing, with hair you can tousle: hover over it or shake the mouse across it and the
 * strands get pushed around, then settle back.
 *
 * The drawing is one flat image, so the hair is moved by warping it: smooth noise displaces each
 * point, scaled by a soft mask of the hair (hair.ts), so the warp fades out before the ear, arm and
 * desk. Moving the pointer over the hair kicks an under-damped spring, harder for faster moves, so
 * when you stop, the hair swings back past rest and sways a few times before it settles; the noise
 * is slid along meanwhile so the locks shift. When everything is still the filter is taken off, so
 * the idle drawing costs nothing. Reduced motion leaves the hair alone.
 *
 * It listens on its parent, so the buttons laid over the drawing don't block it.
 */
const TousleDrawing = forwardRef<
  SVGSVGElement,
  { src: string; alt: string; className?: string }
>(function TousleDrawing({ src, alt, className }, ref) {
  const id = useId().replace(/:/g, "");
  const filterId = `tousle-${id}`;
  const svgRef = useRef<SVGSVGElement | null>(null);
  const imageRef = useRef<SVGImageElement>(null);
  const shiftRef = useRef<SVGFEOffsetElement>(null);
  const warpRef = useRef<SVGFEDisplacementMapElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    const host = svg?.parentElement;
    if (!svg || !host) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

    // The hair moves like a soft spring: strokes kick it, and when they stop it swings back past
    // rest and sways a few times, smaller each time, before settling (an under-damped spring).
    // warp is the signed strength of the push (negative pushes the other way); lean is which way
    // the locks are swept, from the direction of the strokes.
    const OMEGA = 2 * Math.PI * 1.5; // sway frequency, rad/s
    const ZETA = 0.12; // damping: a few visible swings, each smaller, before it settles
    const LEAN_OMEGA = 2 * Math.PI * 1.15;
    let warp = 0;
    let warpV = 0;
    let lean = { x: 0, y: 0 };
    let leanV = { x: 0, y: 0 };
    let energy = 0; // how lively the strands' wiggle is; decays on its own
    let phase = 0;
    let last: { x: number; y: number; t: number } | null = null;
    let wasIn = false;
    let frame = 0;
    let prevT = 0;

    const clampShift = (v: number) =>
      Math.max(-MAX_SHIFT, Math.min(MAX_SHIFT, v));

    const render = (on: boolean) => {
      const img = imageRef.current;
      if (!img) return;
      if (!on) {
        img.removeAttribute("filter");
        return;
      }
      img.setAttribute("filter", `url(#${filterId})`);
      warpRef.current?.setAttribute("scale", (MAX_WARP * warp).toFixed(2));
      const wiggle = Math.min(1, energy + Math.abs(warp));
      shiftRef.current?.setAttribute(
        "dx",
        clampShift(lean.x + 30 * wiggle * Math.sin(phase)).toFixed(1),
      );
      shiftRef.current?.setAttribute(
        "dy",
        clampShift(lean.y + 22 * wiggle * Math.sin(phase * 1.37 + 1)).toFixed(
          1,
        ),
      );
    };

    const step = (h: number) => {
      warpV += (-OMEGA * OMEGA * warp - 2 * ZETA * OMEGA * warpV) * h;
      warp += warpV * h;
      if (Math.abs(warp) > 1) {
        warp = Math.sign(warp);
        warpV = 0;
      }
      for (const k of ["x", "y"] as const) {
        leanV[k] +=
          (-LEAN_OMEGA * LEAN_OMEGA * lean[k] -
            2 * ZETA * LEAN_OMEGA * leanV[k]) *
          h;
        lean[k] = clampShift(lean[k] + leanV[k] * h);
      }
    };

    const tick = (t: number) => {
      const dt = Math.min(64, t - (prevT || t)) / 1000;
      prevT = t;
      for (let left = dt; left > 0; left -= 1 / 120)
        step(Math.min(left, 1 / 120)); // small steps keep the spring stable
      energy *= Math.exp(-dt / 0.6);
      phase += dt * (2.5 + 7 * energy);
      const still =
        Math.abs(warp) < 0.003 &&
        Math.abs(warpV) < 0.02 &&
        Math.hypot(lean.x, lean.y) < 0.5 &&
        Math.hypot(leanV.x, leanV.y) < 1 &&
        energy < 0.004;
      if (still) {
        warp = warpV = energy = 0;
        lean = { x: 0, y: 0 };
        leanV = { x: 0, y: 0 };
        frame = 0;
        prevT = 0;
        render(false);
        return;
      }
      render(true);
      frame = requestAnimationFrame(tick);
    };

    /** A stroke across the hair: amount 0..1, dir which way it pushes (+1 or -1). */
    const stir = (amount: number, dir: number) => {
      energy = Math.min(1, energy + amount);
      warpV += amount * 11 * dir; // a velocity kick of this size swings the spring about amount
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      if (reduce.matches) return;
      const r = svg.getBoundingClientRect();
      const inside = inHair(
        (e.clientX - r.left) / r.width,
        (e.clientY - r.top) / r.height,
      );
      if (!inside) {
        wasIn = false;
        last = null;
        return;
      }
      if (!wasIn) {
        stir(0.3, 1); // just arriving on the hair ruffles it a little
        sound.rustle(0.4);
      }
      wasIn = true;
      if (last) {
        const dx = e.clientX - last.x;
        const dy = e.clientY - last.y;
        const speed = Math.hypot(dx, dy) / Math.max(8, e.timeStamp - last.t); // px per ms
        // every stroke pushes the hair the same way, so ruffling builds it up; let go and it swings
        // back past rest and sways (which way the locks sweep comes from lean, below)
        stir(Math.min(0.35, speed * 0.12), 1);
        if (speed > 0.25) sound.rustle(speed * 0.5);
        // screen pixels to drawing pixels; the locks are swept the way the stroke went
        const s = (N / r.width) * 6;
        leanV = { x: leanV.x - dx * s, y: leanV.y - dy * s };
      }
      last = { x: e.clientX, y: e.clientY, t: e.timeStamp };
    };
    const onLeave = () => {
      wasIn = false;
      last = null;
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") onMove(e); // a tap on the hair, on a touch screen
    };

    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerdown", onDown);
    host.addEventListener("pointerleave", onLeave);
    return () => {
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerdown", onDown);
      host.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(frame);
    };
  }, [filterId]);

  return (
    <svg
      ref={(el) => {
        svgRef.current = el;
        if (typeof ref === "function") ref(el);
        else if (ref) ref.current = el;
      }}
      viewBox={`0 0 ${N} ${N}`}
      role="img"
      aria-label={alt}
      className={className}
    >
      <defs>
        {/* margin around the drawing so sliding the noise never pulls in an empty edge */}
        <filter
          id={filterId}
          filterUnits="userSpaceOnUse"
          x={-MAX_SHIFT - 10}
          y={-MAX_SHIFT - 10}
          width={N + 2 * MAX_SHIFT + 20}
          height={N + 2 * MAX_SHIFT + 20}
          colorInterpolationFilters="sRGB"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.005 0.008"
            numOctaves={1}
            seed={7}
            result="noise"
          />
          <feOffset ref={shiftRef} in="noise" dx={0} dy={0} result="slid" />
          <feColorMatrix
            in="slid"
            type="matrix"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0 1"
            result="opaque"
          />
          <feImage
            href={HAIR_MASK}
            x={0}
            y={0}
            width={N}
            height={N}
            preserveAspectRatio="none"
            result="hair"
          />
          {/* 0.5 + mask * (noise - 0.5): no push outside the hair, the noise's push inside it */}
          <feComposite
            in="opaque"
            in2="hair"
            operator="arithmetic"
            k1={1}
            k2={0}
            k3={-0.5}
            k4={0.5}
            result="map"
          />
          <feDisplacementMap
            ref={warpRef}
            in="SourceGraphic"
            in2="map"
            scale={0}
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
      <image ref={imageRef} href={src} width={N} height={N} />
    </svg>
  );
});

export default TousleDrawing;
