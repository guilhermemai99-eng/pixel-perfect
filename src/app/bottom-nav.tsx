"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Avatar } from "@/app/components/avatar";

function IconHome() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4 10.5 12 4l8 6.5V20h-6.5v-5.5h-3V20H4V10.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}


function IconDiscover() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="11" cy="11" r="6.25" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M15.8 15.8 20 20"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconCreate() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 5v14M5 12h14"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconProfile() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="8" r="3.25" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M5.5 19c.7-3 3.2-4.75 6.5-4.75S17.8 16 18.5 19"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export type NavFace = {
  displayName: string;
  avatarPath: string | null;
  userId?: string;
} | null;

/** Home · Create · Discover · Profile — Create stays the center action. */
const items = [
  { href: "/", label: "Home", icon: IconHome },
  { href: "/runs/new", label: "Create", icon: IconCreate },
  { href: "/discover", label: "Discover", icon: IconDiscover },
  { href: "/profile", label: "Profile", icon: IconProfile },
] as const;

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  if (href === "/runs/new") return pathname.startsWith("/runs/new");
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function BottomNav({ face }: { face?: NavFace }) {
  const pathname = usePathname();

  if (
    pathname.startsWith("/login") ||
    pathname.startsWith("/signup") ||
    pathname.startsWith("/onboarding")
  ) {
    return null;
  }

  return (
    <nav className="bottom-nav" aria-label="Primary">
      {items.map((item) => {
        const active = isActive(pathname, item.href);
        const Icon = item.icon;
        const isProfile = item.href === "/profile";
        const isCreate = item.href === "/runs/new";
        return (
          <Link
            key={item.href}
            href={item.href}
            className={[
              "nav-item",
              active ? "active" : null,
              isCreate ? "nav-item-create" : null,
            ]
              .filter(Boolean)
              .join(" ")}
            aria-label={item.label}
            aria-current={active ? "page" : undefined}
          >
            {isProfile && face ? (
              <Avatar
                name={face.displayName}
                userId={face.userId}
                avatarPath={face.avatarPath}
                size="xs"
                className="nav-avatar"
              />
            ) : (
              <Icon />
            )}
            <span className="nav-label">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
