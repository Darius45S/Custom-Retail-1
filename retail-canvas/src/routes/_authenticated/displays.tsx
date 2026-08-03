import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { z } from "zod";
import { MonitorPlay, Plus, Search, Trash2 } from "lucide-react";

import { PageHeader } from "@/components/console/page-header";
import { EmptyState } from "@/components/console/empty-state";
import { StatusBadge } from "@/components/console/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatRelative } from "@/lib/format";
import {
  useDeleteDisplay,
  useOrganization,
  useSaveDisplay,
  useShops,
  useDisplays,
  type Display,
} from "@/data/signage";
import { useSession } from "@/lib/use-session";

const searchSchema = z.object({
  shop: z.string().optional(),
});

export const Route = createFileRoute("/_authenticated/displays")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Displays — SignalGrid" },
      { name: "description", content: "Every registered screen across your retail estate." },
    ],
  }),
  component: DisplaysPage,
});

function randomCode(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
}

function DisplaysPage() {
  const { shop: shopFilter } = Route.useSearch();
  const { data: displays, isLoading } = useDisplays();
  const { data: shops } = useShops();
  const { data: org } = useOrganization();
  const session = useSession();
  const saveDisplay = useSaveDisplay();
  const deleteDisplay = useDeleteDisplay();

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Display | null>(null);
  const [form, setForm] = useState({
    name: "",
    shop_id: "" as string,
    orientation: "landscape",
    location_note: "",
  });

  const canEdit = session.can("manager");

  const filtered = useMemo(() => {
    let rows = displays ?? [];
    if (shopFilter) rows = rows.filter((d) => d.shop_id === shopFilter);
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      rows = rows.filter(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          d.device_code.toLowerCase().includes(q) ||
          d.shops?.name.toLowerCase().includes(q),
      );
    }
    return rows;
  }, [displays, shopFilter, query]);

  function openCreate() {
    setForm({ name: "", shop_id: shopFilter ?? "", orientation: "landscape", location_note: "" });
    setOpen(true);
  }

  async function handleCreate() {
    if (!org?.id) {
      toast.error("No organization found for this account.");
      return;
    }
    if (!form.name.trim()) {
      toast.error("Display name is required.");
      return;
    }
    try {
      await saveDisplay.mutateAsync({
        organization_id: org.id,
        name: form.name.trim(),
        device_code: randomCode("DISP"),
        activation_code: Math.random().toString(36).slice(2, 8).toUpperCase(),
        shop_id: form.shop_id || null,
        orientation: form.orientation,
        location_note: form.location_note || null,
        status: "offline",
      });
      toast.success("Display registered. Enter the activation code on the device.");
      setOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create display.");
    }
  }

  async function handleDelete() {
    if (!pendingDelete) return;
    try {
      await deleteDisplay.mutateAsync(pendingDelete.id);
      toast.success(`${pendingDelete.name} removed.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not remove display.");
    } finally {
      setPendingDelete(null);
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        title="Displays"
        description={
          shopFilter
            ? "Displays filtered by shop."
            : "Every registered screen across your retail estate."
        }
        actions={
          canEdit ? (
            <Button onClick={openCreate}>
              <Plus className="size-4" /> Register display
            </Button>
          ) : undefined
        }
      />

      <div className="flex items-center gap-2">
        <div className="relative max-w-sm flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search displays…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        {shopFilter && (
          <Button variant="outline" size="sm" asChild>
            <Link to="/displays" search={{}}>
              Clear shop filter
            </Link>
          </Button>
        )}
      </div>

      <div className="panel overflow-hidden">
        {isLoading ? (
          <div className="space-y-2 p-5">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={MonitorPlay}
            title="No displays found"
            description="Register a display and enter the activation code on the device to bring it online."
            action={
              canEdit ? (
                <Button size="sm" onClick={openCreate}>
                  <Plus className="size-4" /> Register display
                </Button>
              ) : undefined
            }
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Display</TableHead>
                <TableHead>Shop</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Now playing</TableHead>
                <TableHead>Last seen</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((d) => (
                <TableRow key={d.id}>
                  <TableCell>
                    <Link
                      to="/displays/$id"
                      params={{ id: d.id }}
                      className="font-medium hover:underline"
                    >
                      {d.name}
                    </Link>
                    <div className="font-mono text-xs text-muted-foreground">{d.device_code}</div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {d.shops?.name ?? "Unassigned"}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={d.status} live={d.status === "playing"} />
                  </TableCell>
                  <TableCell className="max-w-[16rem] truncate text-sm text-muted-foreground">
                    {d.playlists?.name ?? d.current_media_title ?? "—"}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {formatRelative(d.last_heartbeat_at)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button asChild variant="ghost" size="sm">
                        <Link to="/displays/$id" params={{ id: d.id }}>
                          Manage
                        </Link>
                      </Button>
                      {canEdit && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8 text-destructive hover:text-destructive"
                          onClick={() => setPendingDelete(d)}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Register display</DialogTitle>
            <DialogDescription>
              An activation code will be generated. Enter it on the TV player at{" "}
              <span className="font-mono">/player</span> to pair the device.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="disp-name">Name</Label>
              <Input
                id="disp-name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Front window screen"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Shop</Label>
              <Select value={form.shop_id} onValueChange={(v) => setForm({ ...form, shop_id: v })}>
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
                value={form.orientation}
                onValueChange={(v) => setForm({ ...form, orientation: v })}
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
              <Label htmlFor="disp-note">Location note</Label>
              <Input
                id="disp-note"
                value={form.location_note}
                onChange={(e) => setForm({ ...form, location_note: e.target.value })}
                placeholder="Above the deli counter"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreate} disabled={saveDisplay.isPending}>
              {saveDisplay.isPending ? "Registering…" : "Register display"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(pendingDelete)} onOpenChange={(v) => !v && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {pendingDelete?.name}?</AlertDialogTitle>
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
