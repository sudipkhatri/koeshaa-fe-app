"use client";

import { useEffect, type RefObject } from "react";

/** Closes an open popover on an outside click or Escape. */
export function useDismissibleClose(
  open: boolean,
  onClose: () => void,
  rootRef: RefObject<HTMLElement | null>,
): void {
  useEffect(() => {
    if (!open) return;
    function onPointer(event: MouseEvent) {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) onClose();
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose, rootRef]);
}
