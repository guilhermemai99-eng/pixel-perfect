import { revalidatePath } from "next/cache";
import { disconnectStravaFn, syncStravaFn } from "@/lib/strava.functions";

export async function disconnectStrava() {
  const result = await disconnectStravaFn();
  revalidatePath("/profile");
  return result;
}

/** Manual fallback sync when webhooks are unavailable. */
export async function syncStravaNow() {
  const result = await syncStravaFn();
  revalidatePath("/profile");
  return result;
}
