export class RedirectSignal extends Error {
  constructor(public path: string) {
    super(`redirect:${path}`);
    this.name = "RedirectSignal";
  }
}
export class NotFoundSignal extends Error {
  constructor() {
    super("not-found");
    this.name = "NotFoundSignal";
  }
}
export function isRedirectSignal(e: unknown): e is RedirectSignal {
  return e instanceof RedirectSignal || (typeof e === "object" && e !== null && (e as { name?: string }).name === "RedirectSignal");
}
export function isNotFoundSignal(e: unknown): e is NotFoundSignal {
  return e instanceof NotFoundSignal || (typeof e === "object" && e !== null && (e as { name?: string }).name === "NotFoundSignal");
}
