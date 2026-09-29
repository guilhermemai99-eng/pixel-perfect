import { LoginForm } from "@/app/components/auth-forms";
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
      <LoginForm next={next} initialError={error} />
    </>
  );
}
