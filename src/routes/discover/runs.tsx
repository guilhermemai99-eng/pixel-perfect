import { createFileRoute } from "@tanstack/react-router";
import Page from "@/app/discover/runs/page";
import { ServerPage } from "@/shims/server-page";

export const Route = createFileRoute("/discover/runs")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Search runs · PULSE" },
      { name: "description", content: "Search upcoming social runs by place and pace." },
      { property: "og:title", content: "Search runs · PULSE" },
      { property: "og:description", content: "Search upcoming social runs by place and pace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ServerPage page={Page} />,
});
