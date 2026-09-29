import { createFileRoute } from "@tanstack/react-router";
import Page from "@/app/u/[handle]/page";
import { ServerPage } from "@/shims/server-page";

export const Route = createFileRoute("/u/$handle")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Runner profile · PULSE" },
      { name: "description", content: "A runner on PULSE." },
      { property: "og:title", content: "Runner profile · PULSE" },
      { property: "og:description", content: "A runner on PULSE." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ServerPage page={Page} />,
});
