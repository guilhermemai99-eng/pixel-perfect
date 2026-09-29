import { createFileRoute } from "@tanstack/react-router";
import Page from "@/app/runs/[id]/page";
import Loading from "@/app/runs/[id]/loading";
import { ServerPage } from "@/shims/server-page";

export const Route = createFileRoute("/runs/$id/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Social run · PULSE" },
      { name: "description", content: "Join this social run on PULSE." },
      { property: "og:title", content: "Social run · PULSE" },
      { property: "og:description", content: "Join this social run on PULSE." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ServerPage page={Page} loading={<Loading />} />,
});
