import { createFileRoute } from "@tanstack/react-router";
import Page from "@/app/profile/score/page";
import { ServerPage } from "@/shims/server-page";

export const Route = createFileRoute("/profile/score")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Athlete score · PULSE" },
      { name: "description", content: "How your PULSE athlete score is calculated." },
      { property: "og:title", content: "Athlete score · PULSE" },
      { property: "og:description", content: "How your PULSE athlete score is calculated." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ServerPage page={Page} />,
});
