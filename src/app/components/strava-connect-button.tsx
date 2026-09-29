import { useState } from "react";
import { startStravaConnect } from "@/lib/strava.functions";

export function StravaConnectButton({ className = "btn primary", label = "Connect with Strava" }: { className?: string; label?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function connect() {
    setBusy(true);
    setError("");
    // Open during the click so browsers don't block it; Strava can't load inside frames.
    const popup = window.open("", "pulse-strava", "width=600,height=760");
    try {
      const result = await startStravaConnect({ data: { origin: window.location.origin, popup: Boolean(popup) } });
      if (!result.url) {
        popup?.close();
        setError(result.error ?? "Could not start Strava.");
        setBusy(false);
        return;
      }
      if (!popup) {
        window.location.href = result.url;
        return;
      }
      popup.location.href = result.url;
      const outcome = await new Promise<{ ok: boolean; target: string } | null>((resolve) => {
        const onMessage = (e: MessageEvent) => {
          if (e.origin !== window.location.origin || e.source !== popup || e.data?.type !== "pulse-strava") return;
          done({ ok: Boolean(e.data.ok), target: String(e.data.target) });
        };
        const poll = window.setInterval(() => popup.closed && done(null), 500);
        function done(v: { ok: boolean; target: string } | null) {
          window.removeEventListener("message", onMessage);
          window.clearInterval(poll);
          resolve(v);
        }
        window.addEventListener("message", onMessage);
      });
      if (!outcome) {
        setError("Strava window was closed before connecting.");
      } else if (outcome.target.startsWith(window.location.origin)) {
        window.location.href = outcome.target;
        return;
      }
    } catch {
      popup?.close();
      setError("Could not start Strava.");
    }
    setBusy(false);
  }

  return (
    <>
      <button className={className} type="button" disabled={busy} onClick={connect}>
        {busy ? "Waiting for Strava…" : label}
      </button>
      {error ? <p className="form-error">{error}</p> : null}
    </>
  );
}
