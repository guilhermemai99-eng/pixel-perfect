import { NextResponse } from "next/server";

function hostnameOf(value: string) {
  return value.split(":")[0].replace(/^\[/, "").replace(/\]$/, "");
}

function isUnusableHost(host: string) {
  const name = hostnameOf(host);
  return name === "0.0.0.0" || name === "::" || name === "";
}

function firstHeader(request: { headers: Headers }, name: string) {
  return request.headers.get(name)?.split(",")[0]?.trim() ?? "";
}

function envHost() {
  const raw =
    process.env.RAILWAY_PUBLIC_DOMAIN?.trim() ||
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    "";
  return raw.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

export function publicOrigin(request: { url: string; headers: Headers }) {
  const candidates = [
    firstHeader(request, "x-forwarded-host"),
    firstHeader(request, "host"),
    envHost(),
  ];
  const host = candidates.find((value) => value && !isUnusableHost(value));
  const proto =
    firstHeader(request, "x-forwarded-proto") ||
    (host ? "https" : new URL(request.url).protocol.replace(":", ""));

  if (host) return `${proto}://${host}`;
  return new URL(request.url).origin;
}

export function publicRedirect(
  request: { url: string; headers: Headers },
  path: string,
) {
  return NextResponse.redirect(new URL(path, publicOrigin(request)));
}
