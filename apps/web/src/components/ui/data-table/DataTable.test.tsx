import { createColumnHelper, useTable } from "@tanstack/react-table";
import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";

import { LocaleProvider } from "@/lib/locale";

import { DataTable } from "./DataTable";
import { TablePager } from "./TablePager";
import { dataTableFeatures } from "./table-features";

type Row = { id: string; name: string };

const helper = createColumnHelper<typeof dataTableFeatures, Row>();
const columns = helper.columns([helper.accessor("name", { header: "Name", enableSorting: true })]);

function Sample({ rows, fetching = false }: { rows: Row[]; fetching?: boolean }) {
  const [sorting, setSorting] = useState([{ id: "name", desc: false }]);
  const table = useTable({
    features: dataTableFeatures,
    data: rows,
    columns,
    state: { sorting },
    onSortingChange: (updater) => {
      setSorting(typeof updater === "function" ? updater(sorting) : updater);
    },
    getRowId: (row) => row.id,
  });
  return (
    <LocaleProvider>
      <DataTable
        table={table}
        fetching={fetching}
        footer={
          <TablePager
            shown={rows.length}
            pageSize={20}
            onPageSize={() => undefined}
            hasPrevious={false}
            hasNext={false}
            pending={false}
            onPrevious={() => undefined}
            onNext={() => undefined}
          />
        }
      />
    </LocaleProvider>
  );
}

describe("DataTable", () => {
  it("renders headers, rows and pager", () => {
    render(<Sample rows={[{ id: "1", name: "Alpha" }]} />);
    expect(screen.getByRole("columnheader", { name: "Name" })).toBeTruthy();
    expect(screen.getByText("Alpha")).toBeTruthy();
    expect(screen.getByRole("navigation", { name: "Pages" })).toBeTruthy();
  });

  it("marks the shell busy while fetching", () => {
    const { container } = render(<Sample rows={[{ id: "1", name: "Alpha" }]} fetching />);
    expect(container.querySelector("[aria-busy='true']")).toBeTruthy();
  });

  it("toggles sort from the column header button", () => {
    render(
      <Sample
        rows={[
          { id: "1", name: "Beta" },
          { id: "2", name: "Alpha" },
        ]}
      />,
    );
    const header = screen.getByRole("columnheader", { name: "Name" });
    expect(header.getAttribute("aria-sort")).toBe("ascending");
    fireEvent.click(screen.getByRole("button", { name: "Name" }));
    expect(header.getAttribute("aria-sort")).toBe("descending");
  });

  it("sorts the full list before applying pageWindow", () => {
    function Paged() {
      const [sorting, setSorting] = useState([{ id: "name", desc: false }]);
      const rows = [
        { id: "1", name: "Charlie" },
        { id: "2", name: "Alpha" },
        { id: "3", name: "Bravo" },
      ];
      const table = useTable({
        features: dataTableFeatures,
        data: rows,
        columns,
        state: { sorting },
        onSortingChange: (updater) => {
          setSorting(typeof updater === "function" ? updater(sorting) : updater);
        },
        getRowId: (row) => row.id,
      });
      return (
        <LocaleProvider>
          <DataTable table={table} pageWindow={{ offset: 0, size: 2 }} />
        </LocaleProvider>
      );
    }
    render(<Paged />);
    const cells = screen.getAllByRole("cell").map((cell) => cell.textContent);
    expect(cells).toEqual(["Alpha", "Bravo"]);
  });
});
