import { useEffect, useRef } from 'react';

/**
 * Wires a native <dialog> to an `open` flag. showModal() gives focus trapping,
 * Esc handling and a backdrop for free.
 */
export function useDialog(open: boolean) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return ref;
}
