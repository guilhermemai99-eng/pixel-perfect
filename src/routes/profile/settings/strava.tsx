import { createFileRoute } from "@tanstack/react-router";
import Page from "@/app/profile/settings/strava/page";
import { ServerPage } from "@/shims/server-page";

export const Route = createFileRoute("/profile/settings/strava")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Strava · PULSE" },
      { name: "description", content: "Connect Strava to import your personal records." },
      { property: "og:title", content: "Strava · PULSE" },
      { property: "og:description", content: "Connect Strava to import your personal records." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ServerPage page={Page} />,
});
