import { createFileRoute } from "@tanstack/react-router";
import Page from "@/app/profile/page";
import Loading from "@/app/profile/loading";
import { ServerPage } from "@/shims/server-page";

export const Route = createFileRoute("/profile/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Your profile · PULSE" },
      { name: "description", content: "Your running identity, runs and records." },
      { property: "og:title", content: "Your profile · PULSE" },
      { property: "og:description", content: "Your running identity, runs and records." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ServerPage page={Page} loading={<Loading />} />,
});
