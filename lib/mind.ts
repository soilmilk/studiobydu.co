import fs from "fs";
import path from "path";
import { Marked } from "marked";
import markedKatex from "marked-katex-extension";
import { TOPICS, type MindNode } from "../app/content/mind/topics";

/** A branch has children (and no notes); a leaf has children: null and its notes as HTML (null if none yet). */
export type MindNodeData = {
  id: string;
  label: string;
  date: string | null;
  html: string | null;
  children: MindNodeData[] | null;
};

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

function load(node: MindNode, dir: string[]): MindNodeData {
  if (node.children?.length) {
    return { id: node.id, label: node.label, date: node.date ?? null, html: null, children: node.children.map((c) => load(c, [...dir, node.id])) };
  }
  const file = path.join(NOTES_DIR, ...dir, `${node.id}.md`);
  const src = fs.existsSync(file) ? fs.readFileSync(file, "utf8").trim() : "";
  const html = src ? (md.parse(endListsOnPlainLines(src), { async: false }) as string) : null;
  return { id: node.id, label: node.label, date: node.date ?? null, html, children: null };
}

/** The brain-dump tree, with each leaf's notes rendered to HTML. */
export function loadMind(): MindNodeData[] {
  return TOPICS.map((t) => load(t, []));
}
