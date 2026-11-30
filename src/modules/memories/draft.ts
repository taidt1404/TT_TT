import type { MemoryDraft } from "./types";

const DRAFT_KEY = "draft_memory";

export function saveMemoryDraft(draft: MemoryDraft): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
}

export function loadMemoryDraft(expectedUserId?: string): MemoryDraft | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(DRAFT_KEY);
  if (!raw) return null;
  try {
    const draft = JSON.parse(raw) as Partial<MemoryDraft>;
    if (expectedUserId && (!draft.userId || draft.userId !== expectedUserId)) {
      clearMemoryDraft();
      return null;
    }
    return draft as MemoryDraft;
  } catch {
    return null;
  }
}

export function clearMemoryDraft(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(DRAFT_KEY);
}
