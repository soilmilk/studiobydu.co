"use client";

import { useEffect, useState } from "react";

const fmt = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Los_Angeles",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

function now() {
  return fmt.format(new Date()).replace("AM", "am").replace("PM", "pm");
}

export default function LocalTime() {
  // Rendered after mount so the server's clock never mismatches the visitor's.
  const [time, setTime] = useState<string | null>(null);

  useEffect(() => {
    setTime(now());
    const id = setInterval(() => setTime(now()), 15_000);
    return () => clearInterval(id);
  }, []);

  return (
    <p className="mt-1 min-h-[1.5em] text-[15px] text-neutral-400 dark:text-neutral-500">
      {time && `${time} in Palo Alto, California`}
    </p>
  );
}
