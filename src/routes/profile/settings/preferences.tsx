import { createFileRoute } from "@tanstack/react-router";
import Page from "@/app/profile/settings/preferences/page";
import { ServerPage } from "@/shims/server-page";

export const Route = createFileRoute("/profile/settings/preferences")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Preferences · PULSE" },
      { name: "description", content: "Running preferences." },
      { property: "og:title", content: "Preferences · PULSE" },
      { property: "og:description", content: "Running preferences." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ServerPage page={Page} />,
});
