import { createFileRoute } from "@tanstack/react-router";
import Page from "@/app/profile/settings/appearance/page";
import { ServerPage } from "@/shims/server-page";

export const Route = createFileRoute("/profile/settings/appearance")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Appearance · PULSE" },
      { name: "description", content: "Appearance settings." },
      { property: "og:title", content: "Appearance · PULSE" },
      { property: "og:description", content: "Appearance settings." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ServerPage page={Page} />,
});
