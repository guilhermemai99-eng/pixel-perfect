"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <>
      <header className="page-header">
        <p className="page-title">PULSE</p>
      </header>
      <section className="hero">
        <h1>Something broke.</h1>
        <p className="lede">
          {error.message || "A server error stopped this page."}
        </p>
        <div className="empty-actions">
          <button className="btn primary" type="button" onClick={() => reset()}>
            Try again
          </button>
          <Link className="btn" href="/login">
            Log in
          </Link>
        </div>
      </section>
    </>
  );
}
