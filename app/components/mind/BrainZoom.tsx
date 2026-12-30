"use client";

import { AnimatePresence, motion, useReducedMotion, type Variants } from "framer-motion";
import { sound } from "@/lib/sound";
import { useCallback, useEffect, useRef, useState } from "react";
import type { MindNodeData } from "@/lib/mind";
import InkBottle from "./InkBottle";
import InkDrip from "./InkDrip";
import TousleDrawing from "./TousleDrawing";
import dynamic from "next/dynamic";

// The editor (and the markdown/LaTeX renderer it previews with) loads only when the pencil is pressed.
const NoteEditor = dynamic(() => import("./NoteEditor"), { ssr: false });

const SRC = "/media/boy-outline.png";
// The emptiest point inside the hair, measured from the drawing: centre (x, y) and the radius
// of line-free space around it, as fractions of the image width. The dive aims here.
const HEAD = { x: 0.421, y: 0.274, r: 0.148 };
const INK = "invert dark:invert-0"; // white lines in dark mode, black in light mode

type Phase = "closed" | "diving" | "open" | "surfacing";
type Geo = { left: number; top: number; width: number; height: number; dx: number; dy: number; s: number };
type Origin = { x: number; y: number }; // fraction of the viewport
type Custom = { dir: "in" | "out"; o: Origin };

const CENTER: Origin = { x: 0.5, y: 0.5 };

const views: Variants = {
  initial: ({ dir, o }: Custom) => ({
    opacity: 0,
    scale: dir === "in" ? 0.3 : 2.6,
    originX: o.x,
    originY: o.y,
  }),
  animate: ({ o }: Custom) => ({
    opacity: 1,
    scale: 1,
    originX: o.x,
    originY: o.y,
    transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1], originX: { duration: 0 }, originY: { duration: 0 } },
  }),
  exit: ({ dir, o }: Custom) => ({
    opacity: 0,
    scale: dir === "in" ? 2.6 : 0.3,
    originX: o.x,
    originY: o.y,
    transition: { duration: 0.3, ease: [0.55, 0, 1, 0.45], originX: { duration: 0 }, originY: { duration: 0 } },
  }),
};

const still: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.2 } },
  exit: { opacity: 0, transition: { duration: 0.15 } },
};

// Small fixed offsets so the pills sit like a loose cloud rather than a grid.
const jitter = (i: number) => ({ x: ((i * 37) % 23) - 11, y: ((i * 53) % 27) - 13 });

const drift = (i: number) => {
  const ax = 8 + (i % 4) * 2.5;
  const ay = 10 + ((i * 3) % 5) * 2;
  return { x: [0, ax, 0, -ax, 0], y: [0, -ay, 0, ay * 0.7, 0], rotate: [0, 1.2, 0, -1.2, 0] };
};
const driftTiming = (i: number) => {
  const loop = { repeat: Infinity, ease: "easeInOut" as const };
  return {
    x: { ...loop, duration: 7 + (i % 5) * 1.3, delay: -((i * 1.7) % 6) },
    y: { ...loop, duration: 5.5 + ((i * 2) % 7) * 0.9, delay: -((i * 1.1) % 5) },
    rotate: { ...loop, duration: 9 + (i % 3) * 2, delay: -((i * 0.9) % 4) },
  };
};

function Pill({
  i,
  big,
  dot,
  reduced,
  onPick,
  children,
}: {
  i: number;
  big?: boolean;
  dot?: boolean;
  reduced: boolean;
  onPick: (o: Origin) => void;
  children: React.ReactNode;
}) {
  const j = jitter(i);
  const floating = !reduced;
  return (
    <div style={{ transform: `translate(${j.x}px, ${j.y}px)` }}>
      <motion.button
        type="button"
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") sound.hover();
        }}
        onClick={(e) => {
          sound.click();
          const r = e.currentTarget.getBoundingClientRect();
          onPick({ x: (r.left + r.width / 2) / window.innerWidth, y: (r.top + r.height / 2) / window.innerHeight });
        }}
        // Each pill drifts on its own slow loop: x and y run at different periods so the path never
        // repeats in step with its neighbours, which reads as floating rather than bouncing.
        animate={floating ? drift(i) : undefined}
        transition={floating ? driftTiming(i) : undefined}
        className={`inline-flex items-center gap-2 rounded-full border border-neutral-300 bg-white text-black transition-colors hover:border-black hover:bg-neutral-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 dark:border-neutral-700 dark:bg-black dark:text-white dark:hover:border-white dark:hover:bg-neutral-950 ${
          big ? "px-6 py-3 text-[20px]" : "px-5 py-2 text-[16px]"
        }`}
      >
        {children}
        {dot && <span aria-label="has notes" className="h-1.5 w-1.5 rounded-full bg-blue-600 dark:bg-blue-400" />}
      </motion.button>
    </div>
  );
}

const PW_KEY = "mind-pw"; // shared with NoteEditor, so unlocking once covers editing too

async function fetchMind(password: string): Promise<MindNodeData[]> {
  const res = await fetch("/api/mind/tree", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });
  const data = (await res.json().catch(() => ({}))) as { mind?: MindNodeData[]; error?: string };
  if (!res.ok || !data.mind) throw new Error(data.error ?? `Error ${res.status}`);
  return data.mind;
}

export default function BrainZoom() {
  const reduced = !!useReducedMotion();
  const [phase, setPhase] = useState<Phase>("closed");
  const [geo, setGeo] = useState<Geo | null>(null);
  const [path, setPath] = useState<string[]>([]); // ids from the top layer down to the current node
  const [custom, setCustom] = useState<Custom>({ dir: "in", o: CENTER });
  const imgRef = useRef<SVGSVGElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  const pushed = useRef(false);
  const phaseRef = useRef<Phase>("closed");
  phaseRef.current = phase;
  const origins = useRef<Record<string, Origin>>({}); // where each pill sat, to zoom back out to it
  // false until the visitor moves between levels: the first view appears without its zoom-in, since
  // the dive into the head already is one. (This is done on the view rather than with
  // AnimatePresence initial={false}, which would also stop the pills' drift inside it.)
  const navigated = useRef(false);
  // The brain dump is fetched only after the password, so it isn't in the page source.
  const [mind, setMind] = useState<MindNodeData[] | null>(null);
  const [gate, setGate] = useState<{ guess: string; busy: boolean; error?: string } | null>(null);
  const [editing, setEditing] = useState(false);
  // Notes saved this visit, by path: shown right away, before the redeploy catches up.
  const [saved, setSaved] = useState<Record<string, { src: string; html: string | null }>>({});

  // The nodes along the path. trail[trail.length - 1] is the current one (none at the top layer).
  const trail: MindNodeData[] = [];
  let level: MindNodeData[] | null = mind ?? [];
  for (const id of path) {
    const n: MindNodeData | undefined = level?.find((c) => c.id === id);
    if (!n) break;
    trail.push(n);
    level = n.children;
  }
  const found = trail[trail.length - 1] ?? null;
  const node = found && saved[found.path] ? { ...found, ...saved[found.path] } : found;
  const pills = node ? node.children : mind ?? []; // null when the current node is a leaf

  const measure = useCallback((): Geo | null => {
    const el = imgRef.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    return {
      left: r.left,
      top: r.top,
      width: r.width,
      height: r.height,
      dx: vw / 2 - (r.left + HEAD.x * r.width),
      dy: vh / 2 - (r.top + HEAD.y * r.height),
      // big enough that the line-free space around the head point covers the whole screen
      s: (1.2 * Math.hypot(vw, vh)) / 2 / (HEAD.r * r.width),
    };
  }, []);

  const reset = () => {
    setPath([]);
    setCustom({ dir: "in", o: CENTER });
  };

  const dive = () => {
    reset();
    navigated.current = false;
    history.pushState({ brain: true }, "", "#brain");
    pushed.current = true;
    if (reduced) return setPhase("open");
    setGeo(measure());
    setPhase("diving");
  };

  const unlock = async (password: string) => {
    setGate((g) => (g ? { ...g, busy: true, error: undefined } : g));
    try {
      const m = await fetchMind(password);
      try {
        sessionStorage.setItem(PW_KEY, password);
      } catch {}
      setMind(m);
      setGate(null);
      return true;
    } catch (e) {
      const error = (e as Error).message;
      if (error === "Wrong password") {
        try {
          sessionStorage.removeItem(PW_KEY);
        } catch {}
      }
      setGate((g) => ({ guess: "", ...g, busy: false, error }));
      return false;
    }
  };

  // The dot: dive straight in once unlocked; otherwise ask for the password first.
  const open = async () => {
    if (phase !== "closed") return;
    if (gate) return setGate(null); // a second click on the dot puts the prompt away
    if (mind) return dive();
    let saved: string | null = null;
    try {
      saved = sessionStorage.getItem(PW_KEY);
    } catch {}
    if (saved && (await unlock(saved))) return dive();
    setGate((g) => g ?? { guess: "", busy: false });
  };

  const submitGate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gate?.guess || gate.busy) return;
    if (await unlock(gate.guess)) dive();
  };

  const beginClose = useCallback(() => {
    setPath([]);
    navigated.current = false;
    if (location.hash === "#brain") history.replaceState(null, "", location.pathname + location.search);
    if (reduced) {
      setPhase("closed");
      return;
    }
    setGeo(measure());
    setPhase("surfacing");
  }, [measure, reduced]);

  const close = useCallback(() => {
    if (pushed.current && location.hash === "#brain") history.back(); // popstate finishes the close
    else beginClose();
  }, [beginClose]);

  const up = useCallback(() => {
    if (!path.length) return close();
    navigated.current = true;
    setCustom({ dir: "out", o: origins.current[path.join("/")] ?? CENTER });
    setPath(path.slice(0, -1));
  }, [close, path]);

  // Open straight into the brain dump when the page is loaded at /#brain.
  // (Only once unlocked: a visitor without the password gets the prompt instead.)
  useEffect(() => {
    if (location.hash !== "#brain") return;
    history.replaceState(null, "", location.pathname + location.search);
    let saved: string | null = null;
    try {
      saved = sessionStorage.getItem(PW_KEY);
    } catch {}
    if (!saved) return setGate({ guess: "", busy: false });
    fetchMind(saved)
      .then((m) => {
        setMind(m);
        history.pushState({ brain: true }, "", "#brain");
        pushed.current = true;
        setPhase("open");
      })
      .catch(() => setGate({ guess: "", busy: false }));
  }, []);

  useEffect(() => {
    const onPop = () => {
      if (location.hash !== "#brain" && phaseRef.current !== "closed") {
        pushed.current = false;
        beginClose();
      }
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [beginClose]);

  useEffect(() => {
    if (phase === "closed") return;
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = prev;
    };
  }, [phase]);

  useEffect(() => {
    if (phase === "open") backRef.current?.focus();
    if (phase === "closed") btnRef.current?.blur();
  }, [phase]);

  // Leaving a note (or the brain dump) ends editing it.
  const here = path.join("/");
  useEffect(() => setEditing(false), [here, phase]);

  useEffect(() => {
    if (phase !== "open") return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t?.closest("textarea, input")) return; // Esc while typing in the note editor stays there
      if (e.key === "Escape") up();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, up]);

  /** Go back up to the level `depth` steps from the top (0 = the first screen), zooming out to the
   *  pill that led down from there. */
  const jump = (depth: number) => {
    if (depth >= path.length) return;
    navigated.current = true;
    setCustom({ dir: "out", o: origins.current[path.slice(0, depth + 1).join("/")] ?? CENTER });
    setPath(path.slice(0, depth));
  };

  const pick = (id: string, o: Origin) => {
    const next = [...path, id];
    origins.current[next.join("/")] = o;
    navigated.current = true;
    setCustom({ dir: "in", o });
    setPath(next);
  };

  const flying = (phase === "diving" || phase === "surfacing") && geo && !reduced;
  const key = path.length ? path.join("/") : "root";

  return (
    <>
      {/* Hovering over the hair tousles it (TousleDrawing). A barely visible point inside the head
          grows a little on hover, and clicking it dives in. The hit area is larger than the dot. */}
      <div data-perch="hair" className="relative shrink-0" style={{ visibility: phase === "closed" ? "visible" : "hidden" }}>
        <TousleDrawing
          ref={imgRef}
          src={SRC}
          alt="Line drawing of a boy asleep at a desk"
          className={`block h-auto w-32 sm:w-40 ${INK}`}
        />
        <button
          ref={btnRef}
          type="button"
          onClick={open}
          aria-label="Open my brain dump"
          className="group absolute flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 cursor-zoom-in items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500"
          style={{ left: `${HEAD.x * 100}%`, top: `${HEAD.y * 100}%` }}
        >
          <span className="h-[3px] w-[3px] rounded-full bg-black/25 transition-all duration-300 group-hover:h-[7px] group-hover:w-[7px] group-hover:bg-black/70 group-focus-visible:bg-black/70 dark:bg-white/25 dark:group-hover:bg-white/80 dark:group-focus-visible:bg-white/80" />
        </button>
        <InkDrip />
        <InkBottle />
        {gate && (
          <form
            onSubmit={submitGate}
            onKeyDown={(e) => {
              if (e.key === "Escape") setGate(null);
            }}
            className="absolute right-0 top-full z-50 mt-2 w-56 rounded-2xl border border-neutral-200 bg-white p-3 shadow-lg dark:border-neutral-800 dark:bg-black"
          >
            <label htmlFor="brain-pw" className="text-[13px] text-neutral-500 dark:text-neutral-400">
              password to come in
            </label>
            <div className="mt-1.5 flex items-center gap-2">
              <input
                id="brain-pw"
                type="password"
                inputMode="numeric"
                autoComplete="current-password"
                autoFocus
                value={gate.guess}
                onChange={(e) => setGate({ ...gate, guess: e.target.value, error: undefined })}
                className="min-w-0 flex-1 rounded-full border border-neutral-300 bg-transparent px-3 py-1 text-[15px] outline-none focus:border-black dark:border-neutral-700 dark:focus:border-white"
              />
              <button
                type="submit"
                aria-label="Unlock"
                disabled={!gate.guess || gate.busy}
                className="rounded-full border border-neutral-300 px-2.5 py-1 text-[15px] transition-colors hover:border-black disabled:opacity-40 dark:border-neutral-700 dark:hover:border-white"
              >
                {gate.busy ? "…" : "→"}
              </button>
            </div>
            {gate.error && <p className="mt-1.5 text-[13px] text-red-600 dark:text-red-400">{gate.error}</p>}
          </form>
        )}
      </div>

      {/* the dive: page fades out while the drawing grows until the inside of the head fills the screen.
          The backdrop stays up while the brain dump is open, so nothing flashes through as it fades in. */}
      {phase !== "closed" && !reduced && (
        <motion.div
          aria-hidden
          className="fixed inset-0 z-[60] bg-white dark:bg-black"
          initial={{ opacity: phase === "diving" ? 0 : 1 }}
          animate={{ opacity: phase === "diving" ? 1 : 0 }}
          transition={{ duration: 0.55, delay: phase === "diving" ? 0.05 : 0.45 }}
        />
      )}
      {flying && geo && (
        // eslint-disable-next-line @next/next/no-img-element
        <motion.img
          key={phase}
          src={SRC}
          alt=""
          aria-hidden
          className={`pointer-events-none fixed z-[61] max-w-none ${INK}`}
          style={{
            left: geo.left,
            top: geo.top,
            width: geo.width,
            height: geo.height,
            transformOrigin: `${HEAD.x * 100}% ${HEAD.y * 100}%`,
          }}
          initial={phase === "diving" ? { x: 0, y: 0, scale: 1 } : { x: geo.dx, y: geo.dy, scale: geo.s }}
          animate={phase === "diving" ? { x: geo.dx, y: geo.dy, scale: geo.s } : { x: 0, y: 0, scale: 1 }}
          transition={{ duration: 1.0, ease: phase === "diving" ? [0.6, 0, 0.9, 0.3] : [0.1, 0.7, 0.4, 1] }}
          onAnimationComplete={() => setPhase(phase === "diving" ? "open" : "closed")}
        />
      )}

      <AnimatePresence>
        {phase === "open" && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Brain dump"
            className="fixed inset-0 z-[62] overflow-hidden bg-white font-sans text-black dark:bg-black dark:text-white"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            {/* Solid, so a note scrolling underneath doesn't show through; one line, the trail cut short if needed. */}
            <div className="absolute left-0 right-0 top-0 z-10 flex items-center gap-3 bg-white px-6 py-5 text-[15px] dark:bg-black">
              <button
                ref={backRef}
                type="button"
                onClick={up}
                className="shrink-0 whitespace-nowrap rounded text-blue-600 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 dark:text-blue-400"
              >
                ← back
              </button>
              <span className="min-w-0 truncate text-neutral-400 dark:text-neutral-500">
                {/* Every step but the current one jumps straight back to that level. */}
                {["brain dump", ...trail.map((n) => n.label)].map((label, depth) => (
                  <span key={depth}>
                    {depth > 0 && " / "}
                    {depth < path.length ? (
                      <button
                        type="button"
                        onClick={() => jump(depth)}
                        className="rounded hover:text-black hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 dark:hover:text-white"
                      >
                        {label}
                      </button>
                    ) : (
                      <span className="text-neutral-600 dark:text-neutral-300">{label}</span>
                    )}
                  </span>
                ))}
              </span>
            </div>

            <AnimatePresence mode="wait" custom={custom}>
              <motion.div
                key={key}
                custom={custom}
                variants={reduced ? still : views}
                initial={navigated.current ? "initial" : false}
                animate="animate"
                exit="exit"
                className="absolute inset-0"
              >
                {pills && (
                  <div className="flex h-full flex-col items-center justify-center px-6">
                    {node ? (
                      <h2 className="mb-10 text-3xl font-semibold tracking-tight">{node.label}</h2>
                    ) : (
                      <p className="mb-10 text-[15px] text-neutral-400 dark:text-neutral-500">topics:</p>
                    )}
                    <div
                      className={`flex max-w-3xl flex-wrap justify-center ${node ? "gap-x-4 gap-y-6" : "gap-x-5 gap-y-7"}`}
                    >
                      {pills.map((c, i) => (
                        <Pill
                          key={c.id}
                          i={i + path.length * 3}
                          big={!node}
                          dot={!!c.html}
                          reduced={reduced}
                          onPick={(o) => pick(c.id, o)}
                        >
                          {c.label}
                          {c.children && (
                            <span className="text-[14px] text-neutral-400 dark:text-neutral-500">{c.children.length}</span>
                          )}
                        </Pill>
                      ))}
                    </div>
                    {!node && (
                      <p className="explore-hint mt-24 text-[15px] text-neutral-400 dark:text-neutral-500">feel free to explore</p>
                    )}
                  </div>
                )}

                {node && !pills && (
                  <div className="h-full overflow-y-auto px-6 pb-24 pt-24">
                    <article
                      className={`mx-auto text-[17px] leading-relaxed ${editing ? "max-w-6xl" : "max-w-2xl"}`}
                    >
                      <p className="text-[15px] text-neutral-400 dark:text-neutral-500">
                        {trail
                          .slice(0, -1)
                          .map((n) => n.label)
                          .join(" / ")}
                      </p>
                      <div className="mt-1 flex items-center gap-3">
                        <h2 className="text-3xl font-semibold tracking-tight">{node.label}</h2>
                        {!editing && (
                          <button
                            type="button"
                            onClick={() => setEditing(true)}
                            aria-label="Edit this note"
                            title="Edit"
                            className="rounded-full p-1.5 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-black dark:text-neutral-500 dark:hover:bg-neutral-900 dark:hover:text-white"
                          >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z" />
                              <path d="M14.5 5.5l3 3" />
                            </svg>
                          </button>
                        )}
                      </div>
                      {node.date && (
                        <p className="mt-2 text-[15px] text-neutral-400 dark:text-neutral-500">{node.date}</p>
                      )}
                      {editing ? (
                        <NoteEditor
                          key={node.path}
                          path={node.path}
                          initial={node.src}
                          onSaved={(src, html) => setSaved((m) => ({ ...m, [node.path]: { src, html } }))}
                          onClose={() => setEditing(false)}
                        />
                      ) : node.html ? (
                        <div className="mind-note mt-8" dangerouslySetInnerHTML={{ __html: node.html }} />
                      ) : (
                        <p className="mt-8 text-neutral-400 dark:text-neutral-500">Nothing written here yet.</p>
                      )}
                    </article>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
