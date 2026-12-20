"use client";

import { useEffect, useMemo, useState } from "react";
import { ErrorState } from "@/components/error-state";
import { StatusBadge, type BadgeTone } from "@/components/status-badge";
import { Empty } from "@/components/ui/empty";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { FALLBACK_ERROR_MESSAGE } from "@/lib/api";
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

function errorMessage(error: unknown) {
  return error instanceof Error && error.message ? error.message : FALLBACK_ERROR_MESSAGE;
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getPageNumbers(current: number, total: number): Array<number | "ellipsis"> {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
  const pages: Array<number | "ellipsis"> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push("ellipsis");
  for (let page = start; page <= end; page += 1) pages.push(page);
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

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

  const pageNumbers = useMemo(
    () => getPageNumbers(safePage, totalPages),
    [safePage, totalPages],
  );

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
          <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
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
          </div>
        )}
      </section>

      {!loading && !loadError && pagination.totalPages > 1 ? (
        <div className="sticky bottom-0 z-20 mt-auto -mx-5 -mb-8 border-t border-border bg-background/95 px-5 py-3 backdrop-blur-sm md:-mx-10 md:-mb-10 md:px-10">
          <div className="flex w-full items-center justify-end">
            <Pagination className="mx-0 w-auto justify-end">
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href="#prev"
                    aria-disabled={safePage <= 1}
                    className={safePage <= 1 ? "pointer-events-none opacity-50" : undefined}
                    onClick={(event) => {
                      event.preventDefault();
                      if (safePage > 1) changePage(safePage - 1);
                    }}
                  />
                </PaginationItem>

                {pageNumbers.map((item, index) =>
                  item === "ellipsis" ? (
                    <PaginationItem key={`ellipsis-${index}`}>
                      <PaginationEllipsis />
                    </PaginationItem>
                  ) : (
                    <PaginationItem key={item}>
                      <PaginationLink
                        href={`#page-${item}`}
                        isActive={item === safePage}
                        onClick={(event) => {
                          event.preventDefault();
                          changePage(item);
                        }}
                      >
                        {item}
                      </PaginationLink>
                    </PaginationItem>
                  ),
                )}

                <PaginationItem>
                  <PaginationNext
                    href="#next"
                    aria-disabled={safePage >= totalPages}
                    className={
                      safePage >= totalPages ? "pointer-events-none opacity-50" : undefined
                    }
                    onClick={(event) => {
                      event.preventDefault();
                      if (safePage < totalPages) changePage(safePage + 1);
                    }}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        </div>
      ) : null}
    </div>
  );
}
