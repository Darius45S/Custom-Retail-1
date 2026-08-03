import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { ArrowLeft, Copy, HardDrive, Thermometer, Trash2, Wifi } from "lucide-react";

import { PageHeader } from "@/components/console/page-header";
import { StatusBadge } from "@/components/console/status-badge";
import { EmptyState } from "@/components/console/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { formatDateTime, formatMb, formatRelative, formatUptime, percent } from "@/lib/format";
import {
  useDeleteDisplay,
  useDisplay,
  useHeartbeats,
  useSaveDisplay,
  useShops,
} from "@/data/signage";
import { useSession } from "@/lib/use-session";
import { Activity } from "lucide-react";

export const Route = createFileRoute("/_authenticated/displays/$id")({
  head: () => ({
    meta: [{ title: "Display — SignalGrid" }],
  }),
  component: DisplayDetail,
});

function DisplayDetail() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const { data: display, isLoading } = useDisplay(id);
  const { data: heartbeats } = useHeartbeats(id);
  const { data: shops } = useShops();
  const saveDisplay = useSaveDisplay();
  const deleteDisplay = useDeleteDisplay();
  const session = useSession();
  const canEdit = session.can("manager");

  const [confirmDelete, setConfirmDelete] = useState(false);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (!display) {
    return (
      <div className="mx-auto max-w-5xl">
        <EmptyState
          icon={Activity}
          title="Display not found"
          description="It may have been removed."
        />
      </div>
    );
  }

  async function handleField(
    field: "name" | "shop_id" | "orientation" | "location_note",
    value: string,
  ) {
    try {
      await saveDisplay.mutateAsync({
        id: display!.id,
        organization_id: display!.organization_id,
        name: field === "name" ? value : display!.name,
        device_code: display!.device_code,
        shop_id: field === "shop_id" ? value || null : display!.shop_id,
        orientation: field === "orientation" ? value : display!.orientation,
        location_note: field === "location_note" ? value || null : display!.location_note,
      });
      toast.success("Updated.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update display.");
    }
  }

  async function handleDelete() {
    try {
      await deleteDisplay.mutateAsync(id);
      toast.success("Display removed.");
      navigate({ to: "/displays" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not remove display.");
    }
  }

  async function handleActivateManually() {
    try {
      await saveDisplay.mutateAsync({
        id: display!.id,
        organization_id: display!.organization_id,
        name: display!.name,
        device_code: display!.device_code,
        activated_at: new Date().toISOString(),
        status: "online",
        last_online_at: new Date().toISOString(),
        last_heartbeat_at: new Date().toISOString(),
      });
      toast.success("Display activated.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not activate display.");
    }
  }

  async function handleRegenerateCode() {
    const code = Math.random().toString(36).slice(2, 8).toUpperCase();
    try {
      await saveDisplay.mutateAsync({
        id: display!.id,
        organization_id: display!.organization_id,
        name: display!.name,
        device_code: display!.device_code,
        activation_code: code,
        activated_at: null,
        status: "offline",
      });
      toast.success("New activation code generated.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not regenerate code.");
    }
  }

  function copyCode() {
    if (display?.activation_code) {
      navigator.clipboard.writeText(display.activation_code);
      toast.success("Activation code copied.");
    }
  }

  const storagePct = percent(display.storage_used_mb, display.storage_total_mb);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="mb-2 -ml-2 text-muted-foreground">
          <Link to="/displays">
            <ArrowLeft className="size-4" /> All displays
          </Link>
        </Button>
        <PageHeader
          title={display.name}
          description={`${display.device_code} · ${display.shops?.name ?? "Unassigned"}`}
          actions={
            <>
              <StatusBadge status={display.status} live={display.status === "playing"} />
              {canEdit && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-destructive hover:text-destructive"
                  onClick={() => setConfirmDelete(true)}
                >
                  <Trash2 className="size-4" />
                </Button>
              )}
            </>
          }
        />
      </div>

      {!display.activated_at && display.activation_code && (
        <div className="panel flex flex-wrap items-center justify-between gap-3 border-info/25 bg-info/8 p-4">
          <div>
            <p className="text-sm font-semibold text-info">Awaiting activation</p>
            <p className="text-xs text-muted-foreground">
              Enter this code on the TV player (<span className="font-mono">/player</span>) to pair
              the device, or activate it directly from here for testing.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border border-info/30 bg-background px-3 py-1.5 font-mono text-lg tracking-widest text-info">
              {display.activation_code}
            </span>
            <Button size="icon" variant="outline" onClick={copyCode}>
              <Copy className="size-4" />
            </Button>
            {canEdit && (
              <Button size="sm" onClick={handleActivateManually} disabled={saveDisplay.isPending}>
                Activate now
              </Button>
            )}
          </div>
        </div>
      )}

      {display.activated_at && canEdit && (
        <div className="panel flex flex-wrap items-center justify-between gap-3 p-4">
          <div>
            <p className="text-sm font-semibold text-success">Paired</p>
            <p className="text-xs text-muted-foreground">
              Activated {formatDateTime(display.activated_at)}.
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={handleRegenerateCode}
            disabled={saveDisplay.isPending}
          >
            Unpair &amp; generate new code
          </Button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="panel p-5">
          <div className="mb-1.5 flex items-center gap-2 text-xs font-medium text-muted-foreground uppercase">
            <Wifi className="size-3.5" /> Network
          </div>
          <p className="text-sm">{display.ip_address ?? "—"}</p>
          <p className="text-xs text-muted-foreground">
            {display.network_type ?? "unknown"} · seen {formatRelative(display.last_heartbeat_at)}
          </p>
        </div>
        <div className="panel p-5">
          <div className="mb-1.5 flex items-center gap-2 text-xs font-medium text-muted-foreground uppercase">
            <HardDrive className="size-3.5" /> Storage
          </div>
          <p className="text-sm">
            {formatMb(display.storage_used_mb)} / {formatMb(display.storage_total_mb)}
          </p>
          <p className="text-xs text-muted-foreground">{storagePct}% used</p>
        </div>
        <div className="panel p-5">
          <div className="mb-1.5 flex items-center gap-2 text-xs font-medium text-muted-foreground uppercase">
            <Thermometer className="size-3.5" /> Health
          </div>
          <p className="text-sm">
            {display.temperature_c != null ? `${display.temperature_c}°C` : "—"}
          </p>
          <p className="text-xs text-muted-foreground">
            Uptime {formatUptime(display.uptime_seconds)} · score {display.health_score}
          </p>
        </div>
      </div>

      {display.last_error && (
        <div className="panel border-destructive/25 bg-destructive/8 p-4 text-sm text-destructive">
          Last error: {display.last_error}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="panel space-y-4 p-5">
          <h2 className="text-sm font-semibold">Device settings</h2>
          <div className="space-y-1.5">
            <Label htmlFor="d-name">Name</Label>
            <Input
              id="d-name"
              defaultValue={display.name}
              disabled={!canEdit}
              onBlur={(e) => e.target.value !== display.name && handleField("name", e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Shop</Label>
            <Select
              defaultValue={display.shop_id ?? ""}
              onValueChange={(v) => handleField("shop_id", v)}
              disabled={!canEdit}
            >
              <SelectTrigger>
                <SelectValue placeholder="Unassigned" />
              </SelectTrigger>
              <SelectContent>
                {(shops ?? []).map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Orientation</Label>
            <Select
              defaultValue={display.orientation}
              onValueChange={(v) => handleField("orientation", v)}
              disabled={!canEdit}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="landscape">Landscape</SelectItem>
                <SelectItem value="portrait">Portrait</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="d-note">Location note</Label>
            <Input
              id="d-note"
              defaultValue={display.location_note ?? ""}
              disabled={!canEdit}
              onBlur={(e) =>
                e.target.value !== (display.location_note ?? "") &&
                handleField("location_note", e.target.value)
              }
            />
          </div>
          <div className="grid grid-cols-2 gap-3 border-t border-border pt-3 text-xs text-muted-foreground">
            <div>
              <p className="font-medium text-foreground">Software</p>
              {display.software_version ?? "—"}
            </div>
            <div>
              <p className="font-medium text-foreground">Registered</p>
              {formatDateTime(display.registered_at)}
            </div>
          </div>
        </div>

        <div className="panel space-y-3 p-5">
          <h2 className="text-sm font-semibold">Recent heartbeats</h2>
          {heartbeats && heartbeats.length > 0 ? (
            <ul className="max-h-96 space-y-2 overflow-y-auto">
              {heartbeats.map((hb) => (
                <li
                  key={hb.id}
                  className="flex items-center justify-between rounded-md border border-border bg-surface px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <StatusBadge status={hb.status} />
                    <span className="text-muted-foreground">{hb.current_media_title ?? "—"}</span>
                  </div>
                  <span className="text-muted-foreground">{formatRelative(hb.created_at)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={Activity}
              title="No heartbeats yet"
              description="This display hasn't reported in."
            />
          )}
        </div>
      </div>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {display.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              The device will stop receiving new content and be archived.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
