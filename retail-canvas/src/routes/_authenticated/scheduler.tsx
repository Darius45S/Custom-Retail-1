import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { CalendarClock, Plus } from "lucide-react";

import { PageHeader } from "@/components/console/page-header";
import { EmptyState } from "@/components/console/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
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
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import {
  useDisplays,
  useOrganization,
  usePlaylists,
  useSaveSchedule,
  useSchedules,
  useShops,
  useToggleSchedule,
  type Publication,
} from "@/data/signage";
import { useSession } from "@/lib/use-session";

export const Route = createFileRoute("/_authenticated/scheduler")({
  head: () => ({
    meta: [
      { title: "Scheduler — SignalGrid" },
      { name: "description", content: "Time-based and recurring playlist scheduling." },
    ],
  }),
  component: SchedulerPage,
});

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function SchedulerPage() {
  const { data: schedules, isLoading } = useSchedules();
  const { data: playlists } = usePlaylists();
  const { data: shops } = useShops();
  const { data: displays } = useDisplays();
  const { data: org } = useOrganization();
  const saveSchedule = useSaveSchedule();
  const toggleSchedule = useToggleSchedule();
  const session = useSession();
  const canEdit = session.can("manager");

  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [playlistId, setPlaylistId] = useState("");
  const [targetType, setTargetType] = useState<Publication["target_type"]>("organization");
  const [targetIds, setTargetIds] = useState<string[]>([]);
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("21:00");
  const [weekdays, setWeekdays] = useState<number[]>([1, 2, 3, 4, 5]);

  function toggleWeekday(i: number) {
    setWeekdays((prev) => (prev.includes(i) ? prev.filter((d) => d !== i) : [...prev, i].sort()));
  }

  function targetOptions() {
    if (targetType === "shop") return (shops ?? []).map((s) => ({ id: s.id, label: s.name }));
    if (targetType === "display") return (displays ?? []).map((d) => ({ id: d.id, label: d.name }));
    return [];
  }

  async function handleCreate() {
    if (!org?.id) {
      toast.error("No organization found for this account.");
      return;
    }
    if (!name.trim() || !playlistId) {
      toast.error("Name and playlist are required.");
      return;
    }
    try {
      await saveSchedule.mutateAsync({
        organization_id: org.id,
        name: name.trim(),
        playlist_id: playlistId,
        target_type: targetType,
        target_ids: targetType === "organization" ? [] : targetIds,
        start_date: startDate,
        end_date: endDate || null,
        start_time: startTime,
        end_time: endTime,
        weekdays,
        is_active: true,
      });
      toast.success("Schedule created.");
      setOpen(false);
      setName("");
      setPlaylistId("");
      setTargetIds([]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create schedule.");
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        title="Scheduler"
        description="Automate playlist changes by date, time and day of week."
        actions={
          canEdit ? (
            <Button onClick={() => setOpen(true)}>
              <Plus className="size-4" /> New schedule
            </Button>
          ) : undefined
        }
      />

      <div className="panel overflow-hidden">
        {isLoading ? (
          <div className="space-y-2 p-5">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : !schedules || schedules.length === 0 ? (
          <EmptyState
            icon={CalendarClock}
            title="No schedules yet"
            description="Create a schedule to automatically switch playlists by time and day."
            action={
              canEdit ? (
                <Button size="sm" onClick={() => setOpen(true)}>
                  <Plus className="size-4" /> New schedule
                </Button>
              ) : undefined
            }
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Schedule</TableHead>
                <TableHead>Playlist</TableHead>
                <TableHead>Window</TableHead>
                <TableHead>Days</TableHead>
                <TableHead>Active</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {schedules.map((s) => (
                <TableRow key={s.id}>
                  <TableCell>
                    <div className="font-medium">{s.name}</div>
                    <div className="text-xs text-muted-foreground capitalize">{s.target_type}</div>
                  </TableCell>
                  <TableCell className="text-sm">{s.playlists?.name ?? "—"}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {s.start_time}–{s.end_time}
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      {WEEKDAYS.map((d, i) => (
                        <span
                          key={d}
                          className={cn(
                            "flex size-5 items-center justify-center rounded text-[10px]",
                            s.weekdays.includes(i)
                              ? "bg-primary/15 text-primary"
                              : "text-muted-foreground/40",
                          )}
                        >
                          {d[0]}
                        </span>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>
                    {canEdit ? (
                      <Switch
                        checked={s.is_active}
                        onCheckedChange={(v) => toggleSchedule.mutate({ id: s.id, isActive: v })}
                      />
                    ) : (
                      <Badge
                        variant="outline"
                        className={
                          s.is_active
                            ? "border-success/25 bg-success/12 text-success"
                            : "text-muted-foreground"
                        }
                      >
                        {s.is_active ? "Active" : "Paused"}
                      </Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>New schedule</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="space-y-1.5">
              <Label>Name</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Weekday store hours"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Playlist</Label>
              <Select value={playlistId} onValueChange={setPlaylistId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a playlist" />
                </SelectTrigger>
                <SelectContent>
                  {(playlists ?? []).map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Start date</Label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>End date (optional)</Label>
                <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Start time</Label>
                <Input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>End time</Label>
                <Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Days of week</Label>
              <div className="flex gap-1.5">
                {WEEKDAYS.map((d, i) => (
                  <button
                    type="button"
                    key={d}
                    onClick={() => toggleWeekday(i)}
                    className={cn(
                      "flex size-9 items-center justify-center rounded-md border text-xs font-medium transition-colors",
                      weekdays.includes(i)
                        ? "border-primary bg-primary/15 text-primary"
                        : "border-border text-muted-foreground",
                    )}
                  >
                    {d[0]}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Target</Label>
              <Select
                value={targetType}
                onValueChange={(v: Publication["target_type"]) => {
                  setTargetType(v);
                  setTargetIds([]);
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="organization">Entire organization</SelectItem>
                  <SelectItem value="shop">Specific shops</SelectItem>
                  <SelectItem value="display">Specific displays</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {targetType !== "organization" && (
              <div className="max-h-40 space-y-1 overflow-y-auto rounded-md border border-border p-2">
                {targetOptions().map((opt) => (
                  <label
                    key={opt.id}
                    className="flex items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-muted"
                  >
                    <input
                      type="checkbox"
                      checked={targetIds.includes(opt.id)}
                      onChange={(e) =>
                        setTargetIds((prev) =>
                          e.target.checked ? [...prev, opt.id] : prev.filter((id) => id !== opt.id),
                        )
                      }
                    />
                    {opt.label}
                  </label>
                ))}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreate} disabled={saveSchedule.isPending}>
              {saveSchedule.isPending ? "Creating…" : "Create schedule"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
