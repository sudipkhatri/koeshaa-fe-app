"use client";

import { useId, useState } from "react";

import { AdminIcon } from "@/components/admin/AdminIcon";
import { SEARCH_DEBOUNCE_MS } from "@/lib/create-cursor-list-store";
import { useMessages } from "@/lib/locale";
import { useDebouncedValue } from "@/lib/useDebouncedValue";
import { useOrganisationsPage } from "@/features/organisations";

const SCHOOL_PICKER_LIMIT = 50;

/**
 * One school field for RBAC `scope_id`.
 * Typing opens matching schools from `GET /api/v1/organisations?kind=school&q=…`.
 * The query waits `SEARCH_DEBOUNCE_MS` so each keystroke does not hit the API.
 */
export function SchoolScopeField({
  label,
  value,
  onChange,
  error,
}: {
  label: string;
  value: string;
  onChange: (organisationId: string) => void;
  error?: string;
}) {
  const { translate } = useMessages();
  const inputId = useId();
  const listId = useId();
  const hintId = useId();
  const errorId = useId();
  const [queryDraft, setQueryDraft] = useState("");
  const [open, setOpen] = useState(false);
  const [pickedLabel, setPickedLabel] = useState<string | null>(null);
  const query = useDebouncedValue(queryDraft.trim(), SEARCH_DEBOUNCE_MS);
  const schoolsPage = useOrganisationsPage("school", query, SCHOOL_PICKER_LIMIT, null);
  const schools = schoolsPage.data?.items ?? [];
  const waitingForQuery = queryDraft.trim() !== query;
  const describedBy = error ? errorId : hintId;
  const inputValue = open ? queryDraft : value ? (pickedLabel ?? "") : "";
  const searching = waitingForQuery || schoolsPage.isFetching;

  function pick(organisationId: string, schoolName: string) {
    setPickedLabel(schoolName);
    setQueryDraft("");
    setOpen(false);
    onChange(organisationId);
  }

  return (
    <div
      className="relative flex flex-col gap-1.5"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <label
        htmlFor={inputId}
        className="text-micro font-semibold tracking-widest text-admin-soft uppercase"
      >
        {label}
      </label>
      <div className="relative">
        <input
          id={inputId}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          autoComplete="off"
          placeholder={translate("admin.schoolChoose")}
          value={inputValue}
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            setQueryDraft(event.target.value);
            setOpen(true);
            if (value) onChange("");
          }}
          className={`min-h-12 w-full rounded-square border bg-admin-surface px-3 pr-10 text-admin-ink placeholder:text-admin-faint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary md:min-h-10 ${error ? "border-admin-danger" : "border-admin-border"}`}
        />
        {searching ? (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-admin-soft">
            <AdminIcon name="refresh" className="size-4 motion-safe:animate-spin" />
          </span>
        ) : null}
      </div>
      <p id={hintId} className="text-micro text-admin-soft">
        {translate("admin.schoolFilterHint")}
      </p>
      {error ? (
        <p id={errorId} className="text-micro text-admin-danger">
          {error}
        </p>
      ) : null}
      {open ? (
        <ul
          id={listId}
          role="listbox"
          aria-label={label}
          className="absolute top-full z-30 mt-1 max-h-72 w-full overflow-y-auto rounded-xl border border-admin-border bg-admin-surface p-1 shadow-card"
        >
          {searching && schools.length === 0 ? (
            <li className="flex justify-center px-2.5 py-3 text-admin-soft" aria-hidden="true">
              <AdminIcon name="refresh" className="size-4 motion-safe:animate-spin" />
            </li>
          ) : null}
          {schoolsPage.isError ? (
            <li role="alert" className="px-2.5 py-2 text-caption text-admin-danger">
              {translate("admin.schoolListError")}
            </li>
          ) : null}
          {!waitingForQuery && schoolsPage.isSuccess && schools.length === 0 ? (
            <li className="px-2.5 py-2 text-caption text-admin-soft">
              {translate("admin.schoolSearchEmpty")}
            </li>
          ) : null}
          {schools.map((school) => {
            const schoolName = schoolLabel(school.name, school.address?.district);
            return (
              <li key={school.id} role="presentation">
                <button
                  type="button"
                  role="option"
                  aria-selected={school.id === value}
                  className={`flex min-h-12 w-full cursor-pointer items-center rounded-lg px-2.5 text-left md:min-h-9 ${school.id === value ? "bg-primary-tint font-semibold text-admin-on-tint" : "text-admin-ink hover:bg-admin-page"}`}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => pick(school.id, schoolName)}
                >
                  {schoolName}
                </button>
              </li>
            );
          })}
          {schoolsPage.data?.nextCursor ? (
            <li className="px-2.5 py-2 text-caption text-admin-soft">
              {translate("admin.schoolSearchRefine")}
            </li>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}

function schoolLabel(name: string, district: string | null | undefined): string {
  if (!district) return name;
  return `${name} · ${district}`;
}
