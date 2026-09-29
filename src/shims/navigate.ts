type Nav = { push: (href: string) => void; replace: (href: string) => void; back: () => void };

let nav: Nav | null = null;

export function registerNavigator(next: Nav) {
  nav = next;
}

export function navPush(href: string) {
  if (nav) nav.push(href);
  else if (typeof window !== "undefined") window.location.assign(href);
}

export function navReplace(href: string) {
  if (nav) nav.replace(href);
  else if (typeof window !== "undefined") window.location.replace(href);
}

export function navBack() {
  if (nav) nav.back();
  else if (typeof window !== "undefined") window.history.back();
}
