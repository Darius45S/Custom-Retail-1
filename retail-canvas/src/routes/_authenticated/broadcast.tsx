import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Megaphone, Square } from "lucide-react";

import { PageHeader } from "@/components/console/page-header";
import { EmptyState } from "@/components/console/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import {
  useActiveBroadcast,
  useBroadcasts,
  useDisplays,
  useOrganization,
  useSendBroadcast,
  useShops,
  useStopBroadcast,
  type Broadcast,
  type Publication,
} from "@/data/signage";
import { useSession } from "@/lib/use-session";

export const Route = createFileRoute("/_authenticated/broadcast")({
  head: () => ({
    meta: [
      { title: "Broadcast — SignalGrid" },
      {
        name: "description",
        content: "Push emergency or promotional messages to your fleet instantly.",
      },
    ],
  }),
  component: BroadcastPage,
});

const TYPE_TONE: Record<Broadcast["broadcast_type"], string> = {
  emergency: "border-destructive/25 bg-destructive/12 text-destructive",
  warning: "border-warning/25 bg-warning/12 text-warning",
  success: "border-success/25 bg-success/12 text-success",
  promotion: "border-info/25 bg-info/12 text-info",
  information: "text-muted-foreground",
};

function BroadcastPage() {
  const { data: active } = useActiveBroadcast();
  const { data: history } = useBroadcasts();
  const { data: shops } = useShops();
  const { data: displays } = useDisplays();
  const { data: org } = useOrganization();
  const sendBroadcast = useSendBroadcast();
  const stopBroadcast = useStopBroadcast();
  const session = useSession();
  const canEdit = session.can("manager");

  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [type, setType] = useState<Broadcast["broadcast_type"]>("information");
  const [mode, setMode] = useState<Broadcast["mode"]>("fullscreen");
  const [targetType, setTargetType] = useState<Publication["target_type"]>("organization");
  const [targetIds, setTargetIds] = useState<string[]>([]);
  const [durationMinutes, setDurationMinutes] = useState("30");

  function targetOptions() {
    if (targetType === "shop") return (shops ?? []).map((s) => ({ id: s.id, label: s.name }));
    if (targetType === "display") return (displays ?? []).map((d) => ({ id: d.id, label: d.name }));
    return [];
  }

  async function handleSend() {
    if (!org?.id) {
      toast.error("No organization found for this account.");
      return;
    }
    if (!title.trim() || !message.trim()) {
      toast.error("Title and message are required.");
      return;
    }
    const minutes = Number(durationMinutes) || 0;
    try {
      await sendBroadcast.mutateAsync({
        organization_id: org.id,
        title: title.trim(),
        message: message.trim(),
        broadcast_type: type,
        mode,
        target_type: targetType,
        target_ids: targetType === "organization" ? [] : targetIds,
        starts_at: new Date().toISOString(),
        expires_at: minutes > 0 ? new Date(Date.now() + minutes * 60_000).toISOString() : null,
        is_active: true,
      });
      toast.success("Broadcast is live.");
      setTitle("");
      setMessage("");
      setTargetIds([]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send broadcast.");
    }
  }

  async function handleStop(id: string) {
    try {
      await stopBroadcast.mutateAsync(id);
      toast.success("Broadcast stopped.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not stop broadcast.");
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Broadcast"
        description="Override every targeted screen instantly with an alert or announcement."
      />

      {active && (
        <div className="panel flex flex-wrap items-center justify-between gap-3 border-destructive/30 bg-destructive/8 p-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="size-2 rounded-full bg-destructive live-dot" />
              <p className="text-sm font-semibold text-destructive">{active.title}</p>
              <Badge variant="outline" className={TYPE_TONE[active.broadcast_type]}>
                {active.broadcast_type}
              </Badge>
            </div>
            <p className="mt-1 truncate text-sm text-muted-foreground">{active.message}</p>
          </div>
          {canEdit && (
            <Button
              variant="outline"
              onClick={() => handleStop(active.id)}
              disabled={stopBroadcast.isPending}
            >
              <Square className="size-4" /> Stop broadcast
            </Button>
          )}
        </div>
      )}

      {canEdit && (
        <div className="panel space-y-4 p-5">
          <h2 className="text-sm font-semibold">Send a broadcast</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Title</Label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Store closing early today"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Message</Label>
              <Textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={3} />
            </div>
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={type} onValueChange={(v: Broadcast["broadcast_type"]) => setType(v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="information">Information</SelectItem>
                  <SelectItem value="emergency">Emergency</SelectItem>
                  <SelectItem value="warning">Warning</SelectItem>
                  <SelectItem value="success">Success</SelectItem>
                  <SelectItem value="promotion">Promotion</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Display mode</Label>
              <Select value={mode} onValueChange={(v: Broadcast["mode"]) => setMode(v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="fullscreen">Fullscreen</SelectItem>
                  <SelectItem value="ticker">Ticker</SelectItem>
                  <SelectItem value="centered">Centered</SelectItem>
                </SelectContent>
              </Select>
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
            <div className="space-y-1.5">
              <Label>Auto-expire after (minutes, 0 = manual)</Label>
              <Input
                type="number"
                min={0}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
              />
            </div>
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
          <div className="flex justify-end">
            <Button
              onClick={handleSend}
              disabled={sendBroadcast.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              <Megaphone className="size-4" />{" "}
              {sendBroadcast.isPending ? "Sending…" : "Push broadcast live"}
            </Button>
          </div>
        </div>
      )}

      <div className="panel overflow-hidden">
        <h2 className="p-5 pb-0 text-sm font-semibold">History</h2>
        {!history || history.length === 0 ? (
          <EmptyState
            icon={Megaphone}
            title="No broadcasts sent"
            description="Emergency and promotional broadcasts appear here."
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Target</TableHead>
                <TableHead>Sent</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {history.map((b) => (
                <TableRow key={b.id}>
                  <TableCell className="max-w-[16rem] truncate font-medium">{b.title}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={TYPE_TONE[b.broadcast_type]}>
                      {b.broadcast_type}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground capitalize">
                    {b.target_type}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {formatDateTime(b.starts_at)}
                  </TableCell>
                  <TableCell>
                    {b.is_active ? (
                      <Badge
                        variant="outline"
                        className="border-success/25 bg-success/12 text-success"
                      >
                        Live
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-muted-foreground">
                        Ended
                      </Badge>
                    )}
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
