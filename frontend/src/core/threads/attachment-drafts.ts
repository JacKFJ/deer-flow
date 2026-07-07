"use client";

import type { PromptInputFilePart } from "@/core/uploads";

export type ThreadDraftAttachment = PromptInputFilePart & { id: string };

const threadAttachmentDrafts = new Map<string, ThreadDraftAttachment[]>();

export function getThreadDraftAttachments(
  threadId: string,
): ThreadDraftAttachment[] {
  return (threadAttachmentDrafts.get(threadId) ?? []).map((attachment) => ({
    ...attachment,
  }));
}

export function saveThreadDraftAttachments(
  threadId: string,
  attachments: ThreadDraftAttachment[],
) {
  if (attachments.length === 0) {
    threadAttachmentDrafts.delete(threadId);
    return;
  }
  threadAttachmentDrafts.set(
    threadId,
    attachments.map((attachment) => ({ ...attachment })),
  );
}
