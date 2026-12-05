// Per-section loading, error and empty states for the For You page.

export const SectionError = ({ message, onRetry }: { message: string; onRetry: () => void }) => (
  <div className="fy-error" role="alert"><p>{message}</p><button type="button" className="fy-button-secondary" onClick={onRetry}>Retry</button></div>
)

export const SectionSkeleton = ({ label, cards = 1 }: { label: string; cards?: number }) => (
  <div className="fy-grid" aria-label={label} aria-busy="true">
    {Array.from({ length: cards }, (_, i) => <div key={i} className="fy-card fy-skeleton"><span /><span /><span /></div>)}
  </div>
)
