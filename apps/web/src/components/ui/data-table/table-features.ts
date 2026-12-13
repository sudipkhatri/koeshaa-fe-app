import {
  columnFilteringFeature,
  columnVisibilityFeature,
  createFilteredRowModel,
  createSortedRowModel,
  filterFns,
  globalFilteringFeature,
  rowSelectionFeature,
  rowSortingFeature,
  sortFns,
  tableFeatures,
  type Row,
  type RowData,
  type TableFeatures,
} from "@tanstack/react-table";

export const FILTER_OPERATORS = [
  "contains",
  "notContains",
  "equals",
  "notEqual",
  "startsWith",
  "endsWith",
  "blank",
  "notBlank",
] as const;
export type FilterOperator = (typeof FILTER_OPERATORS)[number];
export type ColumnFilterValue = { operator: FilterOperator; text: string } | { values: string[] };

/** AG Grid-style filter: chosen values (a column with fixed options), or an operator and text. */
function columnFilter<TFeatures extends TableFeatures, TData extends RowData>(
  row: Row<TFeatures, TData>,
  columnId: string,
  filterValue: unknown,
): boolean {
  const filter = (filterValue ?? {}) as Partial<{
    operator: FilterOperator;
    text: string;
    values: string[];
  }>;
  if (filter.values) return filter.values.includes(String(row.getValue(columnId) ?? ""));
  const { operator, text } = filter;
  const cell = String(row.getValue(columnId) ?? "")
    .trim()
    .toLowerCase();
  const query = String(text ?? "")
    .trim()
    .toLowerCase();
  switch (operator) {
    case "blank":
      return cell === "";
    case "notBlank":
      return cell !== "";
    case "equals":
      return cell === query;
    case "notEqual":
      return cell !== query;
    case "startsWith":
      return cell.startsWith(query);
    case "endsWith":
      return cell.endsWith(query);
    case "notContains":
      return !cell.includes(query);
    default:
      return cell.includes(query);
  }
}
columnFilter.autoRemove = (value: unknown) => {
  const filter = value as
    Partial<{ operator: FilterOperator; text: string; values: string[] }> | undefined;
  if (filter?.values) return filter.values.length === 0;
  if (!filter?.operator) return true;
  return filter.operator !== "blank" && filter.operator !== "notBlank" && !filter.text?.trim();
};

/** Shared feature set for Keoshaa data tables: sorting, column and table search, column visibility and row selection (pagination is manual via Query). */
export const dataTableFeatures = tableFeatures({
  rowSortingFeature,
  columnVisibilityFeature,
  rowSelectionFeature,
  columnFilteringFeature,
  globalFilteringFeature,
  sortedRowModel: createSortedRowModel(),
  filteredRowModel: createFilteredRowModel(),
  sortFns,
  filterFns: {
    ...filterFns,
    includesString: columnFilter,
    inNumberRange: columnFilter,
    equals: columnFilter,
    weakEquals: columnFilter,
  },
});

export type DataTableFeatures = typeof dataTableFeatures;
