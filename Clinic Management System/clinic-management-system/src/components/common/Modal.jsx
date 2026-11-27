import { useEffect, useRef } from 'react';

/**
 * Wrapper around the native <dialog> element.
 * Children are only rendered while open, so forms start fresh every time.
 */
export default function Modal({ open, onClose, className = '', labelledBy, children }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog ref={ref} className={`clinic-dialog ${className}`} aria-labelledby={labelledBy} onClose={() => open && onClose?.()}>
      {open && children}
    </dialog>
  );
}
