import { createFileRoute } from "@tanstack/react-router";
import Page from "@/app/runs/all/page";
import { ServerPage } from "@/shims/server-page";

export const Route = createFileRoute("/runs/all")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "All my runs · PULSE" },
      { name: "description", content: "Every run you have hosted or joined." },
      { property: "og:title", content: "All my runs · PULSE" },
      { property: "og:description", content: "Every run you have hosted or joined." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ServerPage page={Page} />,
});
