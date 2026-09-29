import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/locations")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { nearestMunicipality, searchLocations } = await import("@/lib/locations/catalog");
        const { searchParams } = new URL(request.url);
        const latRaw = searchParams.get("lat") ?? "";
        const lngRaw = searchParams.get("lng") ?? "";
        if (latRaw && lngRaw) {
          const latitude = Number(latRaw);
          const longitude = Number(lngRaw);
          if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
            return Response.json({ municipality: null });
          }
          return Response.json({ municipality: nearestMunicipality(latitude, longitude) });
        }
        const query = (searchParams.get("q") ?? "").slice(0, 120);
        return Response.json({ places: searchLocations(query) });
      },
    },
  },
});
