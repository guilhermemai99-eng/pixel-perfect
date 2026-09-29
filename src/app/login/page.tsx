import Link from "next/link";
import { PageHeader } from "@/app/components/page-header";
import { safeNext } from "@/lib/safe-next";

type Search = {
  next?: string;
  error?: string;
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const params = await searchParams;
  const next = safeNext(params.next);
  const error = params.error;

  return (
    <>
      <PageHeader variant="title" title="Log in" />
      <form className="form" action="/api/auth/sign-in" method="post">
        <input type="hidden" name="next" value={next} />
        <label>
          <span className="meta">Email</span>
          <input type="email" name="email" autoComplete="email" required />
        </label>
        <label>
          <span className="meta">Password</span>
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            required
          />
        </label>
        {error ? <p className="form-error">{error}</p> : null}
        <button className="btn primary" type="submit">
          Log in
        </button>
        <p className="lede">
          New here?{" "}
          <Link href={`/signup?next=${encodeURIComponent(next)}`}>Sign up</Link>
        </p>
      </form>
    </>
  );
}
