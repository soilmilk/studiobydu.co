"use client";

import { useEffect, useState } from "react";
import { sound } from "@/lib/sound";

/** A small speaker in the corner that turns the ambient music and fairy sounds on and off. */
export default function SoundToggle() {
  const [on, setOn] = useState(false);

  useEffect(() => {
    const off = sound.subscribe(setOn);
    sound.restore();
    setOn(sound.isOn());
    return () => {
      off();
    };
  }, []);

  return (
    <button
      type="button"
      onClick={() => sound.set(!on)}
      aria-pressed={on}
      aria-label={on ? "Turn sound off" : "Turn sound on"}
      title={on ? "sound off" : "sound on"}
      className="fixed bottom-4 right-4 z-20 rounded-full p-2 text-neutral-400 transition-colors hover:text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 dark:text-neutral-500 dark:hover:text-white"
    >
      <svg
        viewBox="0 0 24 24"
        width="20"
        height="20"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" />
        {on ? (
          <>
            <path d="M15.5 9.2a4 4 0 0 1 0 5.6" />
            <path d="M18 6.8a7.4 7.4 0 0 1 0 10.4" />
          </>
        ) : (
          <path d="M16 9.5l5 5M21 9.5l-5 5" />
        )}
      </svg>
    </button>
  );
}
