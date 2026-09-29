import Link from "next/link";

export function SectionHeader({
  title,
  meta,
  href,
  actionLabel = "See all",
}: {
  title: string;
  meta?: string;
  href?: string;
  actionLabel?: string;
}) {
  return (
    <div className="section-head">
      <h2>{title}</h2>
      <div className="section-head-actions">
        {meta ? <span className="meta">{meta}</span> : null}
        {href ? (
          <Link className="section-see-all" href={href}>
            {actionLabel} →
          </Link>
        ) : null}
      </div>
    </div>
  );
}
