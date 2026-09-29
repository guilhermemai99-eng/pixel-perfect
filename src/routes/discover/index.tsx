import { createFileRoute } from "@tanstack/react-router";
import Page from "@/app/discover/page";
import Loading from "@/app/discover/loading";
import { ServerPage } from "@/shims/server-page";

export const Route = createFileRoute("/discover/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Discover runs · PULSE" },
      { name: "description", content: "Discover upcoming social runs and runners at your pace." },
      { property: "og:title", content: "Discover runs · PULSE" },
      { property: "og:description", content: "Discover upcoming social runs and runners at your pace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ServerPage page={Page} loading={<Loading />} />,
});
