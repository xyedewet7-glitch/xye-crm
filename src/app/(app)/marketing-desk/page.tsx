import type { Metadata } from "next";
import { ToolFrame } from "@/components/tools/tool-frame";

export const metadata: Metadata = { title: "Marketing desk — Northdesk" };

export default function MarketingDeskPage() {
  return <ToolFrame src="/tools/marketing-desk.html" title="Marketing desk" />;
}
