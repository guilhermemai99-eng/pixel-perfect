import { createFileRoute } from "@tanstack/react-router";
import Page from "@/app/page";
import { ServerPage } from "@/shims/server-page";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "PULSE — Find your pace. Run together." },
      { name: "description", content: "Find, create, and join pace-compatible social runs near you." },
      { property: "og:title", content: "PULSE — Find your pace. Run together." },
      { property: "og:description", content: "Find, create, and join pace-compatible social runs near you." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ServerPage page={Page} />,
});
