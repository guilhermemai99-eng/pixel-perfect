import { createFileRoute } from "@tanstack/react-router";
import Page from "@/app/onboarding/page";
import { ServerPage } from "@/shims/server-page";

export const Route = createFileRoute("/onboarding")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Get started · PULSE" },
      { name: "description", content: "Set up your running identity on PULSE." },
      { property: "og:title", content: "Get started · PULSE" },
      { property: "og:description", content: "Set up your running identity on PULSE." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ServerPage page={Page} />,
});
