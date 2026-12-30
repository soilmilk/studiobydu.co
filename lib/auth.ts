import { createHash, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";

// The brain-dump password (NOTES_PASSWORD, or the default below), shared by reading the notes and editing them.
// Wrong guesses per address: after 5, locked for 15 minutes. Kept in memory, so per server instance;
// with a short numeric password this slows guessing a lot but doesn't make it impossible.
const fails = new Map<string, { n: number; until: number }>();

const digest = (s: string) => createHash("sha256").update(s).digest();

// SHA-256 of the default password, used when NOTES_PASSWORD isn't set on the server. Setting
// NOTES_PASSWORD overrides it. A short number like this can be recovered from its hash, so treat it as
// a lock on the front door, not a safe.
const DEFAULT_HASH = Buffer.from("10f457cc1d5220a0ca421bdc3ba55a16e1066f36689c65afcc7b1dca6d6189c6", "hex");

/** null if the password is right; otherwise the error response to send back. */
export async function checkPassword(req: Request, given: unknown): Promise<NextResponse | null> {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const now = Date.now();
  const f = fails.get(ip);
  if (f && f.until > now) {
    return NextResponse.json({ error: "Too many wrong passwords. Try again later." }, { status: 429 });
  }
  const real = process.env.NOTES_PASSWORD;
  const want = real ? digest(real) : DEFAULT_HASH;
  if (typeof given === "string" && timingSafeEqual(digest(given), want)) {
    fails.delete(ip);
    return null;
  }
  const expired = f && f.until !== 0 && f.until <= now; // a lockout that ran out starts over
  const n = (f && !expired ? f.n : 0) + 1;
  fails.set(ip, { n, until: n >= 5 ? now + 15 * 60_000 : 0 });
  await new Promise((r) => setTimeout(r, 600));
  return NextResponse.json({ error: "Wrong password" }, { status: 401 });
}
