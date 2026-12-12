import { Badge } from "@/components/ui/badge";
import type { CustomerStatus } from "@/lib/types/database.types";

const STATUS_TONE: Record<string, "success" | "brand" | "neutral"> = {
  active: "success",
  lead: "brand",
  inactive: "neutral",
};

const STATUS_LABEL: Record<string, string> = {
  active: "Active",
  lead: "Lead",
  inactive: "Inactive",
};

export function CustomerStatusBadge({
  status,
}: {
  status: CustomerStatus | null;
}) {
  if (!status) return <Badge tone="neutral">Unknown</Badge>;
  const tone = STATUS_TONE[status] ?? "neutral";
  const label = STATUS_LABEL[status] ?? status;
  return <Badge tone={tone}>{label}</Badge>;
}
