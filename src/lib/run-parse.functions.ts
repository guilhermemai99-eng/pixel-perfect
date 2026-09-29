import { createServerFn } from "@tanstack/react-start";

type Column = string | number | null;
type Result = { error: string | null; columns: Record<string, Column> | null };

type Input = { fields: Record<string, string>; legacy: boolean | null };

/** Run-form validation runs on the server so the large city catalog never ships to the browser. */
export const parseRunForm = createServerFn({ method: "POST" })
  .inputValidator((data: Input) => data)
  .handler(async ({ data }): Promise<Result> => {
    const { parseRunFields, runLocationColumns } = await import("@/lib/parse-run");
    try {
      const f = parseRunFields(
        data.fields as never,
        new Date(),
        data.legacy === null ? undefined : { allowLegacyLocation: data.legacy },
      );
      return {
        error: null,
        columns: {
          title: f.title,
          description: f.description,
          starts_at: f.starts_at.toISOString(),
          ...runLocationColumns(f),
          meeting_point: f.meeting_point,
          distance_m: f.distance_m,
          pace_min_seconds_per_km: f.pace.min,
          pace_max_seconds_per_km: f.pace.max,
        } as Record<string, Column>,
      };
    } catch (error) {
      return { error: (error as Error).message, columns: null };
    }
  });
