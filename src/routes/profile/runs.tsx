import { createFileRoute } from "@tanstack/react-router";
import Page from "@/app/profile/runs/page";
import { ServerPage } from "@/shims/server-page";

export const Route = createFileRoute("/profile/runs")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Your runs · PULSE" },
      { name: "description", content: "Runs you host and join." },
      { property: "og:title", content: "Your runs · PULSE" },
      { property: "og:description", content: "Runs you host and join." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ServerPage page={Page} />,
});
