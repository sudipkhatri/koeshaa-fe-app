import { describe, expect, it } from "vitest";

import { useSchoolLeadsTableStore } from "./school-leads-table-store";

describe("school leads table store", () => {
  it("resets cursors when status or page size changes", () => {
    useSchoolLeadsTableStore.getState().reset();
    useSchoolLeadsTableStore.getState().pushCursor("page-2");
    expect(useSchoolLeadsTableStore.getState().cursors).toEqual([null, "page-2"]);
    useSchoolLeadsTableStore.getState().setStatus("new");
    expect(useSchoolLeadsTableStore.getState().cursors).toEqual([null]);
    useSchoolLeadsTableStore.getState().pushCursor("page-2");
    useSchoolLeadsTableStore.getState().setPageSize(50);
    expect(useSchoolLeadsTableStore.getState().pageSize).toBe(50);
    expect(useSchoolLeadsTableStore.getState().cursors).toEqual([null]);
  });

  it("keeps sorting and search in the store for later API wiring", () => {
    useSchoolLeadsTableStore.getState().reset();
    useSchoolLeadsTableStore.getState().setSorting([{ id: "school_name", desc: false }]);
    useSchoolLeadsTableStore.getState().setSearch("shree");
    expect(useSchoolLeadsTableStore.getState().sorting).toEqual([
      { id: "school_name", desc: false },
    ]);
    expect(useSchoolLeadsTableStore.getState().search).toBe("shree");
  });
});
