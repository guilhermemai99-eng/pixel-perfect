import { createFileRoute } from "@tanstack/react-router";
import Page from "@/app/profile/settings/profile/page";
import { ServerPage } from "@/shims/server-page";

export const Route = createFileRoute("/profile/settings/profile")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Edit profile · PULSE" },
      { name: "description", content: "Edit your name, handle, photo and bio." },
      { property: "og:title", content: "Edit profile · PULSE" },
      { property: "og:description", content: "Edit your name, handle, photo and bio." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ServerPage page={Page} />,
});
