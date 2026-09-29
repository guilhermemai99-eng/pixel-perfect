import { createFileRoute } from "@tanstack/react-router";
import Page from "@/app/profile/settings/privacy/page";
import { ServerPage } from "@/shims/server-page";

export const Route = createFileRoute("/profile/settings/privacy")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Privacy · PULSE" },
      { name: "description", content: "Control who can see your profile." },
      { property: "og:title", content: "Privacy · PULSE" },
      { property: "og:description", content: "Control who can see your profile." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ServerPage page={Page} />,
});
