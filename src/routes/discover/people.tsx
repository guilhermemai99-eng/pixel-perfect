import { createFileRoute } from "@tanstack/react-router";
import Page from "@/app/discover/people/page";
import { ServerPage } from "@/shims/server-page";

export const Route = createFileRoute("/discover/people")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Find runners · PULSE" },
      { name: "description", content: "Find runners who match your pace." },
      { property: "og:title", content: "Find runners · PULSE" },
      { property: "og:description", content: "Find runners who match your pace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ServerPage page={Page} />,
});
