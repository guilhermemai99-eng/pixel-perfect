import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { useRouterState } from "@tanstack/react-router";

/** Re-keys on path change so each page enters with the PULSE page transition. */
function PageStage({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  return (
    <div key={path} className="page-stage">
      {children}
    </div>
  );
}

import appCss from "../app/globals.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { BottomNav, type NavFace } from "@/app/bottom-nav";
import NotFound from "@/app/not-found";
import { db } from "@/lib/supabase/server";
import { registerNavigator } from "@/shims/navigate";
import { bumpRefresh, useRefreshVersion } from "@/shims/refresh";
import { isRedirectSignal } from "@/shims/signals";

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <section className="hero">
      <h1>Something broke.</h1>
      <p className="lede">This page didn&apos;t load. Try again or head home.</p>
      <div className="empty-actions">
        <button
          className="btn primary"
          type="button"
          onClick={() => {
            router.invalidate();
            reset();
          }}
        >
          Try again
        </button>
        <a className="btn" href="/">
          Home
        </a>
      </div>
    </section>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "PULSE" },
      { name: "description", content: "Find your pace. Find your people. Run together." },
      { name: "theme-color", content: "#f5f3ee" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Archivo:wght@800&family=IBM+Plex+Mono:wght@700&family=Inter:wght@400;500;600&display=swap",
      },
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFound,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function useNavFace(): NavFace {
  const version = useRefreshVersion();
  const [face, setFace] = useState<NavFace>(null);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await db.auth.getSession();
      const user = data.session?.user;
      if (!user) {
        if (!cancelled) setFace(null);
        return;
      }
      const { data: profile } = await db
        .from("profiles")
        .select("display_name, avatar_path")
        .eq("id", user.id)
        .maybeSingle();
      if (cancelled) return;
      setFace(
        profile
          ? { displayName: profile.display_name || "Runner", avatarPath: profile.avatar_path ?? null, userId: user.id }
          : null,
      );
    })();
    return () => {
      cancelled = true;
    };
  }, [version]);
  return face;
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();
  const face = useNavFace();

  useEffect(() => {
    registerNavigator({
      push: (href) => router.history.push(href),
      replace: (href) => router.history.replace(href),
      back: () => router.history.back(),
    });
    const onRejection = (event: PromiseRejectionEvent) => {
      if (isRedirectSignal(event.reason)) {
        event.preventDefault();
        router.history.push(event.reason.path);
      }
    };
    window.addEventListener("unhandledrejection", onRejection);
    const { data: sub } = db.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") bumpRefresh();
    });
    return () => {
      window.removeEventListener("unhandledrejection", onRejection);
      sub.subscription.unsubscribe();
    };
  }, [router]);

  return (
    <QueryClientProvider client={queryClient}>
      <div className="shell">
        <PageStage>
          <Outlet />
        </PageStage>
      </div>
      <BottomNav face={face} />
    </QueryClientProvider>
  );
}
