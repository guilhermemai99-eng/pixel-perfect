import { createFileRoute } from "@tanstack/react-router";
import Page from "@/app/profile/identity/page";
import { ServerPage } from "@/shims/server-page";

export const Route = createFileRoute("/profile/identity")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Running identity · PULSE" },
      { name: "description", content: "Edit your running identity." },
      { property: "og:title", content: "Running identity · PULSE" },
      { property: "og:description", content: "Edit your running identity." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ServerPage page={Page} />,
});
