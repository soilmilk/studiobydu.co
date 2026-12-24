import { Marked } from "marked";
import markedKatex from "marked-katex-extension";

// $inline$ and $$display$$ math. Single line breaks are kept, as in Obsidian, so notes pasted from
// there look the same. Shared by the build (lib/mind.ts) and the live preview in the note editor.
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

/** A note's markdown as HTML, or null when it is empty. */
export function renderNote(src: string): string | null {
  const s = src.trim();
  return s ? (md.parse(endListsOnPlainLines(s), { async: false }) as string) : null;
}
