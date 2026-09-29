import Link from "next/link";

export function EmptyState({
  title,
  body,
  primaryHref,
  primaryLabel,
  secondaryHref,
  secondaryLabel,
}: {
  title: string;
  body: string;
  primaryHref: string;
  primaryLabel: string;
  secondaryHref?: string;
  secondaryLabel?: string;
}) {
  return (
    <div className="empty-state">
      <p className="empty-mark" aria-hidden>
        PULSE
      </p>
      <h2>{title}</h2>
      <p className="lede">{body}</p>
      <div className="empty-actions">
        <Link className="btn primary btn-xl" href={primaryHref}>
          {primaryLabel}
        </Link>
        {secondaryHref && secondaryLabel ? (
          <Link className="btn btn-xl" href={secondaryHref}>
            {secondaryLabel}
          </Link>
        ) : null}
      </div>
    </div>
  );
}
