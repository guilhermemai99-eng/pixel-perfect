import Link from "next/link";
import { PageHeader } from "@/app/components/page-header";

export default function NotFound() {
  return (
    <>
      <PageHeader variant="back" title="Back" backHref="/" />
      <div className="empty-state">
        <h2>Run not found</h2>
        <p className="lede">This social run is gone, or the link is wrong.</p>
        <div className="empty-actions">
          <Link className="btn primary" href="/">
            Home
          </Link>
          <Link className="btn" href="/discover">
            Discover
          </Link>
        </div>
      </div>
    </>
  );
}
