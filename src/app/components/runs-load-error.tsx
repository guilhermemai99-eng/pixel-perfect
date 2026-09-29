import { EmptyState } from "@/app/components/empty-state";
import { createCtaLabel, runsLoadBody, runsLoadTitle } from "@/lib/voice";

export function RunsLoadError({
  retryHref = "/",
}: {
  retryHref?: string;
}) {
  return (
    <EmptyState
      title={runsLoadTitle()}
      body={runsLoadBody()}
      primaryHref={retryHref}
      primaryLabel="Try again"
      secondaryHref="/runs/new"
      secondaryLabel={createCtaLabel()}
    />
  );
}
