"use client";

import type { components } from "@keoshaa/api-client";
import { useState } from "react";

import { errorMessage, formatRetryTime } from "@/lib/errors";
import { useMessages } from "@/lib/locale";

import { importRowResultKey, rowFieldString } from "./import-row-label";
import { usePatchImportRow } from "./school-import-api";
import { Panel, SchoolButton, SchoolTextInput } from "./school-ui";

type RowRead = components["schemas"]["RowRead"];

export function ImportRowsPanel({
  organisationId,
  importId,
  rows,
  editable,
}: {
  organisationId: string;
  importId: string;
  rows: RowRead[];
  editable: boolean;
}) {
  const { locale, translate } = useMessages();
  const patch = usePatchImportRow(organisationId, importId);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState("");
  const [sectionDraft, setSectionDraft] = useState("");
  const [error, setError] = useState<string | null>(null);

  return (
    <Panel>
      <ul className="divide-y divide-admin-rule">
        {rows.map((row) => {
          const name = rowFieldString(row.data, "name");
          const grade = rowFieldString(row.data, "grade");
          const section = rowFieldString(row.data, "section");
          const isEditing = editable && editingId === row.id;
          return (
            <li key={row.id} className="flex flex-col gap-2 px-4.5 py-3.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold">
                    {translate("school.importRowNumber", { n: String(row.row_no) })} ·{" "}
                    {name || translate("school.notSet")}
                  </p>
                  <p className="text-caption text-admin-soft">
                    {[grade, section].filter(Boolean).join(" · ") || "—"}
                  </p>
                </div>
                <span className="text-caption font-semibold text-admin-ink">
                  {translate(importRowResultKey(row.result))}
                </span>
              </div>
              {isEditing ? (
                <div className="flex flex-wrap items-end gap-3">
                  <SchoolTextInput
                    label={translate("school.name")}
                    value={nameDraft}
                    onChange={(event) => setNameDraft(event.target.value)}
                    className="min-w-0 grow basis-40"
                  />
                  <SchoolTextInput
                    label={translate("school.section")}
                    value={sectionDraft}
                    onChange={(event) => setSectionDraft(event.target.value)}
                    className="w-full sm:w-28"
                  />
                  <SchoolButton
                    size="sm"
                    pending={patch.isPending}
                    onClick={() => {
                      setError(null);
                      void patch
                        .mutateAsync({
                          rowId: row.id,
                          data: {
                            name: nameDraft.trim(),
                            section: sectionDraft.trim(),
                          },
                        })
                        .then(() => setEditingId(null))
                        .catch((err: unknown) =>
                          setError(
                            errorMessage(err, translate, (seconds) =>
                              formatRetryTime(seconds, locale),
                            ),
                          ),
                        );
                    }}
                  >
                    {translate("school.save")}
                  </SchoolButton>
                  <SchoolButton
                    size="sm"
                    tone="quiet"
                    onClick={() => {
                      setEditingId(null);
                      setError(null);
                    }}
                  >
                    {translate("school.cancel")}
                  </SchoolButton>
                </div>
              ) : editable && (row.result === "missing" || row.result === "invalid_class") ? (
                <div>
                  <SchoolButton
                    size="sm"
                    tone="quiet"
                    onClick={() => {
                      setEditingId(row.id);
                      setNameDraft(name);
                      setSectionDraft(section);
                      setError(null);
                    }}
                  >
                    {translate("school.importFixRow")}
                  </SchoolButton>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
      {error ? (
        <p
          role="alert"
          className="border-t border-admin-rule px-4.5 py-3 text-caption text-admin-danger"
        >
          {error}
        </p>
      ) : null}
    </Panel>
  );
}
