import type { Metadata } from "next";
import { ToolFrame } from "@/components/tools/tool-frame";

export const metadata: Metadata = { title: "Lead finder — Northdesk" };

export default function LeadFinderPage() {
  return <ToolFrame src="/tools/lead-finder.html" title="Lead finder" />;
}
