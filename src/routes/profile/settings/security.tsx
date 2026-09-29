import { createFileRoute } from "@tanstack/react-router";
import Page from "@/app/profile/settings/security/page";
import { ServerPage } from "@/shims/server-page";

export const Route = createFileRoute("/profile/settings/security")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Security · PULSE" },
      { name: "description", content: "Security settings." },
      { property: "og:title", content: "Security · PULSE" },
      { property: "og:description", content: "Security settings." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ServerPage page={Page} />,
});
