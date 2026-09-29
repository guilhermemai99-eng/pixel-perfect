export function PageLoading() {
  return (
    <div className="pulse-loading" aria-busy="true" aria-live="polite">
      <p className="pulse-loading-mark">PULSE</p>
      <p className="lede">Finding your people…</p>
    </div>
  );
}
