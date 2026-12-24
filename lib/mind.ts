import fs from "fs";
import path from "path";
import { renderNote } from "./markdown";
import { TOPICS, type MindNode } from "../app/content/mind/topics";

/** A branch has children (and no notes); a leaf has children: null, its markdown as src and as HTML
 *  (html null if none yet), and path, its file under notes/ without ".md" (e.g. "thoughts/scratchpad"). */
export type MindNodeData = {
  id: string;
  label: string;
  date: string | null;
  html: string | null;
  src: string;
  path: string;
  children: MindNodeData[] | null;
};

export const NOTES_DIR = path.join(process.cwd(), "app/content/mind/notes");

function load(node: MindNode, dir: string[]): MindNodeData {
  const p = [...dir, node.id].join("/");
  if (node.children?.length) {
    return { id: node.id, label: node.label, date: node.date ?? null, html: null, src: "", path: p, children: node.children.map((c) => load(c, [...dir, node.id])) };
  }
  const file = path.join(NOTES_DIR, ...dir, `${node.id}.md`);
  const src = fs.existsSync(file) ? fs.readFileSync(file, "utf8").trim() : "";
  return { id: node.id, label: node.label, date: node.date ?? null, html: renderNote(src), src, path: p, children: null };
}

/** The brain-dump tree, with each leaf's notes rendered to HTML. */
export function loadMind(): MindNodeData[] {
  return TOPICS.map((t) => load(t, []));
}

/** Every leaf's path: the only files the note editor may write. */
export function leafPaths(): Set<string> {
  const out = new Set<string>();
  const walk = (n: MindNode, dir: string[]) => {
    if (n.children?.length) n.children.forEach((c) => walk(c, [...dir, n.id]));
    else out.add([...dir, n.id].join("/"));
  };
  TOPICS.forEach((t) => walk(t, []));
  return out;
}
