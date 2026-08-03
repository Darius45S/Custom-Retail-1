import { cn } from "@/lib/utils";
import type { DisplayStatus } from "@/data/signage";

const STATUS_META: Record<string, { label: string; className: string; dot: string }> = {
  online: { label: "Online", className: "bg-success/12 text-success border-success/25", dot: "bg-success" },
  playing: { label: "Playing", className: "bg-success/12 text-success border-success/25", dot: "bg-success" },
  idle: { label: "Idle", className: "bg-muted text-muted-foreground border-border", dot: "bg-muted-foreground" },
  downloading: { label: "Downloading", className: "bg-info/12 text-info border-info/25", dot: "bg-info" },
  updating: { label: "Updating", className: "bg-info/12 text-info border-info/25", dot: "bg-info" },
  offline: { label: "Offline", className: "bg-muted text-muted-foreground border-border", dot: "bg-border-strong" },
  error: { label: "Error", className: "bg-destructive/12 text-destructive border-destructive/25", dot: "bg-destructive" },
  needs_attention: {
    label: "Needs attention",
    className: "bg-warning/12 text-warning border-warning/25",
    dot: "bg-warning",
  },
  active: { label: "Active", className: "bg-success/12 text-success border-success/25", dot: "bg-success" },
  inactive: { label: "Inactive", className: "bg-muted text-muted-foreground border-border", dot: "bg-border-strong" },
  maintenance: { label: "Maintenance", className: "bg-warning/12 text-warning border-warning/25", dot: "bg-warning" },
};

export function StatusBadge({
  status,
  live = false,
  className,
}: {
  status: DisplayStatus | string;
  live?: boolean;
  className?: string;
}) {
  const meta = STATUS_META[status] ?? {
    label: status,
    className: "bg-muted text-muted-foreground border-border",
    dot: "bg-muted-foreground",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        meta.className,
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", meta.dot, live && "live-dot")} />
      {meta.label}
    </span>
  );
}
