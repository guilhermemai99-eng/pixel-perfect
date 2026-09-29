import Link from "next/link";
import { PageHeader } from "@/app/components/page-header";
import { safeNext } from "@/lib/safe-next";

type Search = {
  next?: string;
  error?: string;
};

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const params = await searchParams;
  const next = safeNext(params.next);
  const error = params.error;

  return (
    <>
      <PageHeader variant="title" title="Sign up" />
      <form className="form" action="/api/auth/sign-up" method="post">
        <input type="hidden" name="next" value={next} />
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
          <input
            type="password"
            name="password"
            autoComplete="new-password"
            minLength={6}
            required
          />
        </label>
        {error ? <p className="form-error">{error}</p> : null}
        <button className="btn primary" type="submit">
          Create account
        </button>
        <p className="lede">
          Already have an account?{" "}
          <Link href={`/login?next=${encodeURIComponent(next)}`}>Log in</Link>
        </p>
      </form>
    </>
  );
}
