import Link from "next/link";
import type { ReactNode } from "react";

/** Canonical deep link into the public profile system. */
export function ProfileLink({
  handle,
  className,
  children,
}: {
  handle?: string | null;
  className?: string;
  children: ReactNode;
}) {
  const clean = handle?.trim().toLowerCase();
  if (!clean) {
    return <span className={className}>{children}</span>;
  }
  return (
    <Link className={className} href={`/u/${clean}`}>
      {children}
    </Link>
  );
}
