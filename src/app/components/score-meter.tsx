"use client";

import { useEffect, useState } from "react";

/** Editorial athlete score: big counting number + horizontal performance line. */
export function ScoreMeter({ score }: { score: number | null }) {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (score === null) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setShown(score);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const duration = 900;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(Math.round(score * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [score]);

  const pct = score === null ? 0 : Math.max(0, Math.min(100, shown));

  return (
    <div className="score-meter">
      <p className="score-value" aria-label={score === null ? "No score yet" : `${score} out of 100`}>
        {score === null ? "—" : String(shown).padStart(2, "0")}
        {score !== null ? <span className="score-denom"> / 100</span> : null}
      </p>
      <div className="score-line" aria-hidden>
        <div className="score-line-fill" style={{ width: `${pct}%` }} />
        {[25, 50, 75].map((m) => (
          <span key={m} className="score-line-mark" style={{ left: `${m}%` }} />
        ))}
      </div>
      <div className="score-line-labels" aria-hidden>
        <span>0</span>
        <span>25</span>
        <span>50</span>
        <span>75</span>
        <span>100</span>
      </div>
    </div>
  );
}
