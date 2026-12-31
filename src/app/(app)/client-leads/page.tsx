import type { Metadata } from "next";
import { ClientLeadsView } from "@/components/client-leads/client-leads-view";

export const metadata: Metadata = { title: "Client leads — Northdesk" };

export default function ClientLeadsPage() {
  return <ClientLeadsView />;
}
