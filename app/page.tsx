import "katex/dist/katex.min.css";
import BrainZoom from "./components/mind/BrainZoom";
import { loadMind } from "@/lib/mind";
import LocalTime from "./components/LocalTime";
import SkyFairy from "./components/SkyFairy";
import SoundToggle from "./components/SoundToggle";

const link = "text-blue-600 hover:underline dark:text-blue-400";

function A({ href, children }: { href: string; children: React.ReactNode }) {
  const external = !href.startsWith("mailto:");
  return (
    <a
      href={href}
      className={link}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {children}
    </a>
  );
}

export default function HomePage() {
  const mind = loadMind();
  return (
    <div className="relative font-sans">
      <SkyFairy />
      <SoundToggle />
      <div className="mx-auto max-w-2xl px-6 py-20 text-[17px] leading-relaxed">
        <div data-fairy-sky className="flex items-center justify-between gap-6">
          <div>
            <h1 data-perch="text" className="text-3xl font-semibold tracking-tight">
              Anthony Du <span className="font-normal text-neutral-500">(杜安东)</span>
            </h1>
            <p className="mt-2">
              CS + Math @ <A href="https://www.stanford.edu">Stanford</A>{" "}
              <span aria-hidden className="mx-1 text-neutral-400">|</span> Incoming MTS at{" "}
              <A href="https://axiommath.ai/">Axiom</A>
            </p>
            <LocalTime />
          </div>
          <BrainZoom mind={mind} />
        </div>

        <div className="mt-10 space-y-5">
          <p>I grew up in the{" "}
            <A href="https://www.virginia.org/blog/post/insiders-guide-southwest-virginia/">Appalachian Mountains</A>, and now am based in Palo Alto, CA.</p>
          <p>
            Previously I was at Midas, where I worked on RL post-training, agentic theorem-proving, and formal
            systems. Some highlights include our{" "}
            <A href="https://mi.inc/blog/midas-prover-imo-2026">IMO 2026 fullsolve</A> and{" "}
            <A href="https://mi.inc/blog/midas-prover-solves-putnambench">PutnamBench</A> results (672/672). I was also a part of the{" "}
            <A href="https://rossprogram.org/">Ross Math Program</A> (&apos;24).
          </p>
          <p>
            Before that, I helped launch an esports league that went viral (shoutout{" "}
            <A href="https://www.instagram.com/andrewjiohkang/">@andrewjiohkang</A>). Currently interested in
            early-stage startups, AI infrastructure, and renewable energy.
          </p>
          <p>
            Reach me at <A href="mailto:apdu@stanford.edu">apdu@stanford.edu</A>
          </p>
        </div>

        <figure className="mt-12 border-l-2 border-neutral-300 pl-4 text-neutral-700 dark:border-neutral-700 dark:text-neutral-300">
          <blockquote>
            &ldquo;Specialisation is for insects. I don&apos;t believe in this model of trying to focus your life
            down one thing. You&apos;ve got one life just do everything you want.&rdquo;
          </blockquote>
          <figcaption className="mt-2 text-neutral-500">― Naval Ravikant</figcaption>
        </figure>

        <div className="mt-8 flex items-center gap-4 text-neutral-300 dark:text-neutral-600">
          <a
            href="https://www.linkedin.com/in/ravenor-davion/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="LinkedIn"
            className="transition-colors hover:text-neutral-500 dark:hover:text-neutral-400"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z" />
            </svg>
          </a>
          <a
            href="https://www.instagram.com/anth0nydu/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Instagram"
            className="transition-colors hover:text-neutral-500 dark:hover:text-neutral-400"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <rect x="2" y="2" width="20" height="20" rx="5.5" />
              <circle cx="12" cy="12" r="4.4" />
              <circle cx="17.6" cy="6.4" r="0.6" fill="currentColor" stroke="none" />
            </svg>
          </a>
        </div>
      </div>
    </div>
  );
}
