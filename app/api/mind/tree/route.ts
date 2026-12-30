import { NextResponse } from "next/server";
import { checkPassword } from "@/lib/auth";
import { loadMind } from "@/lib/mind";

// The brain dump itself (every pill and note), handed out only for the right password. It is not
// built into the page, so it can't be read from the page source.

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let body: { password?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  const denied = await checkPassword(req, body.password);
  if (denied) return denied;
  return NextResponse.json({ mind: loadMind() }, { headers: { "Cache-Control": "no-store" } });
}
