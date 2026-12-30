import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { checkPassword } from "@/lib/auth";
import { leafPaths, NOTES_DIR } from "@/lib/mind";

// Saves a brain-dump note. The password is NOTES_PASSWORD; in production the note is committed to
// GITHUB_REPO (default soilmilk/studiobydu.co, branch main) with GITHUB_TOKEN, which redeploys the
// site. In development, with no token, it is written to the local file instead.

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const REPO = process.env.GITHUB_REPO ?? "soilmilk/studiobydu.co";
const BRANCH = process.env.GITHUB_BRANCH ?? "main";
const MAX = 200_000;

async function commit(rel: string, src: string) {
  const token = process.env.GITHUB_TOKEN;
  const file = `app/content/mind/notes/${rel}.md`;
  if (!token) {
    if (process.env.NODE_ENV === "production") throw new Error("GITHUB_TOKEN is not set on the server");
    const abs = path.join(NOTES_DIR, `${rel}.md`);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, src);
    return;
  }
  const url = `https://api.github.com/repos/${REPO}/contents/${file}`;
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "User-Agent": "brain-dump-editor",
  };
  const cur = await fetch(`${url}?ref=${BRANCH}`, { headers, cache: "no-store" });
  const sha = cur.ok ? ((await cur.json()) as { sha: string }).sha : undefined;
  const res = await fetch(url, {
    method: "PUT",
    headers,
    body: JSON.stringify({
      message: `Edit note: ${rel}`,
      content: Buffer.from(src, "utf8").toString("base64"),
      branch: BRANCH,
      ...(sha ? { sha } : {}),
    }),
  });
  if (!res.ok) throw new Error(`GitHub said ${res.status}: ${(await res.text()).slice(0, 200)}`);
}

export async function POST(req: Request) {
  let body: { password?: unknown; path?: unknown; src?: unknown; check?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  const denied = await checkPassword(req, body.password);
  if (denied) return denied;
  if (body.check) return NextResponse.json({ ok: true });

  const rel = body.path;
  const src = body.src;
  if (typeof rel !== "string" || !leafPaths().has(rel)) {
    return NextResponse.json({ error: "Unknown note" }, { status: 400 });
  }
  if (typeof src !== "string" || src.length > MAX) {
    return NextResponse.json({ error: "Note is missing or too long" }, { status: 400 });
  }
  try {
    await commit(rel, src.trim() + "\n");
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
