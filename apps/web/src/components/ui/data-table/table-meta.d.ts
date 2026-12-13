import type { RowData, TableFeatures } from "@tanstack/react-table";

declare module "@tanstack/table-core" {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TFeatures extends TableFeatures, TData extends RowData, TValue> {
    align?: "left" | "right";
    muted?: boolean;
    /**
     * The column's filter: text with an operator by default, a checklist of fixed `options`,
     * or `false` for none.
     */
    filter?: false | { options: { value: string; label: string }[] };
  }
}
