import Image from "next/image";
import LocalTime from "./components/LocalTime";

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
  return (
    <div className="font-sans">
      <div className="mx-auto max-w-2xl px-6 py-20 text-[17px] leading-relaxed">
        <div className="flex items-center justify-between gap-6">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">
              Anthony Du <span className="font-normal text-neutral-500">(杜安东)</span>
            </h1>
            <p className="mt-2">
              CS + Math @ <A href="https://www.stanford.edu">Stanford</A>{" "}
              <span aria-hidden className="mx-1 text-neutral-400">|</span> Incoming MTS at{" "}
              <A href="https://axiommath.ai/">Axiom</A>
            </p>
            <LocalTime />
          </div>
          <Image
            src="/media/boy-outline.png"
            alt="Line drawing of a boy asleep at a desk"
            width={1254}
            height={1254}
            priority
            className="h-auto w-32 shrink-0 invert dark:invert-0 sm:w-40"
          />
        </div>

        <div className="mt-10 space-y-5">
          <p>I grew up in the{" "}
            <A href="https://www.virginia.org/blog/post/insiders-guide-southwest-virginia/">Appalachian Mountains</A>, and now am based in Palo Alto, CA.</p>
          <p>
            Previously I was at Midas, where I worked on RL post-training, agentic theorem-proving, and formal
            systems. Some highlights include our{" "}
            <A href="https://mi.inc/blog/midas-prover-imo-2026">IMO 2026 fullsolve</A> and{" "}
            <A href="https://mi.inc/blog/midas-prover-solves-putnambench">PutnamBench</A> results (672/672). I was also a part of the{" "}
            <A href="https://rossprogram.org/">Ross Mathematics Program</A> (&apos;24).
          </p>
          <p>
            Before that, I helped launch an esports league that went viral (shoutout{" "}
            <A href="https://www.instagram.com/andrewjiohkang/">@andrewjiohkang</A>). In high school, I built{" "}
            <A href="https://micahsbackpack.org/mobile-app/">mobile apps</A> from scratch and{" "}
            <A href="https://www.youtube.com/watch?v=hzuFOeITSY0">stole sinks</A> from school bathrooms. Our{" "}
            <A href="https://mualphatheta.org/">ΜΑΘ chapter</A> also became the largest club in school history.
          </p>
          <p>Currently interested in early-stage startups, AI infrastructure, and renewable energy.</p>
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
      </div>
    </div>
  );
}
