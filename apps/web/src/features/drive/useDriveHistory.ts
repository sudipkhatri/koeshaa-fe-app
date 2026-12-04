"use client";

import { useCallback, useState } from "react";

import type { Crumb } from "./Breadcrumbs";

export type DriveLocation = { view: "files"; path: Crumb[] } | { view: "trash" };

/** Where the drive is, with browser-style back and forward. */
export function useDriveHistory() {
  const [state, setState] = useState<{
    back: DriveLocation[];
    current: DriveLocation;
    forward: DriveLocation[];
  }>({ back: [], current: { view: "files", path: [] }, forward: [] });

  const go = useCallback(
    (next: DriveLocation) =>
      setState((s) => ({ back: [...s.back, s.current], current: next, forward: [] })),
    [],
  );
  const back = useCallback(
    () =>
      setState((s) => {
        const previous = s.back.at(-1);
        if (!previous) return s;
        return { back: s.back.slice(0, -1), current: previous, forward: [s.current, ...s.forward] };
      }),
    [],
  );
  const forward = useCallback(
    () =>
      setState((s) => {
        const [next, ...rest] = s.forward;
        if (!next) return s;
        return { back: [...s.back, s.current], current: next, forward: rest };
      }),
    [],
  );

  const lastFiles = [state.current, ...[...state.back].reverse()].find(
    (entry): entry is Extract<DriveLocation, { view: "files" }> => entry.view === "files",
  );

  return {
    location: state.current,
    /** The folder to return to when leaving deleted files. */
    lastFolder: lastFiles?.path ?? [],
    canBack: state.back.length > 0,
    canForward: state.forward.length > 0,
    go,
    back,
    forward,
  };
}
