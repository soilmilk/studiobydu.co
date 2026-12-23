import fs from "fs";
import path from "path";
import { Marked } from "marked";
import markedKatex from "marked-katex-extension";
import { TOPICS } from "../app/content/mind/topics";

export type MindSubData = { id: string; label: string; html: string | null };
export type MindTopicData = { id: string; label: string; children: MindSubData[] };

const NOTES_DIR = path.join(process.cwd(), "app/content/mind/notes");

// $inline$ and $$display$$ math, rendered to HTML at build time.
const md = new Marked(markedKatex({ throwOnError: false, nonStandard: true }));

/** The brain-dump tree, with each subtopic's notes rendered to HTML (null if none yet). */
export function loadMind(): MindTopicData[] {
  return TOPICS.map((t) => ({
    id: t.id,
    label: t.label,
    children: t.children.map((s) => {
      const file = path.join(NOTES_DIR, t.id, `${s.id}.md`);
      const src = fs.existsSync(file) ? fs.readFileSync(file, "utf8").trim() : "";
      return { id: s.id, label: s.label, html: src ? (md.parse(src, { async: false }) as string) : null };
    }),
  }));
}
