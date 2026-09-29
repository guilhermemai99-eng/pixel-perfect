import { createFileRoute } from "@tanstack/react-router";
import Page from "@/app/home/friends/page";
import { ServerPage } from "@/shims/server-page";

export const Route = createFileRoute("/home/friends")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Friends running · PULSE" },
      { name: "description", content: "See where the runners you follow are heading next." },
      { property: "og:title", content: "Friends running · PULSE" },
      { property: "og:description", content: "See where the runners you follow are heading next." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ServerPage page={Page} />,
});
