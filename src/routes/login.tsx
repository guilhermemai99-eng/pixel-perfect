import { createFileRoute } from "@tanstack/react-router";
import Page from "@/app/login/page";
import { ServerPage } from "@/shims/server-page";

export const Route = createFileRoute("/login")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Log in · PULSE" },
      { name: "description", content: "Log in to join social runs at your pace." },
      { property: "og:title", content: "Log in · PULSE" },
      { property: "og:description", content: "Log in to join social runs at your pace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ServerPage page={Page} />,
});
