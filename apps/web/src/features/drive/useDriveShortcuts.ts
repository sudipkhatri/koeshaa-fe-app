"use client";

import { useEffect, useRef } from "react";

type Handlers = {
  enabled: boolean;
  onOpen: () => void;
  onRename: () => void;
  onDelete: () => void;
  onNewFolder: () => void;
  onSelectAll: () => void;
  onClear: () => void;
};

function typing(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
  );
}

/** Enter open, F2 rename, Delete, N new folder, Ctrl/Cmd+A select all, Escape clear. */
export function useDriveShortcuts(handlers: Handlers) {
  const latest = useRef(handlers);
  useEffect(() => {
    latest.current = handlers;
  });
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const h = latest.current;
      if (!h.enabled || typing(event.target) || document.querySelector('[role="dialog"]')) return;
      const key = event.key;
      if ((event.metaKey || event.ctrlKey) && key.toLowerCase() === "a") h.onSelectAll();
      else if (event.metaKey || event.ctrlKey || event.altKey) return;
      else if (key === "Enter") h.onOpen();
      else if (key === "F2") h.onRename();
      else if (key === "Delete" || key === "Backspace") h.onDelete();
      else if (key.toLowerCase() === "n") h.onNewFolder();
      else if (key === "Escape") h.onClear();
      else return;
      event.preventDefault();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
}
