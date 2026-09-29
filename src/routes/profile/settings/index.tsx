import { createFileRoute } from "@tanstack/react-router";
import Page from "@/app/profile/settings/page";
import { ServerPage } from "@/shims/server-page";

export const Route = createFileRoute("/profile/settings/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Settings · PULSE" },
      { name: "description", content: "Manage your PULSE account settings." },
      { property: "og:title", content: "Settings · PULSE" },
      { property: "og:description", content: "Manage your PULSE account settings." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ServerPage page={Page} />,
});
