"use client";

import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { getAPIClient } from "@/core/api";
import { useI18n } from "@/core/i18n/hooks";
import { cn } from "@/lib/utils";

import { Tooltip } from "./tooltip";

type ThreadStateSnapshot = {
  values?: Record<string, unknown>;
};

type ContextUsage = {
  summaryBytes: number;
  delegationsBytes: number;
  skillContextBytes: number;
  totalBytes: number;
};

const CONTEXT_WARNING_THRESHOLD_BYTES = 8 * 1024;
const CONTEXT_CAUTION_THRESHOLD_BYTES = 2 * 1024;

function safeJsonSize(value: unknown): number {
  if (value == null) {
    return 0;
  }
  try {
    return new TextEncoder().encode(JSON.stringify(value)).length;
  } catch {
    return new TextEncoder().encode(String(value)).length;
  }
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function computeContextUsage(values?: Record<string, unknown>): ContextUsage {
  const summaryBytes = safeJsonSize(values?.summary_text);
  const delegationsBytes = safeJsonSize(values?.delegations);
  const skillContextBytes = safeJsonSize(values?.skill_context);
  return {
    summaryBytes,
    delegationsBytes,
    skillContextBytes,
    totalBytes: summaryBytes + delegationsBytes + skillContextBytes,
  };
}

export function ResetSummaryContextTrigger({
  threadId,
}: {
  threadId?: string;
}) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const apiClient = getAPIClient();

  const stateQuery = useQuery<ThreadStateSnapshot | null>({
    queryKey: ["thread", threadId, "reset-summary-context", "state"],
    queryFn: async () => {
      if (!threadId) {
        return null;
      }
      return (await apiClient.threads.getState(
        threadId,
      )) as ThreadStateSnapshot;
    },
    enabled: Boolean(threadId),
    retry: false,
    refetchOnWindowFocus: false,
  });

  const usage = useMemo(
    () => computeContextUsage(stateQuery.data?.values),
    [stateQuery.data?.values],
  );
  const usageLevel =
    usage.totalBytes >= CONTEXT_WARNING_THRESHOLD_BYTES
      ? "high"
      : usage.totalBytes >= CONTEXT_CAUTION_THRESHOLD_BYTES
        ? "medium"
        : "low";

  const resetMutation = useMutation({
    mutationFn: async () => {
      if (!threadId) {
        return;
      }
      await apiClient.threads.updateState(threadId, {
        values: {
          summary_text: null,
          delegations: [],
          skill_context: [],
        },
      });
    },
    onSuccess: async () => {
      toast.success(t.common.resetSummaryContextSuccess);
      await queryClient.invalidateQueries({
        queryKey: ["thread", threadId, "reset-summary-context", "state"],
      });
    },
    onError: (error) => {
      toast.error(
        error instanceof Error
          ? error.message
          : t.common.resetSummaryContextError,
      );
    },
  });

  if (!threadId) {
    return null;
  }

  const tooltipContent = (
    <div className="max-w-72 space-y-1 text-xs">
      <div>
        {t.common.contextUsageTooltip.replace(
          "{total}",
          formatBytes(usage.totalBytes),
        )}
      </div>
      <div>
        {t.common.contextUsageSummary.replace(
          "{summary}",
          formatBytes(usage.summaryBytes),
        )}
      </div>
      <div>
        {t.common.contextUsageDelegations.replace(
          "{delegations}",
          formatBytes(usage.delegationsBytes),
        )}
      </div>
      <div>
        {t.common.contextUsageSkill.replace(
          "{skill}",
          formatBytes(usage.skillContextBytes),
        )}
      </div>
    </div>
  );

  return (
    <Tooltip content={tooltipContent}>
      <Button
        variant="ghost"
        size="sm"
        type="button"
        disabled={resetMutation.isPending || stateQuery.isLoading}
        onClick={() => resetMutation.mutate()}
        className={cn(
          "hover:bg-accent/70",
          usageLevel === "high"
            ? "text-destructive hover:text-destructive hover:bg-destructive/10"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        <span
          className={cn(
            "inline-block size-2.5 rounded-full",
            usageLevel === "high" && "bg-red-500",
            usageLevel === "medium" && "bg-yellow-400",
            usageLevel === "low" && "bg-green-500",
            resetMutation.isPending && "animate-pulse",
          )}
        />
        <span>ResetSummary/Context</span>
      </Button>
    </Tooltip>
  );
}
