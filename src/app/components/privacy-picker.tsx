"use client";

const OPTIONS = [
  { value: true, title: "PUBLIC", line: "Anyone can see your runs, PRs and score.", icon: "◎" },
  { value: false, title: "PRIVATE", line: "People ask to follow before they see more.", icon: "◐" },
] as const;

export function PrivacyPicker({
  value,
  onChange,
  disabled,
}: {
  value: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="privacy-picker" role="radiogroup" aria-label="Who can see you">
      {OPTIONS.map((o) => (
        <button
          key={o.title}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          className={`privacy-card${value === o.value ? " is-on" : ""}`}
          disabled={disabled}
          onClick={() => onChange(o.value)}
        >
          <span className="privacy-card-icon" aria-hidden>{o.icon}</span>
          <strong>{o.title}</strong>
          <span>{o.line}</span>
        </button>
      ))}
    </div>
  );
}
