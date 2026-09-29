"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

function headlineFor(hour: number): string {
  if (hour < 5) return "LATE ONE.";
  if (hour < 12) return "GOOD MORNING.";
  if (hour < 18) return "STILL GOT A RUN IN YOU?";
  return "ONE MORE RUN?";
}

export function HomeGreeting() {
  const [hour, setHour] = useState<number | null>(null);
  const [name, setName] = useState<string | null>(null);

  useEffect(() => {
    setHour(new Date().getHours());
    let active = true;
    void (async () => {
      const { data } = await supabase.auth.getUser();
      const id = data.user?.id;
      if (!id) return;
      const { data: profile } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("id", id)
        .maybeSingle();
      const first = (profile?.display_name as string | undefined)
        ?.trim()
        .split(/\s+/)[0];
      if (active && first) setName(first);
    })();
    return () => {
      active = false;
    };
  }, []);

  const headline = hour === null ? "YOUR PEOPLE." : headlineFor(hour);

  return (
    <section className="home-compact">
      <p className="home-kicker">
        {name ? `${name} · Your people` : "Your people"}
      </p>
      <h1 className="home-headline home-greeting" key={headline}>
        {headline}
      </h1>
      <p className="home-support">
        Runs from people you follow — not every run on the planet.
      </p>
    </section>
  );
}
