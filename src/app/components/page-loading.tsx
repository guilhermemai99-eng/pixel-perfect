export function PageLoading() {
  return (
    <div className="pulse-loading" aria-busy="true" aria-live="polite">
      <svg className="pulse-line" viewBox="0 0 120 24" aria-hidden>
        <polyline points="0,12 38,12 46,3 56,21 64,12 120,12" />
      </svg>
      <span className="sr-only">Loading</span>
      <div className="skeleton-stack" aria-hidden>
        {[0, 1, 2].map((i) => (
          <div key={i} className="skeleton-card" style={{ animationDelay: `${i * 120}ms` }}>
            <span className="skeleton-km" />
            <span className="skeleton-line" />
            <span className="skeleton-line short" />
          </div>
        ))}
      </div>
    </div>
  );
}
