/**
 * The fields of a PATCH body that differ from what the server already has. Sending unchanged
 * fields can trip server checks (uniqueness, assignee rules) or overwrite a concurrent edit.
 */
export function changedFields<T extends Record<string, unknown>>(next: T, previous: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(next).filter(([key, value]) => !sameValue(value, previous[key])),
  ) as Partial<T>;
}

function sameValue(left: unknown, right: unknown): boolean {
  return JSON.stringify(left ?? null) === JSON.stringify(right ?? null);
}
