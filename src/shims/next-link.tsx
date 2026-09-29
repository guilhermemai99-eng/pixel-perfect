import { forwardRef, type AnchorHTMLAttributes, type MouseEvent } from "react";
import { navPush, navReplace } from "./navigate";

type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  href: string | { pathname?: string; query?: Record<string, string> };
  prefetch?: boolean | null;
  replace?: boolean;
  scroll?: boolean;
};

function toHref(href: Props["href"]) {
  if (typeof href === "string") return href;
  const qs = href.query ? `?${new URLSearchParams(href.query).toString()}` : "";
  return `${href.pathname ?? ""}${qs}`;
}

const Link = forwardRef<HTMLAnchorElement, Props>(function Link(
  { href, prefetch: _prefetch, replace, scroll: _scroll, onClick, target, ...rest },
  ref,
) {
  const url = toHref(href);
  const isInternal = url.startsWith("/") && !url.startsWith("//") && !url.startsWith("/api/");
  function handle(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);
    if (event.defaultPrevented || !isInternal) return;
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (target && target !== "_self") return;
    event.preventDefault();
    if (replace) navReplace(url);
    else navPush(url);
    window.scrollTo(0, 0);
  }
  return <a ref={ref} href={url} target={target} onClick={handle} {...rest} />;
});

export default Link;
