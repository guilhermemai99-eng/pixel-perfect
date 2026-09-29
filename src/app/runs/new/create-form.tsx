"use client";

import { createRun } from "@/app/actions/runs";
import { FormSection } from "@/app/components/form-section";
import { LocationPicker } from "@/app/components/location-picker";
import { PaceRangeSelector } from "@/app/components/pace-range-selector";

function todayInputValue() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function CreateRunForm({ error }: { error?: string }) {
  return (
    <form className="form" action={createRun}>
      <FormSection title="Run details">
        <label>
          <span className="meta">Run name</span>
          <input name="title" required placeholder="Saturday morning run" />
        </label>
        <label>
          <span className="meta">Date</span>
          <input name="start_date" type="date" min={todayInputValue()} required />
        </label>
        <label>
          <span className="meta">Time</span>
          <input name="start_time" type="time" required />
        </label>
        <label>
          <span className="meta">Distance (km)</span>
          <input
            name="distance_km"
            placeholder="10"
            inputMode="decimal"
            required
          />
        </label>
        <div className="pace-range-block">
          <p className="pace-range-title">What&apos;s your pace?</p>
          <p className="pace-range-lede">
            Set the pace range you&apos;re comfortable running.
          </p>
          <PaceRangeSelector />
        </div>
      </FormSection>

      <FormSection title="Location">
        <LocationPicker required />
        <label>
          <span className="meta">Meeting point</span>
          <input
            name="meeting_point"
            required
            placeholder="Park gate, north side"
          />
        </label>
        <label>
          <span className="meta">Description (optional)</span>
          <textarea name="description" rows={4} placeholder="Notes for people joining" />
        </label>
      </FormSection>

      {error ? <p className="form-error">{error}</p> : null}

      <button className="btn primary" type="submit">
        Create run
      </button>
    </form>
  );
}
