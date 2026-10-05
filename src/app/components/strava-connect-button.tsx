import { useState } from "react";
import { startStravaConnect } from "@/lib/strava.functions";

export function StravaConnectButton({
  className = "btn primary",
  label = "Connect with Strava",
}: {
  className?: string;
  label?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function connect() {
    setBusy(true);
    setError("");
    try {
      const result = await startStravaConnect({
        data: { origin: window.location.origin, next: window.location.pathname },
      });
      if (!result.url) {
        setError(result.error ?? "Could not start Strava.");
        setBusy(false);
        return;
      }
      window.location.assign(result.url);
    } catch {
      setError("Could not start Strava.");
      setBusy(false);
    }
  }

  return (
    <>
      <button className={className} type="button" disabled={busy} onClick={connect}>
        {busy ? "Opening Strava…" : label}
      </button>
      {error ? <p className="form-error">{error}</p> : null}
    </>
  );
}
