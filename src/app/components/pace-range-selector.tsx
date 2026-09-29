"use client";

import { useId, useRef, useState, type PointerEvent } from "react";
import {
  PACE_DEFAULT_MAX_SECONDS,
  PACE_DEFAULT_MIN_SECONDS,
  PACE_MAX_SECONDS,
  PACE_MIN_SECONDS,
  PACE_STEP_SECONDS,
  constrainPaceRange,
  formatPaceBandPerKm,
  formatPaceValue,
  percentToPaceSeconds,
  spokenPace,
} from "@/lib/pace";

type Handle = "min" | "max";

export function PaceRangeSelector({
  minName = "minPaceSeconds",
  maxName = "maxPaceSeconds",
  defaultMin = PACE_DEFAULT_MIN_SECONDS,
  defaultMax = PACE_DEFAULT_MAX_SECONDS,
}: {
  minName?: string;
  maxName?: string;
  defaultMin?: number;
  defaultMax?: number;
}) {
  const labelId = useId();
  const sliderRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<Handle | null>(null);
  const rangeRef = useRef({ min: 0, max: 0 });
  const initial = constrainPaceRange(defaultMin, defaultMax);
  const [min, setMin] = useState(initial.min);
  const [max, setMax] = useState(initial.max);
  const [active, setActive] = useState<Handle | null>(null);
  rangeRef.current = { min, max };

  const minPercent = pacePercent(min);
  const maxPercent = pacePercent(max);

  function commit(nextMin: number, nextMax: number, edited: Handle) {
    const next = constrainPaceRange(nextMin, nextMax, edited);
    rangeRef.current = next;
    setMin(next.min);
    setMax(next.max);
  }

  function valueFromPointer(clientX: number) {
    const track = trackRef.current;
    if (!track) return rangeRef.current.min;
    const rect = track.getBoundingClientRect();
    const usable = Math.max(1, rect.width);
    const percent = (clientX - rect.left) / usable;
    return percentToPaceSeconds(percent);
  }

  function pointerDown(event: PointerEvent, handle?: Handle) {
    if (event.button !== 0) return;
    const slider = sliderRef.current;
    if (!slider) return;
    const { min: currentMin, max: currentMax } = rangeRef.current;
    const value = valueFromPointer(event.clientX);
    const chosen =
      handle ??
      (Math.abs(value - currentMin) <= Math.abs(value - currentMax) ? "min" : "max");
    activeRef.current = chosen;
    setActive(chosen);
    if (chosen === "min") commit(value, currentMax, "min");
    else commit(currentMin, value, "max");
    slider.setPointerCapture(event.pointerId);
    event.preventDefault();
  }

  function pointerMove(event: PointerEvent<HTMLDivElement>) {
    const handle = activeRef.current;
    if (!handle || !sliderRef.current?.hasPointerCapture(event.pointerId)) {
      return;
    }
    const { min: currentMin, max: currentMax } = rangeRef.current;
    const value = valueFromPointer(event.clientX);
    if (handle === "min") commit(value, currentMax, "min");
    else commit(currentMin, value, "max");
  }

  function pointerUp(event: PointerEvent<HTMLDivElement>) {
    if (sliderRef.current?.hasPointerCapture(event.pointerId)) {
      sliderRef.current.releasePointerCapture(event.pointerId);
    }
    activeRef.current = null;
    setActive(null);
  }

  function keyAdjust(handle: Handle, delta: number) {
    const { min: currentMin, max: currentMax } = rangeRef.current;
    if (handle === "min") commit(currentMin + delta, currentMax, "min");
    else commit(currentMin, currentMax + delta, "max");
  }

  return (
    <div className="pace-range" role="group" aria-labelledby={labelId}>
      <div className="pace-range-values">
        <span>{formatPaceValue(min)}</span>
        <span>{formatPaceValue(max)}</span>
      </div>

      <div
        ref={sliderRef}
        className="pace-range-slider"
        onPointerDown={(event) => pointerDown(event)}
        onPointerMove={pointerMove}
        onPointerUp={pointerUp}
        onPointerCancel={pointerUp}
      >
        <div ref={trackRef} className="pace-range-rail">
          <div className="pace-range-track" />
          <div
            className="pace-range-fill"
            style={{
              left: `${minPercent}%`,
              width: `${Math.max(0, maxPercent - minPercent)}%`,
            }}
          />
          <HandleControl
            which="min"
            percent={minPercent}
            value={min}
            active={active === "min"}
            onKeyDelta={keyAdjust}
            onPointerDown={pointerDown}
          />
          <HandleControl
            which="max"
            percent={maxPercent}
            value={max}
            active={active === "max"}
            onKeyDelta={keyAdjust}
            onPointerDown={pointerDown}
          />
        </div>
      </div>

      <p id={labelId} className="pace-range-summary">
        {formatPaceBandPerKm(min, max)}
      </p>

      <input type="hidden" name={minName} value={min} />
      <input type="hidden" name={maxName} value={max} />
    </div>
  );
}

function pacePercent(seconds: number) {
  return ((seconds - PACE_MIN_SECONDS) / (PACE_MAX_SECONDS - PACE_MIN_SECONDS)) * 100;
}

function HandleControl({
  which,
  percent,
  value,
  active,
  onKeyDelta,
  onPointerDown,
}: {
  which: Handle;
  percent: number;
  value: number;
  active: boolean;
  onKeyDelta: (handle: Handle, delta: number) => void;
  onPointerDown: (event: PointerEvent, handle?: Handle) => void;
}) {
  const label = which === "min" ? "Minimum pace" : "Maximum pace";

  return (
    <button
      type="button"
      className={active ? "pace-range-handle is-active" : "pace-range-handle"}
      style={{ left: `${percent}%` }}
      role="slider"
      aria-label={label}
      aria-valuemin={PACE_MIN_SECONDS}
      aria-valuemax={PACE_MAX_SECONDS}
      aria-valuenow={value}
      aria-valuetext={spokenPace(value)}
      onPointerDown={(event) => {
        event.stopPropagation();
        onPointerDown(event, which);
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
          event.preventDefault();
          onKeyDelta(which, -PACE_STEP_SECONDS);
        } else if (event.key === "ArrowRight" || event.key === "ArrowUp") {
          event.preventDefault();
          onKeyDelta(which, PACE_STEP_SECONDS);
        } else if (event.key === "Home") {
          event.preventDefault();
          onKeyDelta(which, -PACE_MAX_SECONDS);
        } else if (event.key === "End") {
          event.preventDefault();
          onKeyDelta(which, PACE_MAX_SECONDS);
        }
      }}
    />
  );
}
