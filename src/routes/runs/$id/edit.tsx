import { createFileRoute } from "@tanstack/react-router";
import Page from "@/app/runs/[id]/edit/page";
import { ServerPage } from "@/shims/server-page";

export const Route = createFileRoute("/runs/$id/edit")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Edit run · PULSE" },
      { name: "description", content: "Edit your social run." },
      { property: "og:title", content: "Edit run · PULSE" },
      { property: "og:description", content: "Edit your social run." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ServerPage page={Page} />,
});
