"use client";

import { useCallback, useState } from "react";

/** Selected item ids, with shift-click ranges over the order shown. */
export function useSelection(order: readonly string[]) {
  const [selected, setSelected] = useState<ReadonlySet<string>>(() => new Set());
  const [anchor, setAnchor] = useState<string | null>(null);

  const toggle = useCallback(
    (id: string, range = false) => {
      setSelected((current) => {
        const next = new Set(current);
        if (range && anchor !== null) {
          const from = order.indexOf(anchor);
          const to = order.indexOf(id);
          if (from !== -1 && to !== -1) {
            for (const item of order.slice(Math.min(from, to), Math.max(from, to) + 1))
              next.add(item);
            return next;
          }
        }
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      });
      setAnchor(id);
    },
    [anchor, order],
  );
  const selectAll = useCallback(() => setSelected(new Set(order)), [order]);
  const clear = useCallback(() => setSelected(new Set()), []);
  const visible = new Set([...selected].filter((id) => order.includes(id)));

  return { selected: visible, toggle, selectAll, clear };
}
