import { createFileRoute } from "@tanstack/react-router";
import Page from "@/app/runs/new/page";
import { ServerPage } from "@/shims/server-page";

export const Route = createFileRoute("/runs/new")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Create a run · PULSE" },
      { name: "description", content: "Host a social run at your pace." },
      { property: "og:title", content: "Create a run · PULSE" },
      { property: "og:description", content: "Host a social run at your pace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ServerPage page={Page} />,
});
