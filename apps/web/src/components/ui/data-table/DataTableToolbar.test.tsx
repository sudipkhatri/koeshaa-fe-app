import { createColumnHelper, useTable } from "@tanstack/react-table";
import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { renderAdmin } from "@/test/admin-test-utils";

import { DataTable } from "./DataTable";
import { DataTableToolbar } from "./DataTableToolbar";
import { dataTableFeatures, type DataTableFeatures } from "./table-features";

type Row = { id: string; name: string; city: string };
const helper = createColumnHelper<DataTableFeatures, Row>();
const columns = helper.columns([
  helper.accessor("name", { header: "Name" }),
  helper.accessor("city", { header: "City" }),
]);
const rows: Row[] = [
  { id: "1", name: "Everest School", city: "Kathmandu" },
  { id: "2", name: "Lumbini Academy", city: "Butwal" },
];

function Harness() {
  const table = useTable({
    features: dataTableFeatures,
    data: rows,
    columns,
    getRowId: (row) => row.id,
  });
  return (
    <>
      <DataTableToolbar table={table} />
      <DataTable table={table} />
    </>
  );
}

describe("DataTableToolbar search", () => {
  it("matches text in any column", () => {
    renderAdmin(<Harness />);
    const search = screen.getByPlaceholderText("Search this table");
    fireEvent.change(search, { target: { value: "butwal" } });
    expect(screen.queryByText("Everest School")).toBeNull();
    expect(screen.getByText("Lumbini Academy")).toBeTruthy();
    fireEvent.change(search, { target: { value: "everest" } });
    expect(screen.getByText("Everest School")).toBeTruthy();
    expect(screen.queryByText("Lumbini Academy")).toBeNull();
  });

  it("filters one column from its header and clears it", () => {
    renderAdmin(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: "Filter City" }));
    const box = screen.getByRole("dialog", { name: "Filter City" });
    fireEvent.change(within(box).getByLabelText("Condition"), { target: { value: "startsWith" } });
    fireEvent.change(within(box).getByLabelText("Filter…"), { target: { value: "but" } });
    expect(screen.queryByText("Everest School")).toBeNull();
    expect(screen.getByText("Lumbini Academy")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(screen.getByText("Everest School")).toBeTruthy();
  });
});
