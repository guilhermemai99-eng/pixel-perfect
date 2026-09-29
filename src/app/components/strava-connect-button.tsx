import { useState } from "react";
import { startStravaConnect } from "@/lib/strava.functions";

export function StravaConnectButton({ className = "btn primary", label = "Connect with Strava" }: { className?: string; label?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <>
      <button
        className={className}
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError("");
          try {
            const result = await startStravaConnect({ data: { origin: window.location.origin } });
            if (result.url) {
              window.location.href = result.url;
              return;
            }
            setError(result.error ?? "Could not start Strava.");
          } catch {
            setError("Could not start Strava.");
          }
          setBusy(false);
        }}
      >
        {busy ? "Opening Strava…" : label}
      </button>
      {error ? <p className="form-error">{error}</p> : null}
    </>
  );
}
