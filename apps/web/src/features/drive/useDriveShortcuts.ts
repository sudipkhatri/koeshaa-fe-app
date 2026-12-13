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

const CHOICE_INPUT_TYPES = new Set(["checkbox", "radio"]);
const CONTROL_KEYS = new Set(["Enter", "Backspace", "Delete"]);
const CONTROL_SELECTOR = 'button, a[href], summary, [role^="menuitem"]';

function isTextEntry(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  if (target instanceof HTMLInputElement) return !CHOICE_INPUT_TYPES.has(target.type);
  return target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement;
}

function ownsKey(target: EventTarget | null, key: string): boolean {
  return (
    CONTROL_KEYS.has(key) && target instanceof Element && target.closest(CONTROL_SELECTOR) !== null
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
      const handlers = latest.current;
      const { key, target } = event;
      if (
        !handlers.enabled ||
        event.defaultPrevented ||
        isTextEntry(target) ||
        ownsKey(target, key) ||
        document.querySelector('[role="dialog"]')
      )
        return;
      if ((event.metaKey || event.ctrlKey) && key.toLowerCase() === "a") handlers.onSelectAll();
      else if (event.metaKey || event.ctrlKey || event.altKey) return;
      else if (key === "Enter") handlers.onOpen();
      else if (key === "F2") handlers.onRename();
      else if (key === "Delete" || key === "Backspace") handlers.onDelete();
      else if (key.toLowerCase() === "n") handlers.onNewFolder();
      else if (key === "Escape") handlers.onClear();
      else return;
      event.preventDefault();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
}
