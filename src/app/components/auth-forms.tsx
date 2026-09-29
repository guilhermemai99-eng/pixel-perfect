import Link from "next/link";
import { useState, type FormEvent } from "react";
import { navReplace } from "@/shims/navigate";
import { bumpRefresh } from "@/shims/refresh";
import { signInWithEmail, signUpWithEmail } from "@/lib/auth-client";

export function LoginForm({ next, initialError }: { next: string; initialError?: string }) {
  const [error, setError] = useState(initialError ?? "");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    const result = await signInWithEmail(String(form.get("email") ?? ""), String(form.get("password") ?? ""), next);
    setBusy(false);
    if (result.error || !result.dest) {
      setError(result.error ?? "Could not complete login. Try again.");
      return;
    }
    bumpRefresh();
    navReplace(result.dest);
  }

  return (
    <form className="form" onSubmit={onSubmit}>
      <label>
        <span className="meta">Email</span>
        <input type="email" name="email" autoComplete="email" required />
      </label>
      <label>
        <span className="meta">Password</span>
        <input type="password" name="password" autoComplete="current-password" required />
      </label>
      {error ? <p className="form-error">{error}</p> : null}
      <button className="btn primary" type="submit" disabled={busy}>
        {busy ? "Logging in…" : "Log in"}
      </button>
      <p className="lede">
        New here? <Link href={`/signup?next=${encodeURIComponent(next)}`}>Sign up</Link>
      </p>
    </form>
  );
}

export function SignupForm({ next, initialError }: { next: string; initialError?: string }) {
  const [error, setError] = useState(initialError ?? "");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    const result = await signUpWithEmail(
      String(form.get("email") ?? ""),
      String(form.get("password") ?? ""),
      String(form.get("display_name") ?? ""),
      next,
    );
    setBusy(false);
    if (result.error || !result.dest) {
      setError(result.error ?? "Could not create this account. Try again.");
      return;
    }
    bumpRefresh();
    navReplace(result.dest);
  }

  return (
    <form className="form" onSubmit={onSubmit}>
      <label>
        <span className="meta">Name</span>
        <input name="display_name" autoComplete="name" required />
      </label>
      <label>
        <span className="meta">Email</span>
        <input type="email" name="email" autoComplete="email" required />
      </label>
      <label>
        <span className="meta">Password</span>
        <input type="password" name="password" autoComplete="new-password" minLength={6} required />
      </label>
      {error ? <p className="form-error">{error}</p> : null}
      <button className="btn primary" type="submit" disabled={busy}>
        {busy ? "Creating account…" : "Create account"}
      </button>
      <p className="lede">
        Already have an account? <Link href={`/login?next=${encodeURIComponent(next)}`}>Log in</Link>
      </p>
    </form>
  );
}

export function SignOutButton({ className, label = "Log out" }: { className?: string; label?: string }) {
  return (
    <button
      className={className}
      type="button"
      onClick={async () => {
        const { signOut } = await import("@/lib/auth-client");
        await signOut();
        bumpRefresh();
        navReplace("/");
      }}
    >
      {label}
    </button>
  );
}
