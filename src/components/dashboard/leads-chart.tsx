"use client";

import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import type { WeeklyLeadsPoint } from "@/lib/data/dashboard";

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
  const n = payload[0]?.value ?? 0;
  return (
    <div className="rounded-lg border border-ink-100 bg-white px-3 py-2 text-xs shadow-popover dark:border-ink-800 dark:bg-ink-900">
      <p className="font-medium text-ink-500 dark:text-ink-400">Week of {label}</p>
      <p className="figures mt-0.5 font-semibold text-ink-900 dark:text-white">
        {n} {n === 1 ? "lead" : "leads"}
      </p>
    </div>
  );
}

export function LeadsChart({ data }: { data: WeeklyLeadsPoint[] }) {
  const total = data.reduce((sum, d) => sum + d.leads, 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>New leads</CardTitle>
        <span className="text-xs text-ink-400">
          <span className="figures font-medium text-ink-600 dark:text-ink-300">{total}</span> in
          the last 12 weeks
        </span>
      </CardHeader>
      <CardContent>
        {total === 0 ? (
          <div className="flex h-52 items-center justify-center text-sm text-ink-400">
            No leads in the last 12 weeks yet. New customers show up here by week.
          </div>
        ) : (
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                <defs>
                  <linearGradient id="leadsFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2A4FA8" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#2A4FA8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="week"
                  tickLine={false}
                  axisLine={false}
                  interval="preserveStartEnd"
                  tick={{ fontSize: 11, fill: "currentColor" }}
                  className="text-ink-400"
                />
                <YAxis
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  width={40}
                  tick={{ fontSize: 11, fill: "currentColor" }}
                  className="text-ink-400"
                />
                <Tooltip content={<ChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="leads"
                  stroke="#2A4FA8"
                  strokeWidth={2}
                  fill="url(#leadsFill)"
                  dot={false}
                  activeDot={{ r: 4 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
