import Link from "next/link";
import type { ReactNode } from "react";

export function PageHeader({
  variant = "brand",
  title,
  backHref = "/",
  action,
}: {
  variant?: "brand" | "title" | "back";
  title?: string;
  backHref?: string;
  action?: ReactNode;
}) {
  return (
    <header className="page-header">
      <div className="page-header-main">
        {variant === "brand" ? (
          <Link href="/" className="brand">
            <span className="star" aria-hidden />
            PULSE
          </Link>
        ) : null}
        {variant === "title" ? <p className="page-title">{title}</p> : null}
        {variant === "back" ? (
          <Link href={backHref} className="back-link">
            <span aria-hidden>‹</span>
            {title ?? "Back"}
          </Link>
        ) : null}
      </div>
      {action ? <div className="page-header-action">{action}</div> : null}
    </header>
  );
}
