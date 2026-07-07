"use client";

const THREAD_DRAFT_KEY_PREFIX = "deerflow.thread-draft.";

function getThreadDraftStorage(): Storage | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function getThreadDraftStorageKey(threadId: string): string {
  return `${THREAD_DRAFT_KEY_PREFIX}${threadId}`;
}

export function getThreadDraft(threadId: string): string | undefined {
  const storage = getThreadDraftStorage();
  if (!storage) {
    return undefined;
  }
  return storage.getItem(getThreadDraftStorageKey(threadId)) ?? undefined;
}

export function saveThreadDraft(threadId: string, draft: string) {
  const storage = getThreadDraftStorage();
  if (!storage) {
    return;
  }
  const key = getThreadDraftStorageKey(threadId);
  if (draft.length === 0) {
    storage.removeItem(key);
    return;
  }
  storage.setItem(key, draft);
}
