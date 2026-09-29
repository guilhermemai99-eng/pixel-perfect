"use client";

import { FormSection } from "@/app/components/form-section";
import { LocationPicker } from "@/app/components/location-picker";
import { PaceRangeSelector } from "@/app/components/pace-range-selector";
import { updateRun } from "@/app/actions/runs";
import type { LocationType } from "@/lib/locations/types";
import { pickerValueFromStored } from "@/lib/locations/stored";
import { isoToDateTimeInputs, metersToKmInput } from "@/lib/run-input";

type EditRun = {
  id: string;
  title: string;
  description: string | null;
  location_name: string;
  location_type?: LocationType | string | null;
  country?: string | null;
  district?: string | null;
  municipality?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  meeting_point: string;
  starts_at: string;
  distance_m: number;
  pace_min_seconds_per_km: number;
  pace_max_seconds_per_km: number;
};

export function EditRunForm({
  run,
  error,
}: {
  run: EditRun;
  error?: string;
}) {
  const { start_date, start_time } = isoToDateTimeInputs(run.starts_at);
  const pickerValue = pickerValueFromStored(run);

  return (
    <form className="form" action={updateRun}>
      <input type="hidden" name="run_id" value={run.id} />
      <FormSection title="Run details">
        <label>
          <span className="meta">Run name</span>
          <input name="title" required defaultValue={run.title} />
        </label>
        <label>
          <span className="meta">Date</span>
          <input name="start_date" type="date" required defaultValue={start_date} />
        </label>
        <label>
          <span className="meta">Time</span>
          <input name="start_time" type="time" required defaultValue={start_time} />
        </label>
        <label>
          <span className="meta">Distance (km)</span>
          <input
            name="distance_km"
            inputMode="decimal"
            required
            defaultValue={metersToKmInput(run.distance_m)}
          />
        </label>
        <div className="pace-range-block">
          <p className="pace-range-title">What&apos;s your pace?</p>
          <p className="pace-range-lede">
            Set the pace range you&apos;re comfortable running.
          </p>
          <PaceRangeSelector
            defaultMin={run.pace_min_seconds_per_km}
            defaultMax={run.pace_max_seconds_per_km}
          />
        </div>
      </FormSection>
      <FormSection title="Location and meeting">
        <LocationPicker
          defaultValue={pickerValue}
          legacyLocationName={pickerValue ? undefined : run.location_name}
          required
        />
        <label>
          <span className="meta">Meeting point</span>
          <input name="meeting_point" required defaultValue={run.meeting_point} />
        </label>
        <label>
          <span className="meta">Description (optional)</span>
          <textarea
            name="description"
            rows={4}
            defaultValue={run.description ?? ""}
          />
        </label>
      </FormSection>
      {error ? <p className="form-error">{error}</p> : null}
      <button className="btn primary" type="submit">
        Save run
      </button>
    </form>
  );
}
