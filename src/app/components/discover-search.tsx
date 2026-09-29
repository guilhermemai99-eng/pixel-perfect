"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const STORAGE_KEY = "pulse.discover.recent";
const MAX_RECENT = 6;

function readRecent(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === "string")
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(0, MAX_RECENT);
  } catch {
    return [];
  }
}

function writeRecent(query: string) {
  try {
    const next = [
      query,
      ...readRecent().filter(
        (item) => item.toLocaleLowerCase("en") !== query.toLocaleLowerCase("en"),
      ),
    ].slice(0, MAX_RECENT);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Search still works without local history.
  }
}

export function DiscoverSearch({
  defaultQuery = "",
  showRecent = false,
}: {
  defaultQuery?: string;
  showRecent?: boolean;
}) {
  const [recent, setRecent] = useState<string[]>([]);

  useEffect(() => {
    if (showRecent) setRecent(readRecent());
  }, [showRecent]);

  return (
    <div className="discover-search">
      <form
        className="search-form"
        action="/discover"
        method="get"
        onSubmit={(event) => {
          const form = event.currentTarget;
          const value = new FormData(form).get("q");
          const query = typeof value === "string" ? value.trim() : "";
          if (query) writeRecent(query);
        }}
      >
        <label className="search-field">
          <span className="meta">Place</span>
          <input
            type="search"
            name="q"
            defaultValue={defaultQuery}
            placeholder="Place name"
            autoComplete="off"
            enterKeyHint="search"
          />
        </label>
        <button className="btn primary" type="submit">
          Search
        </button>
      </form>

      {showRecent && recent.length > 0 ? (
        <section className="recent-searches">
          <p className="form-section-title">Recent searches</p>
          <ul>
            {recent.map((item) => (
              <li key={item}>
                <Link href={`/discover?q=${encodeURIComponent(item)}`}>{item}</Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
