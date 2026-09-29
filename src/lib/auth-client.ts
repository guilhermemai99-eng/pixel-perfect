import { db } from "@/lib/supabase/server";
import { ensureProfile } from "@/lib/auth";
import { runIdFromPath, safeNext } from "@/lib/safe-next";

export function publicAuthMessage(message: string) {
  if (/email rate limit/i.test(message)) return "Too many attempts. Wait a few minutes and try again.";
  if (/already (been )?registered|already exists/i.test(message)) return "This email already has an account. Log in.";
  if (/invalid login credentials/i.test(message)) return "Wrong email or password.";
  return message || "Could not complete login. Try again.";
}

async function tryJoinRun(userId: string, runId: string) {
  try {
    const { data: run } = await db.from("social_runs").select("id, status, starts_at").eq("id", runId).maybeSingle();
    if (!run || run.status !== "scheduled" || new Date(run.starts_at) <= new Date()) return;
    const { data: existing } = await db
      .from("social_run_participants")
      .select("rsvp_status")
      .eq("social_run_id", runId)
      .eq("user_id", userId)
      .maybeSingle();
    if (existing) {
      await db
        .from("social_run_participants")
        .update({ rsvp_status: "going", responded_at: new Date().toISOString() })
        .eq("social_run_id", runId)
        .eq("user_id", userId);
      return;
    }
    await db.from("social_run_participants").insert({ social_run_id: runId, user_id: userId, rsvp_status: "going" });
  } catch {
    // Stay signed in even if the RSVP write fails.
  }
}

/** After sign-in: make sure a profile exists, join the run the user came from, and pick the next page. */
async function finishAuth(next: string, forceOnboarding: boolean) {
  const { data } = await db.auth.getUser();
  const user = data.user;
  if (!user) return next;
  const profile = await ensureProfile(db, user);
  const runId = runIdFromPath(next);
  if (runId) await tryJoinRun(user.id, runId);
  if (forceOnboarding || !profile.onboarding_completed_at) return "/onboarding";
  return next;
}

export async function signInWithEmail(email: string, password: string, nextRaw: string) {
  const next = safeNext(nextRaw);
  const { error } = await db.auth.signInWithPassword({ email: email.trim(), password });
  if (error) return { error: publicAuthMessage(error.message), dest: null };
  return { error: null, dest: await finishAuth(next, false) };
}

export async function signUpWithEmail(email: string, password: string, displayName: string, nextRaw: string) {
  const next = safeNext(nextRaw);
  const { data, error } = await db.auth.signUp({
    email: email.trim(),
    password,
    options: {
      emailRedirectTo: typeof window !== "undefined" ? window.location.origin : undefined,
      data: { display_name: displayName.trim() || "Runner" },
    },
  });
  if (error) return { error: publicAuthMessage(error.message), dest: null };
  if (!data.session) {
    return { error: "Check your email to confirm your account, then log in.", dest: null };
  }
  return { error: null, dest: await finishAuth(next, true) };
}

export async function signOut() {
  await db.auth.signOut();
}
