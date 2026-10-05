"use client";
import { useFormStatus } from "react-dom";

import { useRef, useState } from "react";
import { createRun } from "@/app/actions/runs";
import { LocationPicker } from "@/app/components/location-picker";
import { PaceRangeSelector } from "@/app/components/pace-range-selector";

function todayInputValue() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

const STEPS = ["What?", "When?", "Distance?", "Pace?", "Where?", "Create."] as const;

/** Progressive create flow — every field stays in the form, one step shows at a time. */
export function CreateRunForm({ error }: { error?: string }) {
  const [step, setStep] = useState(0);
  const refs = useRef<(HTMLFieldSetElement | null)[]>([]);
  const last = STEPS.length - 1;

  function next() {
    const fs = refs.current[step];
    if (fs) {
      const fields = Array.from(
        fs.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input, textarea, select"),
      );
      for (const f of fields) {
        if (!f.checkValidity()) {
          f.reportValidity();
          return;
        }
      }
    }
    setStep((s) => Math.min(last, s + 1));
  }

  const panel = (i: number, children: React.ReactNode) => (
    <fieldset
      ref={(el) => {
        refs.current[i] = el;
      }}
      className="create-step"
      hidden={step !== i}
      aria-label={STEPS[i]}
    >
      <h2 className="create-step-title">{STEPS[i].toUpperCase()}</h2>
      {children}
    </fieldset>
  );

  return (
    <form className="form create-flow" action={createRun} noValidate={false}>
      <ol className="create-progress" aria-label="Steps">
        {STEPS.map((s, i) => (
          <li
            key={s}
            className={i === step ? "is-current" : i < step ? "is-done" : undefined}
            aria-current={i === step ? "step" : undefined}
          >
            <span className="sr-only">{s}</span>
          </li>
        ))}
      </ol>
      <p className="meta">
        Step {step + 1} of {STEPS.length}
      </p>

      {panel(
        0,
        <>
          <label>
            <span className="meta">Run name</span>
            <input name="title" required placeholder="Saturday morning run" />
          </label>
          <label>
            <span className="meta">Description (optional)</span>
            <textarea name="description" rows={3} placeholder="Notes for people joining" />
          </label>
        </>,
      )}
      {panel(
        1,
        <>
          <label>
            <span className="meta">Date</span>
            <input name="start_date" type="date" min={todayInputValue()} required />
          </label>
          <label>
            <span className="meta">Time</span>
            <input name="start_time" type="time" required />
          </label>
        </>,
      )}
      {panel(
        2,
        <label>
          <span className="meta">Distance (km)</span>
          <input
            name="distance_km"
            placeholder="10"
            inputMode="decimal"
            className="create-big-input"
            required
          />
        </label>,
      )}
      {panel(
        3,
        <div className="pace-range-block">
          <p className="pace-range-lede">Set the pace range you&apos;re comfortable running.</p>
          <PaceRangeSelector />
        </div>,
      )}
      {panel(
        4,
        <>
          <LocationPicker required />
          <label>
            <span className="meta">Meeting point</span>
            <input name="meeting_point" required placeholder="Park gate, north side" />
          </label>
        </>,
      )}
      {panel(
        5,
        <p className="lede">Everything set. Hit create and your run goes live.</p>,
      )}

      {error ? <p className="form-error">{error}</p> : null}

      <div className="create-nav">
        {step > 0 ? (
          <button className="btn" type="button" onClick={() => setStep((s) => s - 1)}>
            Back
          </button>
        ) : (
          <span />
        )}
        {step < last ? (
          <button className="btn primary btn-xl create-next" type="button" onClick={next}>
            Next →
          </button>
        ) : (
          <CreateSubmit />
        )}
      </div>
    </form>
  );
}

function CreateSubmit() {
  const { pending } = useFormStatus();
  return (
    <button className="btn primary btn-xl create-submit" type="submit" disabled={pending} aria-busy={pending}>
      {pending ? "Creating…" : "Create run ✓"}
    </button>
  );
}
