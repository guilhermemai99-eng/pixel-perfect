import { useLocation, useParams } from "@tanstack/react-router";
import { Component, useEffect, useState, type ReactNode } from "react";
import { db } from "@/lib/supabase/server";
import { safeNext } from "@/lib/safe-next";
import ErrorView from "@/app/error";
import NotFound from "@/app/not-found";
import { PageLoading } from "@/app/components/page-loading";
import { useRefreshVersion } from "./refresh";
import { navPush, navReplace } from "./navigate";
import { isNotFoundSignal, isRedirectSignal } from "./signals";

type PageFn = (props: {
  params: Promise<Record<string, string>>;
  searchParams: Promise<Record<string, string>>;
}) => ReactNode | Promise<ReactNode>;

/** Page protection rules carried over from PULSE's original request gate. */
async function routeGate(path: string, searchStr: string): Promise<string | null> {
  const { data } = await db.auth.getSession();
  const user = data.session?.user ?? null;
  const isAuthPage = path.startsWith("/login") || path.startsWith("/signup");
  const isPublicRunView =
    path === "/" ||
    path === "/discover" ||
    path.startsWith("/discover/runs") ||
    path.startsWith("/u/") ||
    /^\/runs\/(?!new(?:\/|$)|all(?:\/|$))[^/]+$/.test(path);

  if (!user && !isAuthPage && !isPublicRunView) {
    return `/login?next=${encodeURIComponent(path)}`;
  }
  if (user && isAuthPage) {
    const next = safeNext(new URLSearchParams(searchStr).get("next"));
    const { data: profile } = await db
      .from("profiles")
      .select("onboarding_completed_at")
      .eq("id", user.id)
      .maybeSingle();
    return profile && profile.onboarding_completed_at === null ? "/onboarding" : next;
  }
  if (user && (path.startsWith("/profile") || path.startsWith("/runs/new"))) {
    const { data: profile } = await db
      .from("profiles")
      .select("onboarding_completed_at")
      .eq("id", user.id)
      .maybeSingle();
    if (profile && profile.onboarding_completed_at === null) return "/onboarding";
  }
  return null;
}

class SignalBoundary extends Component<{ children: ReactNode; resetKey: string }, { error: unknown }> {
  override state: { error: unknown } = { error: null };
  static getDerivedStateFromError(error: unknown) {
    return { error };
  }
  override componentDidCatch(error: unknown) {
    if (isRedirectSignal(error)) navPush(error.path);
  }
  override componentDidUpdate(prev: { resetKey: string }) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }
  override render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    if (isRedirectSignal(error)) return null;
    if (isNotFoundSignal(error)) return <NotFound />;
    return <ErrorView error={error as Error} reset={() => this.setState({ error: null })} />;
  }
}

export function ServerPage({ page: Page, loading }: { page: PageFn; loading?: ReactNode }) {
  const params = useParams({ strict: false }) as Record<string, string>;
  const pathname = useLocation({ select: (l) => l.pathname });
  const searchStr = useLocation({ select: (l) => l.searchStr });
  const version = useRefreshVersion();
  const key = `${pathname}${searchStr}`;
  const [state, setState] = useState<{ key: string; node: ReactNode } | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const gate = await routeGate(pathname, searchStr);
        if (gate && gate !== key) {
          navReplace(gate);
          return;
        }
        const search = Object.fromEntries(new URLSearchParams(searchStr));
        const node = await Page({ params: Promise.resolve(params), searchParams: Promise.resolve(search) });
        if (!cancelled) setState({ key, node });
      } catch (error) {
        if (cancelled) return;
        if (isRedirectSignal(error)) {
          navReplace(error.path);
          return;
        }
        if (isNotFoundSignal(error)) {
          setState({ key, node: <NotFound /> });
          return;
        }
        console.error(error);
        setState({ key, node: <ErrorView error={error as Error} reset={() => window.location.reload()} /> });
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, version]);

  if (!state || state.key !== key) return <>{loading ?? <PageLoading />}</>;
  return <SignalBoundary resetKey={`${key}:${version}`}>{state.node}</SignalBoundary>;
}
