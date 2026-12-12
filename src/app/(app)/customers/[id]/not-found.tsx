import Link from "next/link";
import { UserX } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";

export default function CustomerNotFound() {
  return (
    <EmptyState
      icon={UserX}
      title="Customer not found"
      description="This customer doesn't exist, or you don't have access to it."
      className="mt-12"
      action={
        <Button asChild>
          <Link href="/customers">Back to customers</Link>
        </Button>
      }
    />
  );
}
