import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ScrollText, Search } from "lucide-react";

import { PageHeader } from "@/components/console/page-header";
import { EmptyState } from "@/components/console/empty-state";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDateTime } from "@/lib/format";
import { useActivity } from "@/data/signage";

export const Route = createFileRoute("/_authenticated/logs")({
  head: () => ({
    meta: [
      { title: "Activity Logs — SignalGrid" },
      { name: "description", content: "Full audit trail of actions across the console." },
    ],
  }),
  component: LogsPage,
});

function actionTone(action: string) {
  if (action.includes("broadcast"))
    return "border-destructive/25 bg-destructive/12 text-destructive";
  if (action.includes("published") || action.includes("created"))
    return "border-success/25 bg-success/12 text-success";
  if (action.includes("deleted") || action.includes("removed")) return "text-muted-foreground";
  return "border-info/25 bg-info/12 text-info";
}

function LogsPage() {
  const { data: activity, isLoading } = useActivity(200);
  const [query, setQuery] = useState("");
  const [entityFilter, setEntityFilter] = useState<string>("all");

  const entityTypes = useMemo(() => {
    const set = new Set<string>();
    (activity ?? []).forEach((a) => a.entity_type && set.add(a.entity_type));
    return Array.from(set);
  }, [activity]);

  const filtered = useMemo(() => {
    let rows = activity ?? [];
    if (entityFilter !== "all") rows = rows.filter((a) => a.entity_type === entityFilter);
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      rows = rows.filter(
        (a) =>
          a.action.toLowerCase().includes(q) ||
          (a.summary ?? "").toLowerCase().includes(q) ||
          (a.actor_label ?? "").toLowerCase().includes(q),
      );
    }
    return rows;
  }, [activity, entityFilter, query]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="Activity logs"
        description="Full audit trail of actions taken across the console."
      />

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative max-w-sm flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search activity…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={entityFilter} onValueChange={setEntityFilter}>
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All entities</SelectItem>
            {entityTypes.map((t) => (
              <SelectItem key={t} value={t} className="capitalize">
                {t}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="panel overflow-hidden">
        {isLoading ? (
          <div className="space-y-2 p-5">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={ScrollText}
            title="No activity found"
            description="Actions across the console will appear here."
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Action</TableHead>
                <TableHead>Summary</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>When</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((a) => (
                <TableRow key={a.id}>
                  <TableCell>
                    <Badge variant="outline" className={actionTone(a.action)}>
                      {a.action}
                    </Badge>
                  </TableCell>
                  <TableCell className="max-w-md truncate text-sm">{a.summary ?? "—"}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {a.actor_label ?? "system"}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {formatDateTime(a.created_at)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
