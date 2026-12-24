/**
 * A slow ink leak at the tip of the bottle in the drawing: a drop swells at the dropper's tip,
 * falls onto the desk, and lands in a small glossy pool that ripples and glints.
 *
 * Drawn in the drawing's own pixel space (public/media/boy-outline.png is 1254 x 1254), so it
 * lines up at any size. The motion is plain CSS (.ink-* in app/globals.css), switched off for
 * prefers-reduced-motion, where a still drop and pool remain.
 */
const TIP = { x: 429, y: 1131 }; // underside of the dropper's tip
const POOL = { x: 433, y: 1177 }; // on the desk just below it

export default function InkDrip() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 1254 1254"
      className="pointer-events-none absolute inset-0 h-full w-full text-[#141a3a] dark:text-[#8fa0ff]"
    >
      <defs>
        {/* lighter towards the upper left, like light catching a wet surface */}
        <radialGradient id="ink-pool" cx="0.38" cy="0.3" r="0.75">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.7" />
          <stop offset="0.55" stopColor="currentColor" stopOpacity="0.95" />
          <stop offset="1" stopColor="currentColor" />
        </radialGradient>
      </defs>

      <g className="ink-pool">
        <ellipse cx={POOL.x} cy={POOL.y} rx="40" ry="10" fill="url(#ink-pool)" />
        <ellipse className="ink-ripple" cx={POOL.x} cy={POOL.y} rx="26" ry="6.5" fill="none" stroke="currentColor" strokeWidth="2.5" />
        {/* the shine */}
        <ellipse className="ink-glint" cx={POOL.x - 13} cy={POOL.y - 3.5} rx="11" ry="2.4" fill="white" />
        <circle className="ink-glint" cx={POOL.x + 15} cy={POOL.y - 2} r="1.8" fill="white" />
      </g>

      {/* a teardrop hanging from its top point */}
      <path
        className="ink-drop"
        d={`M${TIP.x},${TIP.y} C${TIP.x + 3},${TIP.y + 6} ${TIP.x + 9},${TIP.y + 11} ${TIP.x + 9},${TIP.y + 17}
            A9,9 0 1 1 ${TIP.x - 9},${TIP.y + 17} C${TIP.x - 9},${TIP.y + 11} ${TIP.x - 3},${TIP.y + 6} ${TIP.x},${TIP.y} Z`}
        fill="currentColor"
      />
    </svg>
  );
}
