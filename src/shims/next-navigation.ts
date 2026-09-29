import { useLocation } from "@tanstack/react-router";
import { useMemo } from "react";
import { bumpRefresh } from "./refresh";
import { NotFoundSignal, RedirectSignal } from "./signals";
import { navBack, navPush, navReplace } from "./navigate";

export function redirect(path: string): never {
  throw new RedirectSignal(path);
}

export function notFound(): never {
  throw new NotFoundSignal();
}

export function useRouter() {
  return useMemo(
    () => ({
      push: (href: string) => navPush(href),
      replace: (href: string) => navReplace(href),
      back: () => navBack(),
      refresh: () => bumpRefresh(),
      prefetch: () => {},
    }),
    [],
  );
}

export function usePathname() {
  return useLocation({ select: (l) => l.pathname });
}

export function useSearchParams() {
  const searchStr = useLocation({ select: (l) => l.searchStr });
  return useMemo(() => new URLSearchParams(searchStr), [searchStr]);
}
