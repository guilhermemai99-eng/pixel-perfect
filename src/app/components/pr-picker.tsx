"use client";

import { useState } from "react";
import {
  DISTANCE_LABEL,
  PR_DISTANCES,
  formatPrTime,
  type PrDistance,
} from "@/lib/athlete-score";

/** Sensible starting point per distance so runners only nudge, never type. */
export const PR_DEFAULT_SECONDS: Record<PrDistance, number> = {
  "5k": 25 * 60,
  "10k": 52 * 60,
  half: 1 * 3600 + 55 * 60,
  marathon: 4 * 3600 + 10 * 60,
};

const PR_KM: Record<PrDistance, number> = {
  "5k": 5,
  "10k": 10,
  half: 21.0975,
  marathon: 42.195,
};

function clamp(n: number) {
  return Math.max(60, Math.min(n, 9 * 3600 + 59 * 60 + 59));
}

function Column({
  label,
  value,
  onStep,
  pad,
}: {
  label: string;
  value: number;
  onStep: (dir: 1 | -1) => void;
  pad: boolean;
}) {
  return (
    <div className="dial-col">
      <button type="button" className="dial-btn" aria-label={`More ${label}`} onClick={() => onStep(1)}>
        +
      </button>
      <span className="dial-num">{pad ? String(value).padStart(2, "0") : value}</span>
      <span className="dial-unit">{label}</span>
      <button type="button" className="dial-btn" aria-label={`Less ${label}`} onClick={() => onStep(-1)}>
        −
      </button>
    </div>
  );
}

/** Tap +/− to set a time. Hours only show for half and marathon. */
export function TimeDial({
  distance,
  seconds,
  onChange,
}: {
  distance: PrDistance;
  seconds: number;
  onChange: (seconds: number) => void;
}) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const showHours = distance === "half" || distance === "marathon" || h > 0;
  const pace = Math.round(seconds / PR_KM[distance]);
  const step = (delta: number) => onChange(clamp(seconds + delta));

  return (
    <div className="time-dial">
      <div className="dial-row">
        {showHours ? (
          <>
            <Column label="h" value={h} pad={false} onStep={(d) => step(d * 3600)} />
            <span className="dial-sep">:</span>
          </>
        ) : null}
        <Column label="min" value={m} pad={showHours} onStep={(d) => step(d * 60)} />
        <span className="dial-sep">:</span>
        <Column label="sec" value={s} pad onStep={(d) => step(d * 5)} />
      </div>
      <p className="dial-pace meta">
        {`${Math.floor(pace / 60)}:${String(pace % 60).padStart(2, "0")} /km`}
      </p>
    </div>
  );
}

/**
 * Pick the distances you know, then set each one at a time.
 * `value` holds seconds per distance; unknown distances are absent.
 */
export function PrPicker({
  value,
  onChange,
}: {
  value: Partial<Record<PrDistance, number>>;
  onChange: (next: Partial<Record<PrDistance, number>>) => void;
}) {
  const known = PR_DISTANCES.filter((d) => value[d] !== undefined);
  const [index, setIndex] = useState(0);
  const current = known[Math.min(index, known.length - 1)];

  function toggle(d: PrDistance) {
    const next = { ...value };
    if (next[d] !== undefined) delete next[d];
    else next[d] = PR_DEFAULT_SECONDS[d];
    onChange(next);
    const nextKnown = PR_DISTANCES.filter((k) => next[k] !== undefined);
    const at = nextKnown.indexOf(d);
    setIndex(at >= 0 ? at : 0);
  }

  return (
    <div className="pr-picker">
      <p className="meta">Tap the ones you know</p>
      <div className="pr-chips" role="group" aria-label="Distances you know">
        {PR_DISTANCES.map((d) => {
          const on = value[d] !== undefined;
          return (
            <button
              key={d}
              type="button"
              className={on ? "pr-chip is-on" : "pr-chip"}
              aria-pressed={on}
              onClick={() => toggle(d)}
            >
              <span>{DISTANCE_LABEL[d]}</span>
              {on ? <strong>{formatPrTime(value[d]!)}</strong> : <em>+</em>}
            </button>
          );
        })}
      </div>

      {current ? (
        <div className="pr-dial-card" key={current}>
          <div className="pr-dial-head">
            <strong>{DISTANCE_LABEL[current]}</strong>
            {known.length > 1 ? (
              <span className="meta">
                {known.indexOf(current) + 1} of {known.length}
              </span>
            ) : null}
          </div>
          <TimeDial
            distance={current}
            seconds={value[current]!}
            onChange={(sec) => onChange({ ...value, [current]: sec })}
          />
          {known.length > 1 ? (
            <div className="pr-dial-nav">
              <button
                type="button"
                className="btn"
                disabled={known.indexOf(current) === 0}
                onClick={() => setIndex(known.indexOf(current) - 1)}
              >
                ← Prev
              </button>
              <button
                type="button"
                className="btn"
                disabled={known.indexOf(current) === known.length - 1}
                onClick={() => setIndex(known.indexOf(current) + 1)}
              >
                Next →
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
