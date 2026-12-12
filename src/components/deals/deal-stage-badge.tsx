import { cn } from "@/lib/utils";
import type { DealStage } from "@/lib/types/database.types";

const STAGE_LABEL: Record<DealStage, string> = {
  lead: "Lead",
  contacted: "Contacted",
  proposal: "Proposal",
  negotiation: "Negotiation",
  won: "Won",
  lost: "Lost",
};

const STAGE_DOT: Record<DealStage, string> = {
  lead: "bg-stage-lead",
  contacted: "bg-stage-contacted",
  proposal: "bg-stage-proposal",
  negotiation: "bg-stage-negotiation",
  won: "bg-stage-won",
  lost: "bg-stage-lost",
};

export function DealStageBadge({ stage }: { stage: DealStage | string }) {
  const key = (stage in STAGE_LABEL ? stage : "lead") as DealStage;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-ink-100 px-2.5 py-0.5 text-xs font-medium text-ink-600 dark:bg-ink-800 dark:text-ink-300">
      <span className={cn("h-1.5 w-1.5 rounded-full", STAGE_DOT[key])} />
      {STAGE_LABEL[key] ?? stage}
    </span>
  );
}
