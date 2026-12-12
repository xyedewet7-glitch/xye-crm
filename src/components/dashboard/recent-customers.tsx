import Link from "next/link";
import { Users, ArrowUpRight } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { CustomerStatusBadge } from "@/components/customers/customer-status-badge";
import { formatDate, getInitials } from "@/lib/utils";
import type { Customer } from "@/lib/types/database.types";

export function RecentCustomers({ customers }: { customers: Customer[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent customers</CardTitle>
        <Link
          href="/customers"
          className="flex items-center gap-1 text-xs font-medium text-brand-500 hover:text-brand-600"
        >
          View all <ArrowUpRight className="h-3 w-3" />
        </Link>
      </CardHeader>
      <CardContent>
        {customers.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No customers yet"
            description="New customers you add will show up here."
          />
        ) : (
          <ul className="space-y-3.5">
            {customers.map((customer) => (
              <li key={customer.id}>
                <Link
                  href={`/customers/${customer.id}`}
                  className="-m-1.5 flex items-center gap-3 rounded-lg p-1.5 transition-colors hover:bg-ink-50 dark:hover:bg-ink-800/50"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700 dark:bg-brand-900/40 dark:text-brand-200">
                    {getInitials(customer.name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink-800 dark:text-ink-100">
                      {customer.name}
                    </p>
                    <p className="truncate text-xs text-ink-400">
                      {customer.company || formatDate(customer.created_at)}
                    </p>
                  </div>
                  <CustomerStatusBadge status={customer.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
