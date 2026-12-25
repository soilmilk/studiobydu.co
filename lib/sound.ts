/**
 * The site's sound: generated in the browser with the Web Audio API, so there are no audio files.
 *
 * - Ambient music: slow chords in D on a soft pad (detuned sine and triangle voices through a
 *   slowly breathing low-pass filter), with the odd bell note from the D major pentatonic scale,
 *   all through a long generated reverb. It's never the same twice.
 * - Fairy sounds (twinkle, land, appear) and the pop: a fizzy "pssshhh" of filtered noise, a soft
 *   pop and a scatter of sparkle pings across the stereo field.
 *
 * Sound is off until the visitor turns it on (SoundToggle). The choice is remembered; since browsers
 * only allow audio after an interaction, a returning visitor who left it on hears it from their
 * first click or key press. Everything here is a no-op while sound is off, so callers needn't check.
 */

type Listener = (on: boolean) => void;

const KEY = "sound";
const PENTA = [74, 76, 78, 81, 83, 86, 88, 90, 93, 95, 98]; // D major pentatonic, D5 up
// Dmaj9, Bm9, Gmaj9(#11), Em9 over A: one every CHORD seconds, overlapping as they swell and fade.
const CHORDS = [
  [50, 57, 66, 73, 76],
  [47, 54, 62, 69, 73],
  [43, 50, 59, 66, 73],
  [45, 52, 67, 71, 74],
];
const CHORD = 9;

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];

let ctx: AudioContext | null = null;
let master: GainNode; // everything
let musicBus: GainNode; // the ambient music, faded in and out on its own
let reverb: ConvolverNode;
let echo: DelayNode;
let on = false;
let musicTimer = 0;
let nextChord = 0;
let chordIndex = 0;
let nextBell = 0;
const listeners = new Set<Listener>();

function impulse(c: BaseAudioContext, seconds: number) {
  const len = Math.floor(c.sampleRate * seconds);
  const buf = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++)
      d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.6;
  }
  return buf;
}

function noise(c: BaseAudioContext, seconds: number) {
  const buf = c.createBuffer(
    1,
    Math.floor(c.sampleRate * seconds),
    c.sampleRate,
  );
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

/** Build the graph once: master (through a gentle compressor), a reverb and a feedback echo. */
function setup() {
  if (ctx) return ctx;
  const AC =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -18;
  comp.ratio.value = 3;
  master = ctx.createGain();
  master.gain.value = 0.9;
  master.connect(comp).connect(ctx.destination);

  reverb = ctx.createConvolver();
  reverb.buffer = impulse(ctx, 4);
  const wet = ctx.createGain();
  wet.gain.value = 0.7;
  reverb.connect(wet).connect(master);

  echo = ctx.createDelay(1);
  echo.delayTime.value = 0.38;
  const feedback = ctx.createGain();
  feedback.gain.value = 0.35;
  echo.connect(feedback).connect(echo);
  echo.connect(reverb);

  musicBus = ctx.createGain();
  musicBus.gain.value = 0;
  musicBus.connect(master);

  document.addEventListener("visibilitychange", () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend();
    else if (on) ctx.resume();
  });
  return ctx;
}

/** A soft pad chord that swells in over a few seconds and fades out as the next one arrives. */
function chord(c: AudioContext, notes: number[], at: number) {
  const len = CHORD + 5;
  const filter = c.createBiquadFilter();
  filter.type = "lowpass";
  filter.Q.value = 0.6;
  filter.frequency.setValueAtTime(700, at);
  filter.frequency.linearRampToValueAtTime(1500, at + len * 0.45);
  filter.frequency.linearRampToValueAtTime(800, at + len);
  const env = c.createGain();
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(0.085, at + 3.5);
  env.gain.setValueAtTime(0.085, at + CHORD - 1);
  env.gain.linearRampToValueAtTime(0, at + len);
  filter.connect(env);
  env.connect(musicBus);
  const send = c.createGain();
  send.gain.value = 0.8;
  env.connect(send).connect(reverb);
  for (const n of notes) {
    for (const [type, cents, level] of [
      ["sine", -6, 1],
      ["triangle", 5, 0.45],
    ] as const) {
      const o = c.createOscillator();
      o.type = type;
      o.frequency.value = hz(n);
      o.detune.value = cents;
      const g = c.createGain();
      g.gain.value = level / notes.length;
      o.connect(g).connect(filter);
      o.start(at);
      o.stop(at + len + 0.1);
    }
  }
}

/** A bell-like note: a sine and a quieter, slightly sharp overtone, quick to strike, slow to fade. */
function bell(
  c: AudioContext,
  midi: number,
  at: number,
  level: number,
  out: AudioNode,
  pan = 0,
  decay = 2.4,
) {
  const g = c.createGain();
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(level, at + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, at + decay);
  const p = c.createStereoPanner();
  p.pan.value = pan;
  g.connect(p).connect(out);
  const send = c.createGain();
  send.gain.value = 0.6;
  p.connect(send).connect(echo);
  for (const [mult, lvl] of [
    [1, 1],
    [2.01, 0.25],
    [3.98, 0.08],
  ]) {
    const o = c.createOscillator();
    o.frequency.value = hz(midi) * mult;
    const og = c.createGain();
    og.gain.value = lvl;
    o.connect(og).connect(g);
    o.start(at);
    o.stop(at + decay + 0.05);
  }
}

/** Keeps a few seconds of music scheduled ahead of the clock. */
function scheduleMusic() {
  const c = ctx;
  if (!c || !on) return;
  const horizon = c.currentTime + 4;
  while (nextChord < horizon) {
    chord(c, CHORDS[chordIndex % CHORDS.length], nextChord);
    chordIndex++;
    nextChord += CHORD;
  }
  while (nextBell < horizon) {
    bell(
      c,
      pick(PENTA.slice(0, 8)),
      nextBell,
      rand(0.04, 0.07),
      musicBus,
      rand(-0.6, 0.6),
      3.2,
    );
    nextBell += rand(2, 5.5);
  }
}

function startMusic() {
  const c = setup();
  if (!c) return;
  c.resume();
  const now = c.currentTime;
  musicBus.gain.cancelScheduledValues(now);
  musicBus.gain.setValueAtTime(musicBus.gain.value, now);
  musicBus.gain.linearRampToValueAtTime(1, now + 3);
  nextChord = Math.max(nextChord, now + 0.1);
  nextBell = Math.max(nextBell, now + 2);
  scheduleMusic();
  window.clearInterval(musicTimer);
  musicTimer = window.setInterval(scheduleMusic, 1000);
}

function stopMusic() {
  window.clearInterval(musicTimer);
  if (!ctx) return;
  const now = ctx.currentTime;
  musicBus.gain.cancelScheduledValues(now);
  musicBus.gain.setValueAtTime(musicBus.gain.value, now);
  musicBus.gain.linearRampToValueAtTime(0, now + 1.2);
  const c = ctx;
  window.setTimeout(() => {
    if (!on) c.suspend();
  }, 1400);
}

let lastRustle = 0;

function ready() {
  return on && ctx && ctx.state === "running" ? ctx : null;
}

export const sound = {
  isOn: () => on,

  set(next: boolean) {
    on = next;
    try {
      localStorage.setItem(KEY, next ? "on" : "off");
    } catch {}
    if (next) startMusic();
    else stopMusic();
    listeners.forEach((l) => l(on));
  },

  subscribe(l: Listener) {
    listeners.add(l);
    return () => listeners.delete(l);
  },

  /** For a returning visitor who left sound on: start at their first interaction. */
  restore() {
    let saved = "off";
    try {
      saved = localStorage.getItem(KEY) ?? "off";
    } catch {}
    if (saved !== "on") return;
    on = true;
    listeners.forEach((l) => l(on));
    const go = () => {
      window.removeEventListener("pointerdown", go);
      window.removeEventListener("keydown", go);
      if (on) startMusic();
    };
    window.addEventListener("pointerdown", go);
    window.addEventListener("keydown", go);
  },

  /** A low, muted click when the pointer moves onto a button: a lighter cousin of click(). */
  hover() {
    const c = ready();
    if (!c) return;
    const t = c.currentTime;
    const knock = c.createBufferSource();
    knock.buffer = noise(c, 0.05);
    const band = c.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 850;
    band.Q.value = 3;
    const kg = c.createGain();
    kg.gain.setValueAtTime(0.0001, t);
    kg.gain.exponentialRampToValueAtTime(0.11, t + 0.002);
    kg.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
    knock.connect(band).connect(kg).connect(master);
    knock.start(t);
    knock.stop(t + 0.05);

    const tick = c.createOscillator();
    tick.type = "sine";
    tick.frequency.setValueAtTime(320, t);
    tick.frequency.exponentialRampToValueAtTime(150, t + 0.03);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.06, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
    tick.connect(g).connect(master);
    tick.start(t);
    tick.stop(t + 0.05);
  },

  /** A chunky, blocky button click: a short knock of filtered noise over a low square tick. */
  click() {
    const c = ready();
    if (!c) return;
    const t = c.currentTime;
    const knock = c.createBufferSource();
    knock.buffer = noise(c, 0.08);
    const band = c.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 1700;
    band.Q.value = 2.5;
    const kg = c.createGain();
    kg.gain.setValueAtTime(0.0001, t);
    kg.gain.exponentialRampToValueAtTime(0.28, t + 0.002);
    kg.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    knock.connect(band).connect(kg).connect(master);
    knock.start(t);
    knock.stop(t + 0.08);

    const tick = c.createOscillator();
    tick.type = "square";
    tick.frequency.setValueAtTime(520, t);
    tick.frequency.exponentialRampToValueAtTime(260, t + 0.04);
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 1800;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.07, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    tick.connect(lp).connect(g).connect(master);
    tick.start(t);
    tick.stop(t + 0.06);
  },

  /** A soft swish of hair, amount 0..1: a whooshing sweep of noise plus a crackle of strands
   *  brushing past each other. Called often while ruffling, so it rate-limits itself. */
  rustle(amount = 0.3) {
    const c = ready();
    if (!c) return;
    const t = c.currentTime;
    if (t - lastRustle < 0.12) return;
    lastRustle = t;
    const a = Math.min(1, Math.max(0.3, amount));
    const len = rand(0.3, 0.45) * (0.7 + a * 0.5);
    const out = c.createStereoPanner();
    out.pan.setValueAtTime(rand(-0.5, 0.5), t);
    out.pan.linearRampToValueAtTime(rand(-0.5, 0.5), t + len);
    out.connect(master);
    const send = c.createGain();
    send.gain.value = 0.15;
    out.connect(send).connect(reverb);

    // the whoosh: wide noise swept up and back down, like a hand through hair
    const src = c.createBufferSource();
    src.buffer = noise(c, len + 0.05);
    const band = c.createBiquadFilter();
    band.type = "bandpass";
    band.Q.value = 0.5;
    band.frequency.setValueAtTime(rand(1200, 1800), t);
    band.frequency.exponentialRampToValueAtTime(rand(3400, 4400), t + len * 0.45);
    band.frequency.exponentialRampToValueAtTime(rand(2000, 2800), t + len);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.11 * a, t + len * 0.4);
    g.gain.linearRampToValueAtTime(0.0001, t + len);
    src.connect(band).connect(g).connect(out);
    src.start(t);
    src.stop(t + len + 0.05);

    // the crackle: a scatter of tiny bright ticks, the strands themselves
    const n = Math.round(3 + a * 5);
    for (let i = 0; i < n; i++) {
      const at = t + rand(0, len * 0.85);
      const grain = c.createBufferSource();
      grain.buffer = noise(c, 0.012);
      const hp = c.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = rand(3500, 6000);
      const gg = c.createGain();
      gg.gain.setValueAtTime(0.0001, at);
      gg.gain.exponentialRampToValueAtTime(rand(0.012, 0.03) * a, at + 0.001);
      gg.gain.exponentialRampToValueAtTime(0.0001, at + 0.01);
      grain.connect(hp).connect(gg).connect(out);
      grain.start(at);
      grain.stop(at + 0.015);
    }
  },

  /** A few quick, quiet high notes while the fairy flies. pan: -1 (left) to 1 (right). */
  twinkle(pan = 0) {
    const c = ready();
    if (!c) return;
    const start = Math.floor(rand(4, PENTA.length - 3));
    const t = c.currentTime;
    for (let i = 0; i < 3; i++)
      bell(
        c,
        PENTA[start + i] + 12,
        t + i * rand(0.05, 0.08),
        0.022,
        master,
        pan,
        0.5,
      );
  },

  /** Two soft falling notes as the fairy settles on a perch. */
  land(pan = 0) {
    const c = ready();
    if (!c) return;
    const t = c.currentTime;
    bell(c, 93, t, 0.03, master, pan, 0.9);
    bell(c, 86, t + 0.11, 0.03, master, pan, 1.1);
  },

  /** A quick rising arpeggio as the fairy reappears. */
  appear(pan = 0) {
    const c = ready();
    if (!c) return;
    const t = c.currentTime;
    [81, 86, 90, 93, 98].forEach((n, i) =>
      bell(c, n, t + i * 0.055, 0.026, master, pan, 0.8),
    );
  },

  /** The pop: a soft thump, a fizzing "pssshhh" that rises in pitch, and a scatter of sparkles. */
  pop(pan = 0) {
    const c = ready();
    if (!c) return;
    const t = c.currentTime;
    const panner = c.createStereoPanner();
    panner.pan.value = pan * 0.7;
    panner.connect(master);
    const send = c.createGain();
    send.gain.value = 0.5;
    panner.connect(send).connect(reverb);

    // pop
    const thump = c.createOscillator();
    thump.frequency.setValueAtTime(950, t);
    thump.frequency.exponentialRampToValueAtTime(180, t + 0.09);
    const tg = c.createGain();
    tg.gain.setValueAtTime(0.0001, t);
    tg.gain.exponentialRampToValueAtTime(0.22, t + 0.005);
    tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    thump.connect(tg).connect(panner);
    thump.start(t);
    thump.stop(t + 0.15);

    // pssshhh
    const fizz = c.createBufferSource();
    fizz.buffer = noise(c, 1.4);
    const band = c.createBiquadFilter();
    band.type = "bandpass";
    band.Q.value = 0.8;
    band.frequency.setValueAtTime(2500, t);
    band.frequency.exponentialRampToValueAtTime(9000, t + 0.5);
    const high = c.createBiquadFilter();
    high.type = "highpass";
    high.frequency.value = 1800;
    const fg = c.createGain();
    fg.gain.setValueAtTime(0.0001, t);
    fg.gain.exponentialRampToValueAtTime(0.3, t + 0.02);
    fg.gain.exponentialRampToValueAtTime(0.12, t + 0.3);
    fg.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
    fizz.connect(band).connect(high).connect(fg).connect(panner);
    fizz.start(t);
    fizz.stop(t + 1.4);

    // sparkles
    for (let i = 0; i < 16; i++) {
      const at = t + 0.03 + Math.random() ** 1.6 * 0.8;
      bell(
        c,
        pick(PENTA) + 12 + pick([0, 12]),
        at,
        rand(0.015, 0.035),
        master,
        rand(-0.9, 0.9),
        rand(0.25, 0.6),
      );
    }
  },
};
