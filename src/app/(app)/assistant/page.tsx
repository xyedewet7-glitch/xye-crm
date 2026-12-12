import type { Metadata } from "next";
import { AssistantView } from "@/components/ai/assistant-view";

export const metadata: Metadata = { title: "AI Assistant — Northdesk" };

export default function AssistantPage() {
  return <AssistantView />;
}
