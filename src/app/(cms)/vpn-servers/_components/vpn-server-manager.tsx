"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ErrorState } from "@/components/error-state";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { PlusIcon } from "@/components/ui/plus";
import { RefreshCWIcon } from "@/components/ui/refresh-cw";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge, type BadgeTone } from "@/components/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { errorMessage, formatBytes } from "@/lib/format";
import {
  vpnServerApi,
  type VpnServerRecord,
  type VpnServerStat,
  type VpnServerStatus,
} from "@/lib/vpn-servers";
import { VPN_STATUS_LABELS } from "@/lib/vpn-server-validation";

const STATUS_TONES: Record<VpnServerStatus, BadgeTone> = {
  ACTIVE: "success",
  FULL: "warning",
  MAINTENANCE: "warning",
  DISABLED: "neutral",
};

export function VpnServerManager() {
  const router = useRouter();
  const [servers, setServers] = useState<VpnServerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [stats, setStats] = useState<Record<string, VpnServerStat> | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);

  const loadStats = useCallback(async (signal?: AbortSignal) => {
    setStatsLoading(true);
    try {
      const list = await vpnServerApi.stats(signal);
      if (signal?.aborted) return;
      setStats(Object.fromEntries(list.map((stat) => [stat.id, stat])));
    } catch {
      // The failure surfaces via the global error toast.
    } finally {
      if (!signal?.aborted) setStatsLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    vpnServerApi
      .list(controller.signal)
      .then((list) => {
        setServers(list);
        setLoadError(null);
        // Load live health on first render, alongside the list.
        if (list.length > 0) void loadStats(controller.signal);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setLoadError(errorMessage(error));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [loadStats]);

  return (
    <div className="flex flex-1 flex-col">
      <section className="w-full space-y-5 pb-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-lg font-semibold">
            Servers{" "}
            <span className="text-muted-foreground">
              {loading ? "" : `(${servers.length})`}
            </span>
          </h2>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="h-10 gap-2 px-4"
              onClick={() => loadStats()}
              loading={statsLoading}
              disabled={loading || Boolean(loadError) || servers.length === 0}
            >
              <RefreshCWIcon size={16} />
              Refresh health
            </Button>
            <Button
              type="button"
              size="lg"
              className="h-10 gap-2 px-4"
              onClick={() => router.push("/vpn-servers/new")}
              disabled={loading || Boolean(loadError)}
            >
              <PlusIcon size={16} />
              Add
            </Button>
          </div>
        </header>

        {loading ? (
          <div className="flex flex-col gap-3">
            {[0, 1, 2].map((placeholder) => (
              <Skeleton key={placeholder} className="h-16 rounded-xl" />
            ))}
          </div>
        ) : loadError ? (
          <ErrorState message={loadError} />
        ) : servers.length === 0 ? (
          <Empty />
        ) : (
          <ScrollArea className="rounded-xl border border-border bg-card shadow-sm [&_[data-slot=table-container]]:overflow-visible">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="px-6 py-3.5">Name</TableHead>
                  <TableHead className="px-6 py-3.5">Host</TableHead>
                  <TableHead className="px-6 py-3.5">Status</TableHead>
                  <TableHead className="px-6 py-3.5">Health</TableHead>
                  <TableHead className="px-6 py-3.5 text-right">Keys</TableHead>
                  <TableHead className="px-6 py-3.5 text-right">Bandwidth</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {servers.map((server) => {
                  const stat = stats?.[server.id];
                  const openDetail = () =>
                    router.push(`/vpn-servers/${encodeURIComponent(server.id)}`);
                  return (
                    <TableRow
                      key={server.id}
                      tabIndex={0}
                      className="cursor-pointer"
                      onClick={openDetail}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          openDetail();
                        }
                      }}
                    >
                      <TableCell className="px-6 py-4 font-medium">
                        {server.name}
                      </TableCell>
                      <TableCell className="px-6 py-4 font-mono text-xs text-muted-foreground">
                        {server.host}
                      </TableCell>
                      <TableCell className="px-6 py-4">
                        <StatusBadge tone={STATUS_TONES[server.status]}>
                          {VPN_STATUS_LABELS[server.status]}
                        </StatusBadge>
                      </TableCell>
                      <TableCell className="px-6 py-4">
                        {stat ? (
                          <span className="inline-flex items-center gap-2 text-sm">
                            <span
                              aria-hidden
                              className={`size-2 rounded-full ${stat.online ? "bg-brand" : "bg-destructive"}`}
                            />
                            {stat.online ? "Online" : "Offline"}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="px-6 py-4 text-right tabular-nums">
                        {stat?.keyCount ?? (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="px-6 py-4 text-right tabular-nums">
                        {stat?.bytesTransferred != null ? (
                          formatBytes(stat.bytesTransferred)
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </ScrollArea>
        )}
      </section>
    </div>
  );
}
