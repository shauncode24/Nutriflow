// The loading and failed states of a panel.
export default function LoadState({ data, error, onRetry }) {
  if (error) {
    return (
      <div className="error-text" role="alert">
        {error}
        <button type="button" className="link-button" onClick={onRetry}>
          Try again
        </button>
      </div>
    );
  }
  return data ? null : <p className="info-text">Loading…</p>;
}
