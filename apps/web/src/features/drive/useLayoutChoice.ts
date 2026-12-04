"use client";

import { useState } from "react";

import type { Layout } from "./DriveControls";

const KEY = "keoshaa.driveLayout";

function read(): Layout {
  if (typeof window === "undefined") return "grid";
  try {
    return window.localStorage.getItem(KEY) === "list" ? "list" : "grid";
  } catch {
    return "grid";
  }
}

/** Grid or list, remembered in this browser (a convenience; nothing breaks without it). */
export function useLayoutChoice(): [Layout, (next: Layout) => void] {
  const [layout, setLayout] = useState<Layout>(read);
  return [
    layout,
    (next) => {
      setLayout(next);
      try {
        window.localStorage.setItem(KEY, next);
      } catch {
        // Storage can be blocked; the choice then lasts for this visit only.
      }
    },
  ];
}
