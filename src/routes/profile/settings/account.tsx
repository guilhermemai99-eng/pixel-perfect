import { createFileRoute } from "@tanstack/react-router";
import Page from "@/app/profile/settings/account/page";
import { ServerPage } from "@/shims/server-page";

export const Route = createFileRoute("/profile/settings/account")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Account · PULSE" },
      { name: "description", content: "Your PULSE account." },
      { property: "og:title", content: "Account · PULSE" },
      { property: "og:description", content: "Your PULSE account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ServerPage page={Page} />,
});
