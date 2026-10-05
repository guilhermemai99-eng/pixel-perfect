"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  setProfilePrivacy,
  upsertManualPr,
} from "@/app/actions/identity";
import { StravaConnectButton } from "@/app/components/strava-connect-button";
import { PrivacyPicker } from "@/app/components/privacy-picker";
import { PR_DEFAULT_SECONDS, TimeDial } from "@/app/components/pr-picker";
import { disconnectStrava, syncStravaNow } from "@/app/actions/strava";
import { respondFollowRequest } from "@/app/actions/follow";
import {
  DISTANCE_LABEL,
  PR_DISTANCES,
  formatPrTime,
  type PrDistance,
} from "@/lib/athlete-score";

export function PrivacyToggle({ isPublic }: { isPublic: boolean }) {
  const router = useRouter();
  const [value, setValue] = useState(isPublic);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function choose(next: boolean) {
    startTransition(async () => {
      setError(null);
      const result = await setProfilePrivacy(next);
      if (result.error) {
        setError(result.error);
        return;
      }
      setValue(next);
      router.refresh();
    });
  }

  return (
    <section className="identity-panel">
      <h2 className="identity-panel-title">Who can see you</h2>
      <PrivacyPicker value={value} disabled={pending} onChange={(next) => next !== value && choose(next)} />
      {error ? <p className="form-error">{error}</p> : null}
    </section>
  );
}

export function PrEditor({
  prs,
}: {
  prs: { distance_key: string; time_seconds: number; source: string }[];
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const byKey = new Map(prs.map((pr) => [pr.distance_key, pr]));
  const [open, setOpen] = useState<PrDistance | null>(null);
  const [draft, setDraft] = useState(0);

  function edit(distance: PrDistance) {
    if (open === distance) return setOpen(null);
    const existing = byKey.get(distance);
    setDraft(existing ? Number(existing.time_seconds) : PR_DEFAULT_SECONDS[distance]);
    setOpen(distance);
    setError(null);
  }

  function save(distance: PrDistance) {
    startTransition(async () => {
      setError(null);
      const result = await upsertManualPr(distance, formatPrTime(draft));
      if (result.error) {
        setError(result.error);
        return;
      }
      setOpen(null);
      router.refresh();
    });
  }

  return (
    <section className="identity-panel">
      <p className="meta">Personal records</p>
      <h2 className="identity-panel-title">Your marks</h2>
      <ul className="pr-list">
        {PR_DISTANCES.map((distance) => {
          const existing = byKey.get(distance);
          const isOpen = open === distance;
          return (
            <li key={distance} className={isOpen ? "pr-row is-open" : "pr-row"}>
              <button type="button" className="pr-row-toggle" aria-expanded={isOpen} onClick={() => edit(distance)}>
                <strong>{DISTANCE_LABEL[distance]}</strong>
                <span className="meta">
                  {existing
                    ? `${formatPrTime(existing.time_seconds)} · ${existing.source === "strava" ? "Strava" : "Manual"}`
                    : "Add +"}
                </span>
              </button>
              {isOpen ? (
                <div className="pr-dial-card">
                  <TimeDial distance={distance} seconds={draft} onChange={setDraft} />
                  <button className="btn primary btn-xl" type="button" disabled={pending} onClick={() => save(distance)}>
                    {pending ? "Saving…" : `Save ${formatPrTime(draft)}`}
                  </button>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
      {error ? <p className="form-error">{error}</p> : null}
    </section>
  );
}

export function StravaPanel({
  connected,
  configured,
  canReadActivities,
  notice = null,
  initialError = null,
}: {
  connected: boolean;
  configured: boolean;
  canReadActivities: boolean;
  notice?: string | null;
  initialError?: string | null;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(initialError);
  const [pending, startTransition] = useTransition();

  function disconnect() {
    startTransition(async () => {
      setError(null);
      const result = await disconnectStrava();
      if (result.error) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  function sync() {
    startTransition(async () => {
      setError(null);
      const result = await syncStravaNow();
      if (result.error) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <section className="identity-panel">
      <p className="meta">Strava</p>
      <h2 className="identity-panel-title">Miles from elsewhere</h2>
      <p className="lede">
        Connect to import running activities and verified PRs. Tokens never
        leave the server.
      </p>
      {notice ? <p className="meta banner-ok">{notice}</p> : null}
      {connected ? (
        <>
          {canReadActivities ? <p className="rsvp-in-pop success-chip">CONNECTED ✓</p> : null}
          {!canReadActivities ? (
            <p className="form-error">
              Allow activity access to import your runs.
            </p>
          ) : null}
          <div className="form-actions">
            {canReadActivities ? (
              <button
                className="btn primary"
                type="button"
                disabled={pending}
                onClick={sync}
              >
                Sync now
              </button>
            ) : (
              <StravaConnectButton label="Reauthorize Strava" />
            )}
            <button
              className="btn"
              type="button"
              disabled={pending}
              onClick={disconnect}
            >
              Disconnect Strava
            </button>
          </div>
        </>
      ) : configured ? (
        <StravaConnectButton />
      ) : (
        <p className="meta">Strava is not configured on this environment.</p>
      )}
      {error ? <p className="form-error">{error}</p> : null}
    </section>
  );
}

export function FollowRequests({
  requests,
}: {
  requests: {
    follower_id: string;
    display_name: string;
    handle: string;
  }[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  if (requests.length === 0) return null;

  function respond(id: string, accept: boolean) {
    startTransition(async () => {
      await respondFollowRequest(id, accept);
      router.refresh();
    });
  }

  return (
    <section className="identity-panel">
      <p className="meta">Follow requests</p>
      <ul className="follow-request-list">
        {requests.map((row) => (
          <li key={row.follower_id}>
            <div>
              <strong>{row.display_name}</strong>
              <p className="meta">@{row.handle}</p>
            </div>
            <div className="form-actions">
              <button
                className="btn primary"
                type="button"
                disabled={pending}
                onClick={() => respond(row.follower_id, true)}
              >
                Accept
              </button>
              <button
                className="btn"
                type="button"
                disabled={pending}
                onClick={() => respond(row.follower_id, false)}
              >
                Decline
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ScoreExplain({
  score,
  contributions,
}: {
  score: number | null;
  contributions: {
    distanceKey: PrDistance;
    score: number;
    timeSeconds: number;
  }[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <section className="score-block">
      <p className="meta">Athlete score</p>
      <p className="score-value">
        {score === null ? "—" : String(score).padStart(3, "0")}
        {score !== null ? <span className="score-denom"> / 100</span> : null}
      </p>
      <p className="lede">
        Based on your verified running performances — not a judgment of worth.
      </p>
      <button
        className="btn btn-link"
        type="button"
        onClick={() => setOpen((v) => !v)}
      >
        How is this calculated?
      </button>
      {open ? (
        <div className="score-sheet">
          <p className="lede">
            Each distance is scored against an open elite reference, then
            weighted among the distances you have. Missing distances are
            omitted — never invented.
          </p>
          {contributions.length === 0 ? (
            <p className="meta">Add a PR or connect Strava to unlock a score.</p>
          ) : (
            <ul className="pr-list">
              {contributions.map((row) => (
                <li key={row.distanceKey}>
                  <span>{DISTANCE_LABEL[row.distanceKey]}</span>
                  <strong>{row.score}</strong>
                  <em>{formatPrTime(row.timeSeconds)}</em>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </section>
  );
}
