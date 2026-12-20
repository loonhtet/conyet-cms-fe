"use client";

import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ErrorState } from "@/components/error-state";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import { FALLBACK_ERROR_MESSAGE } from "@/lib/api";
import { formatKyat } from "@/lib/money";
import type { OrderStats } from "@/lib/order-validation";
import { orderApi } from "@/lib/orders";

const chartConfig = {
  revenue: { label: "Revenue", color: "var(--brand)" },
} satisfies ChartConfig;

function errorMessage(error: unknown) {
  return error instanceof Error && error.message ? error.message : FALLBACK_ERROR_MESSAGE;
}

/** "2026-12" -> "Dec" (short month label for the X axis). */
function monthLabel(month: string) {
  const [year, m] = month.split("-").map(Number);
  return new Date(year, m - 1, 1).toLocaleDateString(undefined, { month: "short" });
}

/** Compact kyat for the Y axis, e.g. 70000 -> "70K Ks". */
function compactKyat(value: number) {
  const compact = new Intl.NumberFormat(undefined, { notation: "compact" }).format(value);
  return `${compact} Ks`;
}

export function RevenueStats() {
  const [stats, setStats] = useState<OrderStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    orderApi
      .stats(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setStats(data);
        setLoadError(null);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setLoadError(errorMessage(error));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const chartData = useMemo(
    () => stats?.series.map((point) => ({ ...point, label: monthLabel(point.month) })) ?? [],
    [stats],
  );

  if (loading) return <Skeleton className="h-80 w-full rounded-xl" />;
  if (loadError) return <ErrorState message={loadError} />;
  if (!stats) return null;

  return (
    <Card className="rounded-xl border border-border bg-card shadow-sm ring-0">
      <CardHeader className="gap-4 border-b border-border sm:flex-row sm:items-center sm:justify-between">
        <h2 className="font-heading text-lg font-semibold">Revenue</h2>
        <div className="flex gap-8">
          <div>
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              This month
            </p>
            <p className="font-heading text-xl font-bold">{formatKyat(stats.monthRevenue)}</p>
          </div>
          <div>
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Total
            </p>
            <p className="font-heading text-xl font-bold">{formatKyat(stats.totalRevenue)}</p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="px-6 py-6">
        <ChartContainer config={chartConfig} className="h-64 w-full">
          <BarChart accessibilityLayer data={chartData} margin={{ left: 8, right: 8 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={64}
              tickFormatter={(value) => compactKyat(Number(value))}
            />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  formatter={(value) => formatKyat(Number(value))}
                />
              }
            />
            <Bar dataKey="revenue" fill="var(--color-revenue)" radius={6} />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
