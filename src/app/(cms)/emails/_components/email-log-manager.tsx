"use client";

import { useEffect, useState } from "react";
import { ErrorState } from "@/components/error-state";
import { ListPagination } from "@/components/list-pagination";
import { StatusBadge, type BadgeTone } from "@/components/status-badge";
import { Empty } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { XIcon } from "@/components/ui/x";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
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

const STATUS_FILTERS: Array<{ value: EmailLogStatus | "ALL"; label: string }> = [
  { value: "ALL", label: "All status" },
  { value: "SENT", label: "Sent" },
  { value: "FAILED", label: "Failed" },
  { value: "SKIPPED", label: "Skipped" },
];

export function EmailLogManager() {
  const [emails, setEmails] = useState<EmailLogRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [status, setStatus] = useState<EmailLogStatus | "ALL">("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [pagination, setPagination] = useState({ total: 0, totalPages: 0 });

  // Debounce the search box so typing doesn't fire a request per keystroke.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setCurrentPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const controller = new AbortController();
    emailLogApi
      .list(currentPage, PAGE_SIZE, {
        status: status === "ALL" ? undefined : status,
        search: search || undefined,
        signal: controller.signal,
      })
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
  }, [currentPage, status, search]);

  const totalPages = Math.max(1, pagination.totalPages);
  const safePage = Math.min(currentPage, totalPages);

  function changePage(page: number) {
    if (page === currentPage || loading) return;
    setLoading(true);
    setCurrentPage(page);
  }

  function changeStatus(next: EmailLogStatus | "ALL") {
    if (next === status) return;
    setLoading(true);
    setStatus(next);
    setCurrentPage(1);
  }

  return (
    <div className="flex flex-1 flex-col">
      <section className="w-full space-y-5 pb-6">
        <header className="space-y-4">
          <h2 className="font-heading text-lg font-semibold">
            Sent emails{" "}
            <span className="text-muted-foreground">
              {loading ? "" : `(${pagination.total})`}
            </span>
          </h2>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative sm:max-w-xs sm:flex-1">
              <Input
                type="text"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search by recipient or subject"
                className="h-10 pr-9"
                aria-label="Search emails"
              />
              {searchInput ? (
                <button
                  type="button"
                  onClick={() => setSearchInput("")}
                  aria-label="Clear search"
                  className="absolute inset-y-0 right-0 flex cursor-pointer items-center pr-3 text-muted-foreground hover:text-foreground"
                >
                  <XIcon size={16} />
                </button>
              ) : null}
            </div>
            <div className="flex gap-3 sm:ml-auto">
              <Select
                value={status}
                onValueChange={(value) =>
                  changeStatus((value as EmailLogStatus | "ALL") ?? "ALL")
                }
              >
                <SelectTrigger className="h-10 w-44">
                  <SelectValue placeholder="All status" />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_FILTERS.map((filter) => (
                    <SelectItem key={filter.value} value={filter.value}>
                      {filter.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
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
