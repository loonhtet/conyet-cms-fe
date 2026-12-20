"use client";

import { useEffect, useMemo, useState } from "react";
import { Label, Pie, PieChart } from "recharts";
import { ErrorState } from "@/components/error-state";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import { FALLBACK_ERROR_MESSAGE } from "@/lib/api";
import type { OrderStats } from "@/lib/order-validation";
import { orderApi } from "@/lib/orders";

const chartConfig = {
  count: { label: "Orders" },
  pending: { label: "Pending", color: "var(--warning-bright)" },
  approved: { label: "Approved", color: "var(--brand)" },
  rejected: { label: "Rejected", color: "var(--destructive)" },
} satisfies ChartConfig;

function errorMessage(error: unknown) {
  return error instanceof Error && error.message ? error.message : FALLBACK_ERROR_MESSAGE;
}

export function MonthOrders() {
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

  const data = useMemo(() => {
    if (!stats) return [];
    const { pending, approved, rejected } = stats.ordersThisMonth;
    return [
      { status: "pending", count: pending, fill: "var(--color-pending)" },
      { status: "approved", count: approved, fill: "var(--color-approved)" },
      { status: "rejected", count: rejected, fill: "var(--color-rejected)" },
    ].filter((slice) => slice.count > 0);
  }, [stats]);

  const total = useMemo(
    () => data.reduce((sum, slice) => sum + slice.count, 0),
    [data],
  );

  if (loading) return <Skeleton className="h-80 w-full rounded-xl" />;
  if (loadError) return <ErrorState message={loadError} />;
  if (!stats) return null;

  return (
    <Card className="flex h-full flex-col rounded-xl border border-border bg-card shadow-sm ring-0">
      <CardHeader className="border-b border-border">
        <h2 className="font-heading text-lg font-semibold">Orders this month</h2>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col justify-center px-6 py-6">
        {total === 0 ? (
          <p className="py-16 text-center text-sm text-muted-foreground">
            No orders this month yet.
          </p>
        ) : (
          <ChartContainer config={chartConfig} className="mx-auto h-72 w-full max-w-xs">
            <PieChart>
              <ChartTooltip content={<ChartTooltipContent hideLabel />} />
              <Pie data={data} dataKey="count" nameKey="status" innerRadius={60} strokeWidth={4}>
                <Label
                  content={({ viewBox }) => {
                    if (!viewBox || !("cx" in viewBox)) return null;
                    return (
                      <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle" dominantBaseline="middle">
                        <tspan
                          x={viewBox.cx}
                          y={(viewBox.cy ?? 0) - 8}
                          className="fill-foreground font-heading text-3xl font-bold"
                        >
                          {total.toLocaleString()}
                        </tspan>
                        <tspan
                          x={viewBox.cx}
                          y={(viewBox.cy ?? 0) + 16}
                          className="fill-muted-foreground text-sm"
                        >
                          Orders
                        </tspan>
                      </text>
                    );
                  }}
                />
              </Pie>
              <ChartLegend content={<ChartLegendContent nameKey="status" />} />
            </PieChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}
