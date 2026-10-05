"use client";

import { PrivacyPicker } from "@/app/components/privacy-picker";
import Link from "next/link";
import { StravaConnectButton } from "@/app/components/strava-connect-button";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import {
  checkHandleAvailable,
  saveOnboarding,
  upsertManualPr,
} from "@/app/actions/identity";
import { PR_DISTANCES, formatPrTime, type PrDistance } from "@/lib/athlete-score";
import { PrPicker } from "@/app/components/pr-picker";
import {
  ONBOARDING_DISTANCES,
  ONBOARDING_EXPERIENCE,
  ONBOARDING_TAGS,
} from "@/lib/onboarding-options";
import { Avatar } from "@/app/components/avatar";
import { compressAvatarFile } from "@/lib/avatar-image";
import { uploadAvatar } from "@/app/actions/avatar";
import { validateAvatarFileMeta } from "@/lib/avatar";
import { formatPace } from "@/lib/pace";

type ProfileSeed = {
  id: string;
  display_name: string;
  handle: string;
  avatar_path: string | null;
  location_name: string | null;
  experience_band: string | null;
  typical_distance: string | null;
  typical_pace_seconds: number | null;
  running_tags: string[] | null;
  is_public: boolean;
  onboarding_step: string | null;
};

const STEPS = [
  "intro",
  "name",
  "handle",
  "photo",
  "location",
  "experience",
  "distance",
  "pace",
  "prs",
  "tags",
  "privacy",
  "strava",
  "done",
] as const;

type Step = (typeof STEPS)[number];

function startStep(profile: ProfileSeed, justConnected: boolean): Step {
  if (justConnected) return "strava";
  const raw = profile.onboarding_step;
  if (raw && (STEPS as readonly string[]).includes(raw) && raw !== "done") {
    return raw as Step;
  }
  return "intro";
}

export function OnboardingFlow({
  profile,
  stravaConfigured,
  stravaConnected,
  stravaCanRead,
  initialError = null,
  justConnected = false,
}: {
  profile: ProfileSeed;
  stravaConfigured: boolean;
  stravaConnected: boolean;
  stravaCanRead: boolean;
  initialError?: string | null;
  justConnected?: boolean;
}) {
  const router = useRouter();
  const [step, setStep] = useState<Step>(() => startStep(profile, justConnected));
  const [error, setError] = useState<string | null>(initialError);
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState(profile.display_name);
  const [handle, setHandle] = useState(profile.handle);
  const [handleOk, setHandleOk] = useState<boolean | null>(null);
  const [location, setLocation] = useState(profile.location_name ?? "");
  const [experience, setExperience] = useState(profile.experience_band ?? "");
  const [distance, setDistance] = useState(profile.typical_distance ?? "");
  const [paceUnknown, setPaceUnknown] = useState(!profile.typical_pace_seconds);
  const [paceMin, setPaceMin] = useState(
    profile.typical_pace_seconds
      ? Math.floor(profile.typical_pace_seconds / 60)
      : 5,
  );
  const [paceSec, setPaceSec] = useState(
    profile.typical_pace_seconds ? profile.typical_pace_seconds % 60 : 30,
  );
  const [tags, setTags] = useState<string[]>(profile.running_tags ?? []);
  const [isPublic, setIsPublic] = useState(profile.is_public);
  const [avatarPath, setAvatarPath] = useState(profile.avatar_path);
  const [uploading, setUploading] = useState(false);
  const [prDrafts, setPrDrafts] = useState<Partial<Record<PrDistance, number>>>({});
  const [prsUnknown, setPrsUnknown] = useState(false);

  const index = STEPS.indexOf(step);
  const progress = useMemo(
    () => Math.round(((index + 1) / STEPS.length) * 100),
    [index],
  );

  function go(next: Step) {
    setError(null);
    setStep(next);
    startTransition(async () => {
      await saveOnboarding({ step: next });
    });
  }

  function back() {
    if (index <= 0) return;
    go(STEPS[index - 1]!);
  }

  async function continueFrom(current: Step) {
    setError(null);
    if (current === "intro") {
      go("name");
      return;
    }
    if (current === "name") {
      const result = await saveOnboarding({
        step: "handle",
        display_name: name,
      });
      if (result.error) {
        setError(result.error);
        return;
      }
      go("handle");
      return;
    }
    if (current === "handle") {
      const avail = await checkHandleAvailable(handle);
      if (!avail.available) {
        setError(avail.error || "That @ is taken.");
        setHandleOk(false);
        return;
      }
      const result = await saveOnboarding({
        step: "photo",
        handle: avail.handle,
      });
      if (result.error) {
        setError(result.error);
        return;
      }
      setHandle(avail.handle);
      setHandleOk(true);
      go("photo");
      return;
    }
    if (current === "photo") {
      go("location");
      return;
    }
    if (current === "location") {
      const result = await saveOnboarding({
        step: "experience",
        location_name: location,
      });
      if (result.error) {
        setError(result.error);
        return;
      }
      go("experience");
      return;
    }
    if (current === "experience") {
      if (!experience) {
        setError("Pick one.");
        return;
      }
      const result = await saveOnboarding({
        step: "distance",
        experience_band: experience,
      });
      if (result.error) {
        setError(result.error);
        return;
      }
      go("distance");
      return;
    }
    if (current === "distance") {
      if (!distance) {
        setError("Pick one.");
        return;
      }
      const result = await saveOnboarding({
        step: "pace",
        typical_distance: distance,
      });
      if (result.error) {
        setError(result.error);
        return;
      }
      go("pace");
      return;
    }
    if (current === "pace") {
      const seconds = paceUnknown ? null : paceMin * 60 + paceSec;
      const result = await saveOnboarding({
        step: "prs",
        typical_pace_seconds: seconds,
      });
      if (result.error) {
        setError(result.error);
        return;
      }
      go("prs");
      return;
    }
    if (current === "prs") {
      if (!prsUnknown) {
        for (const distance of PR_DISTANCES) {
          const secs = prDrafts[distance];
          if (secs === undefined) continue;
          const raw = formatPrTime(secs);
          const result = await upsertManualPr(distance, raw);
          if (result.error) {
            setError(`${distance}: ${result.error}`);
            return;
          }
        }
      }
      const result = await saveOnboarding({ step: "tags" });
      if (result.error) {
        setError(result.error);
        return;
      }
      go("tags");
      return;
    }
    if (current === "tags") {
      const result = await saveOnboarding({
        step: "privacy",
        running_tags: tags,
      });
      if (result.error) {
        setError(result.error);
        return;
      }
      go("privacy");
      return;
    }
    if (current === "privacy") {
      const result = await saveOnboarding({
        step: "strava",
        is_public: isPublic,
      });
      if (result.error) {
        setError(result.error);
        return;
      }
      go("strava");
      return;
    }
    if (current === "strava") {
      go("done");
      return;
    }
    if (current === "done") {
      const result = await saveOnboarding({ complete: true, step: "done" });
      if (result.error) {
        setError(result.error);
        return;
      }
      router.replace("/");
      router.refresh();
    }
  }

  async function onPhoto(file: File | null) {
    if (!file) return;
    const meta = validateAvatarFileMeta({
      type: file.type,
      size: file.size,
      name: file.name,
    });
    if (meta) {
      setError(meta);
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const variants = await compressAvatarFile(file);
      const formData = new FormData();
      for (const [size, blob] of Object.entries(variants)) {
        formData.append(
          `avatar_${size}`,
          new File([blob], `${size}.webp`, { type: "image/webp" }),
        );
      }
      const result = await uploadAvatar(formData);
      if (result.error) {
        setError(result.error);
        return;
      }
      setAvatarPath(result.avatarPath ?? profile.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="onboarding">
      <div className="onboarding-progress" aria-hidden>
        <span style={{ width: `${progress}%` }} />
      </div>
      <p className="meta">
        Step {index + 1} / {STEPS.length}
      </p>

      {step === "intro" ? (
        <section className="onboarding-panel" key={step}>
          <h1>FIRST THINGS FIRST.</h1>
          <p className="lede">Let&apos;s build your running identity.</p>
        </section>
      ) : null}

      {step === "name" ? (
        <section className="onboarding-panel" key={step}>
          <h1>WHO ARE YOU?</h1>
          <label>
            <span className="meta">Name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </label>
        </section>
      ) : null}

      {step === "handle" ? (
        <section className="onboarding-panel" key={step}>
          <h1>CLAIM YOUR @.</h1>
          <label>
            <span className="meta">Username</span>
            <input
              value={handle}
              onChange={(e) => {
                setHandle(e.target.value);
                setHandleOk(null);
              }}
              onBlur={() => {
                void checkHandleAvailable(handle).then((r) => {
                  setHandle(r.handle);
                  setHandleOk(r.available);
                  if (!r.available && r.error) setError(r.error);
                });
              }}
            />
          </label>
          {handleOk === true ? <p className="meta">Available.</p> : null}
        </section>
      ) : null}

      {step === "photo" ? (
        <section className="onboarding-panel" key={step}>
          <h1>PUT A FACE TO THE PACE.</h1>
          <Avatar
            name={name}
            userId={profile.id}
            avatarPath={avatarPath}
            size="xl"
            loading={uploading}
            expandable
            alt={name}
          />
          <div className="form-actions">
            <label className="btn">
              Upload photo
              <input
                className="sr-only"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => void onPhoto(e.target.files?.[0] ?? null)}
              />
            </label>
            <button className="btn" type="button" onClick={() => go("location")}>
              Keep PULSE mark
            </button>
          </div>
        </section>
      ) : null}

      {step === "location" ? (
        <section className="onboarding-panel" key={step}>
          <h1>WHERE DO YOU RUN?</h1>
          <p className="lede">City or area — never exact pin on your public profile.</p>
          <label>
            <span className="meta">Place</span>
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Porto"
            />
          </label>
        </section>
      ) : null}

      {step === "experience" ? (
        <section className="onboarding-panel" key={step}>
          <h1>HOW LONG HAVE YOU BEEN RUNNING?</h1>
          <div className="choice-grid">
            {ONBOARDING_EXPERIENCE.map((value) => (
              <button
                key={value}
                type="button"
                className={experience === value ? "btn primary" : "btn"}
                onClick={() => setExperience(value)}
              >
                {value === "new"
                  ? "New"
                  : value === "<1y"
                    ? "< 1 year"
                    : value === "1-3y"
                      ? "1–3 years"
                      : value === "3-5y"
                        ? "3–5 years"
                        : "5+ years"}
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {step === "distance" ? (
        <section className="onboarding-panel" key={step}>
          <h1>WHAT DO YOU RUN?</h1>
          <div className="choice-grid">
            {ONBOARDING_DISTANCES.map((value) => (
              <button
                key={value}
                type="button"
                className={distance === value ? "btn primary" : "btn"}
                onClick={() => setDistance(value)}
              >
                {value === "depends" ? "It depends" : value.toUpperCase()}
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {step === "pace" ? (
        <section className="onboarding-panel" key={step}>
          <h1>HOW FAST?</h1>
          {!paceUnknown ? (
            <p className="run-card-pace">
              {formatPace(paceMin * 60 + paceSec)}
              <span className="run-card-pace-unit"> /km</span>
            </p>
          ) : (
            <p className="lede">No problem — you can set this later.</p>
          )}
          <div className="form-actions">
            <label>
              <span className="meta">Min</span>
              <input
                type="number"
                min={3}
                max={10}
                value={paceMin}
                disabled={paceUnknown}
                onChange={(e) => setPaceMin(Number(e.target.value))}
              />
            </label>
            <label>
              <span className="meta">Sec</span>
              <input
                type="number"
                min={0}
                max={59}
                value={paceSec}
                disabled={paceUnknown}
                onChange={(e) => setPaceSec(Number(e.target.value))}
              />
            </label>
          </div>
          <button
            className={paceUnknown ? "btn primary" : "btn"}
            type="button"
            onClick={() => setPaceUnknown((v) => !v)}
          >
            {paceUnknown ? "I don't know yet" : "Clear — I don't know"}
          </button>
        </section>
      ) : null}

      {step === "prs" ? (
        <section className="onboarding-panel" key={step}>
          <h1>YOUR BEST TIMES?</h1>
          <p className="lede">Only the ones you know. Tap, then nudge the time.</p>
          {!prsUnknown ? (
            <PrPicker value={prDrafts} onChange={setPrDrafts} />
          ) : (
            <p className="lede">No marks yet — you can add them later.</p>
          )}
          <button
            className={prsUnknown ? "btn primary" : "btn"}
            type="button"
            onClick={() => setPrsUnknown((v) => !v)}
          >
            I don&apos;t know
          </button>
        </section>
      ) : null}

      {step === "tags" ? (
        <section className="onboarding-panel" key={step}>
          <h1>WHAT KIND OF RUNNER ARE YOU?</h1>
          <p className="lede">Pick what fits. Multiple ok.</p>
          <div className="choice-grid">
            {ONBOARDING_TAGS.map((tag) => {
              const on = tags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  className={on ? "btn primary" : "btn"}
                  onClick={() =>
                    setTags((prev) =>
                      on ? prev.filter((t) => t !== tag) : [...prev, tag],
                    )
                  }
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      {step === "privacy" ? (
        <section className="onboarding-panel" key={step}>
          <h1>WHO CAN SEE YOU?</h1>
          <PrivacyPicker value={isPublic} onChange={setIsPublic} />
          <p className="meta">You can change this anytime.</p>
        </section>
      ) : null}

      {step === "strava" ? (
        <section className="onboarding-panel" key={step}>
          <h1>CONNECT STRAVA?</h1>
          <p className="lede">
            Connect Strava to import verified PRs. Tokens stay server-side.
          </p>
          {stravaConnected && stravaCanRead ? (
            <p className="rsvp-in-pop success-chip">CONNECTED ✓</p>
          ) : null}
          {stravaConnected && !stravaCanRead ? (
            <p className="form-error">Allow activity access to import your runs.</p>
          ) : null}
          {justConnected && stravaConnected ? (
            <p className="meta banner-ok">Strava connected.</p>
          ) : null}
          {stravaConfigured && !(stravaConnected && stravaCanRead) ? (
            <StravaConnectButton
              className="btn primary btn-xl"
              label={stravaConnected ? "Reauthorize Strava" : "Connect Strava"}
            />
          ) : null}
          {!stravaConfigured ? (
            <p className="meta">Strava not configured on this environment yet.</p>
          ) : null}
          <button className="btn" type="button" onClick={() => void continueFrom("strava")}>
            {stravaConnected ? "Continue" : "Skip for now"}
          </button>
        </section>
      ) : null}

      {step === "done" ? (
        <section className="onboarding-panel" key={step}>
          <h1>WELCOME TO PULSE.</h1>
          <p className="lede">Find your pace. Find your people.</p>
          <Avatar
            name={name}
            userId={profile.id}
            avatarPath={avatarPath}
            size="xl"
            alt={name}
          />
        </section>
      ) : null}

      {error ? <p className="form-error">{error}</p> : null}

      <div className="onboarding-nav">
        {index > 0 && step !== "done" ? (
          <button className="btn" type="button" onClick={back} disabled={pending}>
            Back
          </button>
        ) : (
          <span />
        )}
        {step !== "strava" ? (
          <button
            className="btn primary btn-xl"
            type="button"
            disabled={pending || uploading}
            onClick={() => void continueFrom(step)}
          >
            {step === "done" ? "LET'S RUN" : step === "intro" ? "CONTINUE" : "Continue"}
          </button>
        ) : null}
      </div>
    </div>
  );
}
