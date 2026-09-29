export function safeNext(path?: string | null) {
  if (path && path.startsWith("/") && !path.startsWith("//")) return path;
  return "/";
}

export function runIdFromPath(path: string) {
  const match = path.match(
    /^\/runs\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i,
  );
  return match?.[1] ?? null;
}
