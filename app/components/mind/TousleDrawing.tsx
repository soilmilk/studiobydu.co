"use client";

import { forwardRef, useEffect, useId, useRef } from "react";
import { HAIR_MASK, HAIR_OUTLINE } from "./hair";

const N = 1254; // the drawing's size in pixels; the SVG works in these units
const MAX_WARP = 20; // how far a strand can be pushed, in drawing pixels (about 2.5 screen px), at full energy
const MAX_SHIFT = 90; // the noise is slid around at most this far (the filter region has this much margin)

function inHair(x: number, y: number) {
  let inside = false;
  for (let i = 0, j = HAIR_OUTLINE.length - 1; i < HAIR_OUTLINE.length; j = i++) {
    const [xi, yi] = HAIR_OUTLINE[i];
    const [xj, yj] = HAIR_OUTLINE[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/**
 * The line drawing, with hair you can tousle: hover over it or shake the mouse across it and the
 * strands get pushed around, then settle back.
 *
 * The drawing is one flat image, so the hair is moved by warping it: smooth noise displaces each
 * point, scaled by a soft mask of the hair (hair.ts), so the warp fades out before the ear, arm and
 * desk. Moving the pointer over the hair adds energy, more for faster moves; the energy decays, and
 * while there is any, the noise is slid along so the locks sway. When everything is still the filter
 * is taken off, so the idle drawing costs nothing. Reduced motion leaves the hair alone.
 *
 * It listens on its parent, so the buttons laid over the drawing don't block it.
 */
const TousleDrawing = forwardRef<SVGSVGElement, { src: string; alt: string; className?: string }>(
  function TousleDrawing({ src, alt, className }, ref) {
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

      let energy = 0;
      let phase = 0;
      let push = { x: 0, y: 0 }; // the last strokes' direction, so the hair leans the way you brushed it
      let last: { x: number; y: number; t: number } | null = null;
      let wasIn = false;
      let frame = 0;
      let prevT = 0;

      const render = (on: boolean) => {
        const img = imageRef.current;
        if (!img) return;
        if (!on) {
          img.removeAttribute("filter");
          return;
        }
        const clamp = (v: number) => Math.max(-MAX_SHIFT, Math.min(MAX_SHIFT, v));
        img.setAttribute("filter", `url(#${filterId})`);
        warpRef.current?.setAttribute("scale", (MAX_WARP * energy).toFixed(2));
        shiftRef.current?.setAttribute("dx", clamp(45 * Math.sin(phase) + push.x).toFixed(1));
        shiftRef.current?.setAttribute("dy", clamp(32 * Math.sin(phase * 1.37 + 1) + push.y).toFixed(1));
      };

      const tick = (t: number) => {
        const dt = Math.min(64, t - (prevT || t));
        prevT = t;
        energy *= Math.exp(-dt / 650);
        const k = Math.exp(-dt / 450);
        push = { x: push.x * k, y: push.y * k };
        phase += (dt / 1000) * (2.5 + 7 * energy);
        if (energy < 0.004) {
          energy = 0;
          frame = 0;
          prevT = 0;
          render(false);
          return;
        }
        render(true);
        frame = requestAnimationFrame(tick);
      };

      const stir = (amount: number) => {
        energy = Math.min(1, energy + amount);
        if (!frame) frame = requestAnimationFrame(tick);
      };

      const onMove = (e: PointerEvent) => {
        if (reduce.matches) return;
        const r = svg.getBoundingClientRect();
        const inside = inHair((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
        if (!inside) {
          wasIn = false;
          last = null;
          return;
        }
        if (!wasIn) stir(0.3); // just arriving on the hair ruffles it a little
        wasIn = true;
        if (last) {
          const dx = e.clientX - last.x;
          const dy = e.clientY - last.y;
          const speed = Math.hypot(dx, dy) / Math.max(8, e.timeStamp - last.t); // px per ms
          stir(Math.min(0.35, speed * 0.12));
          // screen pixels to drawing pixels, then a share of the stroke
          const s = (N / r.width) * 0.6;
          push = { x: Math.max(-MAX_SHIFT, Math.min(MAX_SHIFT, push.x - dx * s)), y: Math.max(-MAX_SHIFT, Math.min(MAX_SHIFT, push.y - dy * s)) };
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
            <feTurbulence type="fractalNoise" baseFrequency="0.005 0.008" numOctaves={1} seed={7} result="noise" />
            <feOffset ref={shiftRef} in="noise" dx={0} dy={0} result="slid" />
            <feColorMatrix in="slid" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0 1" result="opaque" />
            <feImage href={HAIR_MASK} x={0} y={0} width={N} height={N} preserveAspectRatio="none" result="hair" />
            {/* 0.5 + mask * (noise - 0.5): no push outside the hair, the noise's push inside it */}
            <feComposite in="opaque" in2="hair" operator="arithmetic" k1={1} k2={0} k3={-0.5} k4={0.5} result="map" />
            <feDisplacementMap ref={warpRef} in="SourceGraphic" in2="map" scale={0} xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
        <image ref={imageRef} href={src} width={N} height={N} />
      </svg>
    );
  },
);

export default TousleDrawing;
