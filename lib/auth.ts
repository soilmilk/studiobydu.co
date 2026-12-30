import { createHash, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";

// The brain-dump password (NOTES_PASSWORD), shared by reading the notes and editing them.
// Wrong guesses per address: after 5, locked for 15 minutes. Kept in memory, so per server instance;
// with a short numeric password this slows guessing a lot but doesn't make it impossible.
const fails = new Map<string, { n: number; until: number }>();

const digest = (s: string) => createHash("sha256").update(s).digest();

/** null if the password is right; otherwise the error response to send back. */
export async function checkPassword(req: Request, given: unknown): Promise<NextResponse | null> {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const now = Date.now();
  const f = fails.get(ip);
  if (f && f.until > now) {
    return NextResponse.json({ error: "Too many wrong passwords. Try again later." }, { status: 429 });
  }
  const real = process.env.NOTES_PASSWORD;
  if (!real) {
    return NextResponse.json({ error: "Not set up yet: NOTES_PASSWORD is missing on the server." }, { status: 503 });
  }
  if (typeof given === "string" && timingSafeEqual(digest(given), digest(real))) {
    fails.delete(ip);
    return null;
  }
  const expired = f && f.until !== 0 && f.until <= now; // a lockout that ran out starts over
  const n = (f && !expired ? f.n : 0) + 1;
  fails.set(ip, { n, until: n >= 5 ? now + 15 * 60_000 : 0 });
  await new Promise((r) => setTimeout(r, 600));
  return NextResponse.json({ error: "Wrong password" }, { status: 401 });
}
