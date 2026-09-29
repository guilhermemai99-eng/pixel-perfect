import { createFileRoute } from "@tanstack/react-router";

const SAFE_PATH = /^[0-9a-f-]{36}\/(xs|sm|md|lg|xl)\.webp$/i;

/** Serves profile photos from private storage. Only sized photo files are reachable. */
export const Route = createFileRoute("/api/public/avatars/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const path = String((params as { _splat?: string })._splat ?? "");
        if (!SAFE_PATH.test(path)) return new Response("Not found", { status: 404 });
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin.storage.from("avatars").download(path);
        if (error || !data) return new Response("Not found", { status: 404 });
        return new Response(data, {
          headers: {
            "content-type": "image/webp",
            "cache-control": "public, max-age=300",
          },
        });
      },
    },
  },
});
