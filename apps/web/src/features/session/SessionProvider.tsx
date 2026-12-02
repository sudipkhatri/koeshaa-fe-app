"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { refreshAccessToken, setAccessToken, type RestoreResult } from "@/lib/session";

import { signOutEverywhereRequest, signOutRequest } from "./api";

type SessionStatus = "restoring" | RestoreResult;

interface SessionValue {
  status: SessionStatus;
  markSignedIn: () => void;
  signOut: () => Promise<void>;
  /** Clears this browser either way; false when the server did not confirm other devices. */
  signOutEverywhere: () => Promise<boolean>;
  /** The server already ended every session (account closed): forget this one without a call. */
  endLocally: () => void;
  restore: () => void;
}

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<SessionStatus>("restoring");

  const restore = useCallback(() => {
    setStatus("restoring");
    void refreshAccessToken().then(setStatus);
  }, []);

  useEffect(() => {
    let active = true;
    void refreshAccessToken().then((result) => {
      if (active) setStatus(result);
    });
    return () => {
      active = false;
    };
  }, []);

  const markSignedIn = useCallback(() => setStatus("signedIn"), []);
  const signOut = useCallback(async () => {
    try {
      await signOutRequest();
    } finally {
      setStatus("signedOut");
    }
  }, []);
  const signOutEverywhere = useCallback(async () => {
    try {
      return await signOutEverywhereRequest();
    } finally {
      setStatus("signedOut");
    }
  }, []);
  const endLocally = useCallback(() => {
    setAccessToken(null);
    setStatus("signedOut");
  }, []);
  const value = useMemo(
    () => ({ status, markSignedIn, signOut, signOutEverywhere, endLocally, restore }),
    [status, markSignedIn, signOut, signOutEverywhere, endLocally, restore],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error("useSession must be used inside SessionProvider");
  return value;
}
