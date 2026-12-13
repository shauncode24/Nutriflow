export function PageLoading() {
  return <p className="page-message">Loading...</p>;
}

// Shown when a page crashes, or cannot be downloaded (for example just after a new deploy).
export function PageError() {
  return (
    <div className="page-message">
      <p className="error-text">Something went wrong on this page.</p>
      <button type="button" className="link-button" onClick={() => window.location.reload()}>
        Reload
      </button>
    </div>
  );
}
