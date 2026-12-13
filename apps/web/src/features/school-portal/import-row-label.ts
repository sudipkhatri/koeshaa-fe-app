import type { components } from "@keoshaa/api-client";
import type { MessageKey } from "@keoshaa/i18n";

type RowResult = components["schemas"]["RowResult"];

const ROW_RESULT_KEYS: Record<RowResult, MessageKey> = {
  ready: "school.importRowReady",
  duplicate: "school.importRowDuplicate",
  missing: "school.importRowMissing",
  invalid_class: "school.importRowInvalidClass",
  no_seat: "school.importRowNoSeat",
  possible_existing: "school.importRowPossibleExisting",
  created: "school.importRowCreated",
  failed: "school.importRowFailed",
};

export function importRowResultKey(result: RowResult): MessageKey {
  return ROW_RESULT_KEYS[result];
}

export function rowFieldString(data: { [key: string]: unknown }, key: string): string {
  const value = data[key];
  return typeof value === "string" ? value : value == null ? "" : String(value);
}
