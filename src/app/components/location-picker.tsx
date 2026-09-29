"use client";

import { useEffect, useId, useMemo, useState } from "react";
import {
  formatGpsLocation,
  formatLocationName,
  formatSelectedLocation,
} from "@/lib/locations/format";
import { readDeviceCoordinates } from "@/lib/locations/geolocation";
import type { LocationType, Municipality } from "@/lib/locations/types";

export type LocationPickerValue = {
  locationType: LocationType;
  municipality: Municipality;
};

export function LocationPicker({
  defaultValue,
  legacyLocationName,
  required = false,
}: {
  defaultValue?: LocationPickerValue | null;
  legacyLocationName?: string;
  required?: boolean;
}) {
  const listId = useId();
  const [value, setValue] = useState<LocationPickerValue | null>(
    defaultValue ?? null,
  );
  const [open, setOpen] = useState(!defaultValue && !legacyLocationName);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<Municipality[]>([]);
  const [active, setActive] = useState(0);
  const [searching, setSearching] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  const pending = useMemo(() => {
    const needle = query.trim();
    return needle.length >= 2;
  }, [query]);

  useEffect(() => {
    if (!pending) {
      setHits([]);
      setSearching(false);
      return;
    }
    const controller = new AbortController();
    setSearching(true);
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(
          `/api/locations?q=${encodeURIComponent(query.trim())}`,
          { signal: controller.signal },
        );
        if (!response.ok) throw new Error("search failed");
        const data = (await response.json()) as { places?: Municipality[] };
        setHits(data.places ?? []);
        setActive(0);
      } catch (error) {
        if ((error as { name?: string }).name === "AbortError") return;
        setHits([]);
      } finally {
        setSearching(false);
      }
    }, 160);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [pending, query]);

  function pick(locationType: LocationType, municipality: Municipality) {
    setValue({ locationType, municipality });
    setOpen(false);
    setQuery("");
    setHits([]);
    setGpsError(null);
    setGpsLoading(false);
  }

  async function handleUseCurrentLocation() {
    setGpsError(null);
    setGpsLoading(true);
    const coords = await readDeviceCoordinates();
    if (!coords.ok) {
      setGpsLoading(false);
      setGpsError(coords.message);
      setOpen(true);
      return;
    }
    try {
      const response = await fetch(
        `/api/locations?lat=${encodeURIComponent(String(coords.latitude))}&lng=${encodeURIComponent(String(coords.longitude))}`,
      );
      const data = (await response.json()) as {
        municipality?: Municipality | null;
      };
      if (!data.municipality) {
        setGpsError(
          "Could not match a nearby city. Search a location instead.",
        );
        setOpen(true);
        return;
      }
      pick("gps", {
        ...data.municipality,
        latitude: coords.latitude,
        longitude: coords.longitude,
      });
    } catch {
      setGpsError("Could not match a nearby city. Search a location instead.");
      setOpen(true);
    } finally {
      setGpsLoading(false);
    }
  }

  function selectActive() {
    const hit = hits[active];
    if (hit) pick("selected", hit);
  }

  const display = value
    ? value.locationType === "gps"
      ? formatGpsLocation(value.municipality)
      : formatSelectedLocation(value.municipality)
    : legacyLocationName
      ? { primary: legacyLocationName, secondary: null }
      : null;

  const showList = open && pending;

  return (
    <div className="location-picker">
      <p className="pace-range-title">Where are you running?</p>
      <p className="pace-range-lede">Use GPS or search a city.</p>

      {display ? (
        <div className="location-chosen">
          <p className="location-chosen-primary">
            <span aria-hidden>📍</span> {display.primary}
          </p>
          {display.secondary ? (
            <p className="location-chosen-secondary">{display.secondary}</p>
          ) : null}
          {!open ? (
            <button
              className="btn"
              type="button"
              onClick={() => {
                setOpen(true);
                setGpsError(null);
              }}
            >
              Change location
            </button>
          ) : null}
        </div>
      ) : null}

      {open ? (
        <div className="location-choices">
          <button
            className="location-choice"
            type="button"
            disabled={gpsLoading}
            onClick={() => void handleUseCurrentLocation()}
          >
            <span aria-hidden>📍</span>
            {gpsLoading ? "Finding location…" : "Use my current location"}
          </button>

          <div className="location-combobox">
            <label className="search-field">
              <span className="meta">City</span>
              <input
                type="search"
                value={query}
                role="combobox"
                aria-expanded={showList}
                aria-controls={listId}
                aria-autocomplete="list"
                aria-activedescendant={
                  showList && hits[active] ? `${listId}-${hits[active].id}` : undefined
                }
                placeholder="Search city or region..."
                autoComplete="off"
                enterKeyHint="search"
                disabled={gpsLoading}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setGpsError(null);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    selectActive();
                  } else if (event.key === "ArrowDown") {
                    event.preventDefault();
                    setActive((index) =>
                      hits.length ? (index + 1) % hits.length : 0,
                    );
                  } else if (event.key === "ArrowUp") {
                    event.preventDefault();
                    setActive((index) =>
                      hits.length ? (index - 1 + hits.length) % hits.length : 0,
                    );
                  } else if (event.key === "Escape") {
                    setQuery("");
                    setHits([]);
                  }
                }}
              />
            </label>

            {showList ? (
              <ul className="location-pending" id={listId} role="listbox">
                {searching && hits.length === 0 ? (
                  <li className="location-empty">Searching…</li>
                ) : hits.length === 0 ? (
                  <li className="location-empty">No matching cities.</li>
                ) : (
                  hits.map((hit, index) => (
                    <li key={hit.id}>
                      <button
                        type="button"
                        id={`${listId}-${hit.id}`}
                        role="option"
                        aria-selected={index === active}
                        className={index === active ? "is-active" : undefined}
                        onMouseEnter={() => setActive(index)}
                        onClick={() => pick("selected", hit)}
                      >
                        <strong>{hit.name}</strong>
                        <span>
                          {hit.district}, {hit.country}
                        </span>
                      </button>
                    </li>
                  ))
                )}
              </ul>
            ) : (
              <p className="location-hint">Type at least 2 letters.</p>
            )}
          </div>
        </div>
      ) : null}

      {gpsError ? <p className="form-error">{gpsError}</p> : null}

      {value ? (
        <>
          <input type="hidden" name="location_type" value={value.locationType} />
          <input type="hidden" name="country" value={value.municipality.country} />
          <input
            type="hidden"
            name="district"
            value={value.municipality.district}
          />
          <input
            type="hidden"
            name="municipality"
            value={value.municipality.name}
          />
          <input
            type="hidden"
            name="latitude"
            value={String(value.municipality.latitude)}
          />
          <input
            type="hidden"
            name="longitude"
            value={String(value.municipality.longitude)}
          />
          <input
            type="hidden"
            name="location_name"
            value={formatLocationName(value.municipality)}
          />
        </>
      ) : legacyLocationName ? (
        <input type="hidden" name="location_name" value={legacyLocationName} />
      ) : required ? (
        <input
          className="sr-only"
          tabIndex={0}
          required
          value=""
          onChange={() => {}}
          aria-label="Choose where you are running"
        />
      ) : null}
    </div>
  );
}
