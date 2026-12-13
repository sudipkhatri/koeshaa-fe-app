"use client";
import { useState } from "react";
import { LocaleProvider } from "@/lib/locale";
import { DashboardGrid } from "@/components/admin/widgets";
import type { Placement } from "@/components/admin/widgets/use-dashboard-layout";

const start: Placement[] = [
  { id: "a", x: 0, y: 0, w: 3, h: 3 },
  { id: "b", x: 3, y: 0, w: 3, h: 3 },
  { id: "c", x: 0, y: 3, w: 8, h: 9 },
];

export default function Page() {
  const [items, setItems] = useState(start);
  const [hidden, setHidden] = useState<string[]>([]);
  return (
    <LocaleProvider>
      <div className="p-8">
        <pre id="state">{JSON.stringify({ items, hidden })}</pre>
        <DashboardGrid
          label="check"
          items={items
            .filter((item) => !hidden.includes(item.id))
            .map((item) => ({
              ...item,
              name: item.id,
              content: (
                <div className="h-full rounded-xl bg-admin-surface p-4 shadow-soft">
                  Widget {item.id}
                </div>
              ),
            }))}
          onMove={(next) => setItems((old) => old.map((o) => next.find((n) => n.id === o.id) ?? o))}
          onHide={(id) => setHidden((h) => [...h, id])}
        />
      </div>
    </LocaleProvider>
  );
}
