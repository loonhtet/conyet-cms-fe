"use client";

import { useEffect, useState } from "react";
import { ErrorState } from "@/components/error-state";
import { ListPagination } from "@/components/list-pagination";
import { StatusBadge, type BadgeTone } from "@/components/status-badge";
import { Empty } from "@/components/ui/empty";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { errorMessage, formatDateTime } from "@/lib/format";
import {
  EMAIL_TYPE_LABELS,
  emailLogApi,
  type EmailLogRecord,
} from "@/lib/email-logs";
import type { EmailLogStatus } from "@/lib/email-log-validation";

const PAGE_SIZE = 10;

const STATUS_TONES: Record<EmailLogStatus, BadgeTone> = {
  SENT: "success",
  FAILED: "danger",
  SKIPPED: "neutral",
};

const STATUS_LABELS: Record<EmailLogStatus, string> = {
  SENT: "Sent",
  FAILED: "Failed",
  SKIPPED: "Skipped",
};

export function EmailLogManager() {
  const [emails, setEmails] = useState<EmailLogRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 0 });

  useEffect(() => {
    const controller = new AbortController();
    emailLogApi
      .list(currentPage, PAGE_SIZE, controller.signal)
      .then((list) => {
        if (controller.signal.aborted) return;
        if (list.pagination.total > 0 && currentPage > list.pagination.totalPages) {
          controller.abort();
          setCurrentPage(list.pagination.totalPages);
          return;
        }
        setEmails(list.items);
        setPagination(list.pagination);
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
  }, [currentPage]);

  const totalPages = Math.max(1, pagination.totalPages);
  const safePage = Math.min(currentPage, totalPages);

  function changePage(page: number) {
    if (page === currentPage || loading) return;
    setLoading(true);
    setCurrentPage(page);
  }

  return (
    <div className="flex flex-1 flex-col">
      <section className="w-full space-y-5 pb-6">
        <header className="flex items-center justify-between gap-3">
          <h2 className="font-heading text-lg font-semibold">
            Sent emails{" "}
            <span className="text-muted-foreground">
              {loading ? "" : `(${pagination.total})`}
            </span>
          </h2>
        </header>

        {loading ? (
          <div className="flex flex-col gap-3">
            {[0, 1, 2].map((placeholder) => (
              <Skeleton key={placeholder} className="h-14 rounded-xl" />
            ))}
          </div>
        ) : loadError ? (
          <ErrorState message={loadError} />
        ) : emails.length === 0 ? (
          <Empty />
        ) : (
          <ScrollArea className="rounded-xl border border-border bg-card shadow-sm [&_[data-slot=table-container]]:overflow-visible">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="px-6 py-3.5">Recipient</TableHead>
                  <TableHead className="px-6 py-3.5">Type</TableHead>
                  <TableHead className="px-6 py-3.5">Subject</TableHead>
                  <TableHead className="px-6 py-3.5">Status</TableHead>
                  <TableHead className="px-6 py-3.5 text-right">Sent at</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {emails.map((email) => (
                  <TableRow key={email.id} className="hover:bg-transparent">
                    <TableCell className="px-6 py-4 font-medium">
                      {email.recipient}
                    </TableCell>
                    <TableCell className="px-6 py-4 text-muted-foreground">
                      {EMAIL_TYPE_LABELS[email.type]}
                    </TableCell>
                    <TableCell className="px-6 py-4 text-muted-foreground">
                      {email.subject}
                    </TableCell>
                    <TableCell className="px-6 py-4">
                      <StatusBadge tone={STATUS_TONES[email.status]}>
                        {STATUS_LABELS[email.status]}
                      </StatusBadge>
                    </TableCell>
                    <TableCell className="px-6 py-4 text-right text-muted-foreground">
                      {formatDateTime(email.createdAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ScrollArea>
        )}
      </section>

      {!loading && !loadError ? (
        <ListPagination page={safePage} totalPages={totalPages} onPageChange={changePage} />
      ) : null}
    </div>
  );
}
