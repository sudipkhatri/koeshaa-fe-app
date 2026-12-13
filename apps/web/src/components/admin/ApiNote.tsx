"use client";

/** The boards' dashed panel for anything drawn without an endpoint behind it. */
/** Marked a control without an endpoint; hidden from users, kept so call sites mark the gap. */
export function ApiNote(props: { what: string }) {
  void props;
  return null;
}

/** A small inline marker for one control or figure without an endpoint. */
export function ApiTag() {
  return null;
}
