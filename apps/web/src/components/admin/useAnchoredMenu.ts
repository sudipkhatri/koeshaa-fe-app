"use client";

import { useLayoutEffect, useState, type CSSProperties, type RefObject } from "react";

const GAP = 4;

/**
 * Fixed-position style for a menu attached to its trigger, so containers that clip overflow
 * (tables, cards) cannot cut it off. Opens upward when there is not enough room below.
 */
export function useAnchoredMenu(
  open: boolean,
  trigger: RefObject<HTMLElement | null>,
  menuHeight = 320,
): CSSProperties | undefined {
  const [style, setStyle] = useState<CSSProperties>();
  useLayoutEffect(() => {
    if (!open || !trigger.current) return;
    function place() {
      const rect = trigger.current?.getBoundingClientRect();
      if (!rect) return;
      const right = Math.max(8, window.innerWidth - rect.right);
      const below = window.innerHeight - rect.bottom;
      setStyle(
        below < menuHeight && rect.top > below
          ? { position: "fixed", right, bottom: window.innerHeight - rect.top + GAP }
          : { position: "fixed", right, top: rect.bottom + GAP },
      );
    }
    place();
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [open, trigger, menuHeight]);
  return open ? style : undefined;
}
