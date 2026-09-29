import { createFileRoute } from "@tanstack/react-router";
import Page from "@/app/runs/page";
import { ServerPage } from "@/shims/server-page";

export const Route = createFileRoute("/runs/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "My runs · PULSE" },
      { name: "description", content: "Your upcoming and past social runs." },
      { property: "og:title", content: "My runs · PULSE" },
      { property: "og:description", content: "Your upcoming and past social runs." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ServerPage page={Page} />,
});
