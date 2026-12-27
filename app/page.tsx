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
            href="https://www.linkedin.com/in/anthonypdu/"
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
            href="https://github.com/soilmilk"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub"
            className="transition-colors hover:text-neutral-500 dark:hover:text-neutral-400"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 .3a12 12 0 0 0-3.8 23.38c.6.12.82-.26.82-.57v-2c-3.34.73-4.04-1.6-4.04-1.6-.55-1.4-1.34-1.77-1.34-1.77-1.08-.74.09-.73.09-.73 1.2.09 1.83 1.24 1.83 1.24 1.07 1.83 2.8 1.3 3.49 1 .1-.78.42-1.3.76-1.6-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.13-.3-.54-1.52.11-3.18 0 0 1-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.28-1.55 3.29-1.23 3.29-1.23.65 1.66.24 2.88.12 3.18.77.84 1.23 1.91 1.23 3.22 0 4.61-2.8 5.62-5.48 5.92.43.37.82 1.1.82 2.22v3.29c0 .32.21.7.82.58A12 12 0 0 0 12 .3" />
            </svg>
          </a>
        </div>
      </div>
    </div>
  );
}
