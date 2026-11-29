"use client";

import { createContext, useContext, useSyncExternalStore } from "react";
import type { CoupleMember } from "./types";

interface AuthContextValue {
  member: CoupleMember;
  curtainEnabled: boolean;
  toggleCurtain: () => void;
}

const PrivacyCurtainContext = createContext<AuthContextValue | null>(null);

const STORAGE_KEY = "couple_privacy_curtain";
const CURTAIN_EVENT = "couple_privacy_curtain_change";

function subscribeToCurtain(onStoreChange: () => void) {
  window.addEventListener(CURTAIN_EVENT, onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener(CURTAIN_EVENT, onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

function getCurtainSnapshot() {
  return window.sessionStorage.getItem(STORAGE_KEY) === "1";
}

function getCurtainServerSnapshot() {
  return false;
}

export function PrivacyCurtainProvider({
  member,
  children,
}: {
  member: CoupleMember;
  children: React.ReactNode;
}) {
  const storedCurtain = useSyncExternalStore(
    subscribeToCurtain,
    getCurtainSnapshot,
    getCurtainServerSnapshot
  );

  const curtainEnabled = member.role === "owner" && storedCurtain;

  const toggleCurtain = () => {
    if (member.role !== "owner") return;
    const next = !getCurtainSnapshot();
    window.sessionStorage.setItem(STORAGE_KEY, next ? "1" : "0");
    window.dispatchEvent(new Event(CURTAIN_EVENT));
  };

  return (
    <PrivacyCurtainContext.Provider
      value={{ member, curtainEnabled, toggleCurtain }}
    >
      {children}
    </PrivacyCurtainContext.Provider>
  );
}

export function usePrivacyCurtain() {
  const ctx = useContext(PrivacyCurtainContext);
  if (!ctx) {
    throw new Error("usePrivacyCurtain must be used inside PrivacyCurtainProvider");
  }
  return ctx;
}
