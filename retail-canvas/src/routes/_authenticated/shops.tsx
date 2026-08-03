import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Store, Plus, Pencil, Trash2, MonitorPlay } from "lucide-react";

import { PageHeader } from "@/components/console/page-header";
import { EmptyState } from "@/components/console/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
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
import {
  ONLINE_STATUSES,
  useDeleteShop,
  useOrganization,
  useSaveShop,
  useShops,
  type Shop,
} from "@/data/signage";
import { useSession } from "@/lib/use-session";

export const Route = createFileRoute("/_authenticated/shops")({
  head: () => ({
    meta: [
      { title: "Shops — SignalGrid" },
      { name: "description", content: "Manage every store location in your signage estate." },
    ],
  }),
  component: ShopsPage,
});

const STATUS_OPTIONS: Shop["status"][] = ["active", "inactive", "maintenance"];

type ShopFormState = {
  id?: string;
  name: string;
  code: string;
  region: string;
  city: string;
  address: string;
  timezone: string;
  status: Shop["status"];
  manager_name: string;
  contact_email: string;
  contact_phone: string;
  notes: string;
};

const EMPTY_FORM: ShopFormState = {
  name: "",
  code: "",
  region: "",
  city: "",
  address: "",
  timezone: "UTC",
  status: "active",
  manager_name: "",
  contact_email: "",
  contact_phone: "",
  notes: "",
};

function ShopsPage() {
  const { data: shops, isLoading } = useShops();
  const { data: org } = useOrganization();
  const session = useSession();
  const saveShop = useSaveShop();
  const deleteShop = useDeleteShop();

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<ShopFormState>(EMPTY_FORM);
  const [pendingDelete, setPendingDelete] = useState<Shop | null>(null);

  const canEdit = session.can("manager");

  function openCreate() {
    setForm(EMPTY_FORM);
    setOpen(true);
  }

  function openEdit(shop: Shop) {
    setForm({
      id: shop.id,
      name: shop.name,
      code: shop.code,
      region: shop.region ?? "",
      city: shop.city ?? "",
      address: shop.address ?? "",
      timezone: shop.timezone,
      status: shop.status,
      manager_name: shop.manager_name ?? "",
      contact_email: shop.contact_email ?? "",
      contact_phone: shop.contact_phone ?? "",
      notes: shop.notes ?? "",
    });
    setOpen(true);
  }

  async function handleSubmit() {
    if (!org?.id) {
      toast.error("No organization found for this account.");
      return;
    }
    if (!form.name.trim() || !form.code.trim()) {
      toast.error("Name and code are required.");
      return;
    }
    try {
      await saveShop.mutateAsync({
        ...(form.id ? { id: form.id } : {}),
        organization_id: org.id,
        name: form.name.trim(),
        code: form.code.trim().toUpperCase(),
        region: form.region || null,
        city: form.city || null,
        address: form.address || null,
        timezone: form.timezone || "UTC",
        status: form.status,
        manager_name: form.manager_name || null,
        contact_email: form.contact_email || null,
        contact_phone: form.contact_phone || null,
        notes: form.notes || null,
      });
      toast.success(form.id ? "Shop updated." : "Shop created.");
      setOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save shop.");
    }
  }

  async function handleDelete() {
    if (!pendingDelete) return;
    try {
      await deleteShop.mutateAsync(pendingDelete.id);
      toast.success(`${pendingDelete.name} removed.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not remove shop.");
    } finally {
      setPendingDelete(null);
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        title="Shops"
        description="Every store location in your retail estate."
        actions={
          canEdit ? (
            <Button onClick={openCreate}>
              <Plus className="size-4" /> Add shop
            </Button>
          ) : undefined
        }
      />

      <div className="panel overflow-hidden">
        {isLoading ? (
          <div className="space-y-2 p-5">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : !shops || shops.length === 0 ? (
          <EmptyState
            icon={Store}
            title="No shops yet"
            description="Add your first store location to start onboarding displays."
            action={
              canEdit ? (
                <Button size="sm" onClick={openCreate}>
                  <Plus className="size-4" /> Add shop
                </Button>
              ) : undefined
            }
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Shop</TableHead>
                <TableHead>Region</TableHead>
                <TableHead>Displays</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Manager</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shops.map((shop) => {
                const online = shop.displays.filter((d) =>
                  ONLINE_STATUSES.includes(d.status),
                ).length;
                return (
                  <TableRow key={shop.id}>
                    <TableCell>
                      <div className="font-medium">{shop.name}</div>
                      <div className="font-mono text-xs text-muted-foreground">
                        {shop.code} · {shop.city || "—"}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {shop.region || "—"}
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-1.5 text-sm">
                        <MonitorPlay className="size-3.5 text-muted-foreground" />
                        {online}/{shop.displays.length}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          shop.status === "active"
                            ? "border-success/25 bg-success/12 text-success"
                            : shop.status === "maintenance"
                              ? "border-warning/25 bg-warning/12 text-warning"
                              : "text-muted-foreground"
                        }
                      >
                        {shop.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {shop.manager_name || "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button asChild variant="ghost" size="icon" className="size-8">
                          <Link to="/displays" search={{ shop: shop.id }}>
                            <MonitorPlay className="size-4" />
                          </Link>
                        </Button>
                        {canEdit && (
                          <>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8"
                              onClick={() => openEdit(shop)}
                            >
                              <Pencil className="size-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8 text-destructive hover:text-destructive"
                              onClick={() => setPendingDelete(shop)}
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{form.id ? "Edit shop" : "Add shop"}</DialogTitle>
            <DialogDescription>
              Store details used across displays, playlists and reports.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-2 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="shop-name">Name</Label>
              <Input
                id="shop-name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Downtown Market #12"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="shop-code">Code</Label>
              <Input
                id="shop-code"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="DTN-012"
                className="font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select
                value={form.status}
                onValueChange={(v: Shop["status"]) => setForm({ ...form, status: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="shop-region">Region</Label>
              <Input
                id="shop-region"
                value={form.region}
                onChange={(e) => setForm({ ...form, region: e.target.value })}
                placeholder="Northeast"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="shop-city">City</Label>
              <Input
                id="shop-city"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="shop-address">Address</Label>
              <Input
                id="shop-address"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="shop-timezone">Timezone</Label>
              <Input
                id="shop-timezone"
                value={form.timezone}
                onChange={(e) => setForm({ ...form, timezone: e.target.value })}
                placeholder="America/New_York"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="shop-manager">Manager</Label>
              <Input
                id="shop-manager"
                value={form.manager_name}
                onChange={(e) => setForm({ ...form, manager_name: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="shop-email">Contact email</Label>
              <Input
                id="shop-email"
                type="email"
                value={form.contact_email}
                onChange={(e) => setForm({ ...form, contact_email: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="shop-phone">Contact phone</Label>
              <Input
                id="shop-phone"
                value={form.contact_phone}
                onChange={(e) => setForm({ ...form, contact_phone: e.target.value })}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="shop-notes">Notes</Label>
              <Textarea
                id="shop-notes"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={saveShop.isPending}>
              {saveShop.isPending ? "Saving…" : form.id ? "Save changes" : "Create shop"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(pendingDelete)} onOpenChange={(v) => !v && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {pendingDelete?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This archives the shop. Its displays will remain but lose their shop assignment
              context.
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
