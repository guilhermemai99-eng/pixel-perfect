import { createFileRoute } from "@tanstack/react-router";
import Page from "@/app/profile/prs/page";
import { ServerPage } from "@/shims/server-page";

export const Route = createFileRoute("/profile/prs")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Personal records · PULSE" },
      { name: "description", content: "Your personal records at 5K, 10K, half and marathon." },
      { property: "og:title", content: "Personal records · PULSE" },
      { property: "og:description", content: "Your personal records at 5K, 10K, half and marathon." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ServerPage page={Page} />,
});
