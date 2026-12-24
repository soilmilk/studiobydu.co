"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { renderNote } from "@/lib/markdown";

const KEY = "mind-pw";

/** Snippets for the math bar. "|" marks where the cursor lands; a selection replaces it. */
const MATH: { label: string; title: string; text: string }[] = [
  { label: "$x$", title: "Inline math", text: "$|$" },
  { label: "$$", title: "Display equation", text: "\n$$\n|\n$$\n" },
  { label: "a⁄b", title: "Fraction", text: "\\frac{|}{}" },
  { label: "xⁿ", title: "Power", text: "^{|}" },
  { label: "xᵢ", title: "Subscript", text: "_{|}" },
  { label: "√", title: "Square root", text: "\\sqrt{|}" },
  { label: "Σ", title: "Sum", text: "\\sum_{i=1}^{n} |" },
  { label: "∫", title: "Integral", text: "\\int_{a}^{b} | \\, dx" },
  { label: "∂", title: "Partial derivative", text: "\\frac{\\partial |}{\\partial x}" },
  { label: "lim", title: "Limit", text: "\\lim_{x \\to |}" },
  { label: "[ ]", title: "Matrix", text: "\\begin{bmatrix} | & b \\\\ c & d \\end{bmatrix}" },
  { label: "α", title: "Alpha", text: "\\alpha|" },
  { label: "θ", title: "Theta", text: "\\theta|" },
  { label: "∇", title: "Nabla", text: "\\nabla|" },
  { label: "𝔼", title: "Expectation", text: "\\mathbb{E}[|]" },
];

async function post(body: object) {
  const res = await fetch("/api/mind", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new Error(data.error ?? `Error ${res.status}`);
}

export default function NoteEditor({
  path,
  initial,
  onSaved,
  onClose,
}: {
  path: string;
  initial: string;
  onSaved: (src: string, html: string | null) => void;
  onClose: () => void;
}) {
  const [password, setPassword] = useState<string | null>(null);
  const [guess, setGuess] = useState("");
  const [src, setSrc] = useState(initial);
  const [status, setStatus] = useState<{ kind: "idle" | "busy" | "ok" | "error"; msg?: string }>({ kind: "idle" });
  const text = useRef<HTMLTextAreaElement>(null);
  const html = useMemo(() => renderNote(src), [src]);
  const dirty = src.trim() !== initial.trim();

  useEffect(() => {
    try {
      setPassword(sessionStorage.getItem(KEY));
    } catch {}
  }, []);

  useEffect(() => {
    if (password) text.current?.focus();
  }, [password]);

  const unlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus({ kind: "busy" });
    try {
      await post({ password: guess, check: true });
      try {
        sessionStorage.setItem(KEY, guess);
      } catch {}
      setPassword(guess);
      setStatus({ kind: "idle" });
    } catch (err) {
      setStatus({ kind: "error", msg: (err as Error).message });
    }
  };

  const save = async () => {
    if (!password || status.kind === "busy") return;
    setStatus({ kind: "busy" });
    try {
      await post({ password, path, src });
      onSaved(src.trim(), renderNote(src));
      setStatus({ kind: "ok", msg: "Saved. Everyone sees it once the site redeploys (about a minute)." });
    } catch (err) {
      const msg = (err as Error).message;
      if (msg === "Wrong password") {
        try {
          sessionStorage.removeItem(KEY);
        } catch {}
        setPassword(null);
      }
      setStatus({ kind: "error", msg });
    }
  };

  const insert = (snippet: string) => {
    const el = text.current;
    if (!el) return;
    const { selectionStart: a, selectionEnd: b } = el;
    const picked = el.value.slice(a, b);
    const at = snippet.indexOf("|");
    const filled = snippet.replace("|", picked);
    el.focus();
    // insertText keeps the browser's own undo history and fires the input event that updates src
    if (!document.execCommand("insertText", false, filled)) {
      el.setRangeText(filled, a, b, "end");
      setSrc(el.value);
    }
    el.setSelectionRange(a + at, a + at + picked.length);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
      e.preventDefault();
      save();
    } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "m") {
      e.preventDefault();
      insert(MATH[0].text);
    }
  };

  const btn =
    "rounded-full border border-neutral-300 px-3 py-1 text-[14px] transition-colors hover:border-black disabled:opacity-40 dark:border-neutral-700 dark:hover:border-white";

  if (!password) {
    return (
      <form onSubmit={unlock} className="mt-8 flex flex-wrap items-center gap-3">
        <input
          type="password"
          inputMode="numeric"
          autoComplete="current-password"
          autoFocus
          value={guess}
          onChange={(e) => setGuess(e.target.value)}
          placeholder="password"
          aria-label="Password"
          className="w-40 rounded-full border border-neutral-300 bg-transparent px-4 py-1.5 text-[15px] outline-none focus:border-black dark:border-neutral-700 dark:focus:border-white"
        />
        <button type="submit" className={btn} disabled={!guess || status.kind === "busy"}>
          {status.kind === "busy" ? "checking…" : "unlock"}
        </button>
        <button type="button" className={btn} onClick={onClose}>
          cancel
        </button>
        {status.kind === "error" && <p className="w-full text-[14px] text-red-600 dark:text-red-400">{status.msg}</p>}
      </form>
    );
  }

  return (
    <div className="mt-8" onKeyDown={onKey}>
      <div className="flex flex-wrap items-center gap-1.5" role="toolbar" aria-label="Insert math">
        {MATH.map((m) => (
          <button
            key={m.title}
            type="button"
            title={m.title}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => insert(m.text)}
            className="min-w-9 rounded-md border border-neutral-200 px-2 py-1 font-mono text-[13px] text-neutral-600 transition-colors hover:border-black hover:text-black dark:border-neutral-800 dark:text-neutral-400 dark:hover:border-white dark:hover:text-white"
          >
            {m.label}
          </button>
        ))}
      </div>
      <div className="mt-3 grid gap-6 md:grid-cols-2">
        <textarea
          ref={text}
          value={src}
          onChange={(e) => setSrc(e.target.value)}
          spellCheck
          aria-label="Markdown"
          className="min-h-[50vh] w-full resize-y rounded-lg border border-neutral-300 bg-transparent p-4 font-mono text-[14px] leading-relaxed outline-none focus:border-black dark:border-neutral-700 dark:focus:border-white"
        />
        <div className="min-w-0" aria-label="Preview">
          {html ? (
            <div className="mind-note" dangerouslySetInnerHTML={{ __html: html }} />
          ) : (
            <p className="text-neutral-400 dark:text-neutral-500">Nothing written here yet.</p>
          )}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="button" className={btn} onClick={save} disabled={!dirty || status.kind === "busy"}>
          {status.kind === "busy" ? "saving…" : "save"}
        </button>
        <button type="button" className={btn} onClick={onClose}>
          {dirty ? "discard" : "done"}
        </button>
        <span className="text-[13px] text-neutral-400 dark:text-neutral-500">⌘S save · ⌘M math</span>
        {status.msg && (
          <p
            className={`w-full text-[14px] ${
              status.kind === "error" ? "text-red-600 dark:text-red-400" : "text-neutral-500 dark:text-neutral-400"
            }`}
          >
            {status.msg}
          </p>
        )}
      </div>
    </div>
  );
}
