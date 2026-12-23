import fs from "fs";
import path from "path";
import { Marked } from "marked";
import markedKatex from "marked-katex-extension";
import { TOPICS } from "../app/content/mind/topics";

export type MindSubData = { id: string; label: string; html: string | null };
export type MindTopicData = { id: string; label: string; children: MindSubData[] };

const NOTES_DIR = path.join(process.cwd(), "app/content/mind/notes");

// $inline$ and $$display$$ math, rendered to HTML at build time. Single line breaks are kept,
// as in Obsidian, so notes pasted from there look the same.
const md = new Marked({ gfm: true, breaks: true }, markedKatex({ throwOnError: false, nonStandard: true }));

const LIST_ITEM = /^\s*([-*+]|\d+[.)])\s/;

/** End a list when an unindented, non-list line follows it, instead of folding that line into the
 *  last bullet (Markdown's "lazy continuation"). Notes are written one idea per line. */
function endListsOnPlainLines(src: string) {
  const lines = src.split("\n");
  const out: string[] = [];
  let inList = false;
  for (const line of lines) {
    const blank = line.trim() === "";
    if (LIST_ITEM.test(line)) inList = true;
    else if (blank) inList = false;
    else if (inList && !/^\s/.test(line)) {
      out.push("");
      inList = false;
    }
    out.push(line);
  }
  return out.join("\n");
}

/** The brain-dump tree, with each subtopic's notes rendered to HTML (null if none yet). */
export function loadMind(): MindTopicData[] {
  return TOPICS.map((t) => ({
    id: t.id,
    label: t.label,
    children: t.children.map((s) => {
      const file = path.join(NOTES_DIR, t.id, `${s.id}.md`);
      const src = fs.existsSync(file) ? fs.readFileSync(file, "utf8").trim() : "";
      return { id: s.id, label: s.label, html: src ? (md.parse(endListsOnPlainLines(src), { async: false }) as string) : null };
    }),
  }));
}
