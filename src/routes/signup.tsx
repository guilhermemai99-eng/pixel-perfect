import { createFileRoute } from "@tanstack/react-router";
import Page from "@/app/signup/page";
import { ServerPage } from "@/shims/server-page";

export const Route = createFileRoute("/signup")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Sign up · PULSE" },
      { name: "description", content: "Create your PULSE account and find runners at your pace." },
      { property: "og:title", content: "Sign up · PULSE" },
      { property: "og:description", content: "Create your PULSE account and find runners at your pace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ServerPage page={Page} />,
});
