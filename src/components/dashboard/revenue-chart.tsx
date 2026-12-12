"use client";

import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import type { MonthlyRevenuePoint } from "@/lib/data/dashboard";

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { value: number }[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-ink-100 bg-white px-3 py-2 text-xs shadow-popover dark:border-ink-800 dark:bg-ink-900">
      <p className="font-medium text-ink-500 dark:text-ink-400">{label}</p>
      <p className="figures mt-0.5 font-semibold text-ink-900 dark:text-white">
        {formatCurrency(payload[0]?.value ?? 0)}
      </p>
    </div>
  );
}

export function RevenueChart({ data }: { data: MonthlyRevenuePoint[] }) {
  const hasRevenue = data.some((d) => d.value > 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Revenue</CardTitle>
        <span className="text-xs text-ink-400">Last 6 months, won deals</span>
      </CardHeader>
      <CardContent>
        {!hasRevenue ? (
          <div className="flex h-52 items-center justify-center text-sm text-ink-400">
            No won deals in the last 6 months yet.
          </div>
        ) : (
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 4, right: 4, left: -16, bottom: 0 }}>
                <XAxis
                  dataKey="month"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: "currentColor" }}
                  className="text-ink-400"
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={56}
                  tick={{ fontSize: 11, fill: "currentColor" }}
                  className="text-ink-400"
                  tickFormatter={(v: number) =>
                    v >= 1000 ? `€${Math.round(v / 1000)}k` : `€${v}`
                  }
                />
                <Tooltip cursor={{ fill: "currentColor", opacity: 0.06 }} content={<ChartTooltip />} />
                <Bar dataKey="value" fill="#2A4FA8" radius={[6, 6, 0, 0]} maxBarSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
