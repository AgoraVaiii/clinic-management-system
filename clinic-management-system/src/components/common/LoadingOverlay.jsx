import { useEffect, useRef } from 'react';
import { useLoadingMessage } from '../../services/loadingStore';

/**
 * Full-screen loading overlay shown while the user waits on the clinic API.
 * It is a modal <dialog> so it sits above other open dialogs and blocks repeat clicks.
 * The CSS fades it in after a short delay, so fast responses do not flash a spinner.
 */
export default function LoadingOverlay() {
  const message = useLoadingMessage();
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (message && !dialog.open) dialog.showModal();
    if (!message && dialog.open) dialog.close();
  }, [message]);

  return (
    <dialog ref={ref} className="loading-overlay" aria-busy="true" onCancel={(e) => e.preventDefault()}>
      {message && (
        <div className="loading-card" role="status" aria-live="polite">
          <span className="loading-spinner" aria-hidden="true" />
          <span>{message}</span>
        </div>
      )}
    </dialog>
  );
}
