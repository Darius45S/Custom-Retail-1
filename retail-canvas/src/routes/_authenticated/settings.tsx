import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";

import { PageHeader } from "@/components/console/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useOrganization, useSaveOrganization } from "@/data/signage";
import { useSession } from "@/lib/use-session";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({
    meta: [
      { title: "Settings — SignalGrid" },
      { name: "description", content: "Organization-wide signage configuration." },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { data: org, isLoading } = useOrganization();
  const saveOrg = useSaveOrganization();
  const session = useSession();
  const isAdmin = session.can("admin");

  const [name, setName] = useState("");
  const [timezone, setTimezone] = useState("");
  const [heartbeat, setHeartbeat] = useState(30);

  useEffect(() => {
    if (org) {
      setName(org.name);
      setTimezone(org.timezone);
      setHeartbeat(org.heartbeat_interval_seconds);
    }
  }, [org]);

  async function handleSave() {
    if (!org?.id) return;
    try {
      await saveOrg.mutateAsync({
        id: org.id,
        name,
        timezone,
        heartbeat_interval_seconds: heartbeat,
      });
      toast.success("Settings saved.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save settings.");
    }
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Settings"
        description="Organization-wide configuration for your signage estate."
      />

      <div className="panel space-y-4 p-5">
        <h2 className="text-sm font-semibold">Organization</h2>
        <div className="space-y-1.5">
          <Label htmlFor="org-name">Organization name</Label>
          <Input
            id="org-name"
            value={name}
            disabled={!isAdmin}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="org-slug">Slug</Label>
          <Input id="org-slug" value={org?.slug ?? ""} disabled className="font-mono" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="org-tz">Default timezone</Label>
          <Input
            id="org-tz"
            value={timezone}
            disabled={!isAdmin}
            onChange={(e) => setTimezone(e.target.value)}
            placeholder="America/New_York"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="org-hb">Heartbeat interval (seconds)</Label>
          <Input
            id="org-hb"
            type="number"
            min={5}
            value={heartbeat}
            disabled={!isAdmin}
            onChange={(e) => setHeartbeat(Number(e.target.value) || 30)}
          />
          <p className="text-xs text-muted-foreground">
            How often each player should report status back to the console.
          </p>
        </div>
        {isAdmin && (
          <div className="flex justify-end pt-2">
            <Button onClick={handleSave} disabled={saveOrg.isPending}>
              {saveOrg.isPending ? "Saving…" : "Save settings"}
            </Button>
          </div>
        )}
      </div>

      <div className="panel space-y-3 p-5">
        <h2 className="text-sm font-semibold">Your account</h2>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-xs text-muted-foreground">Name</p>
            {session.profile?.full_name ?? "—"}
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Email</p>
            {session.profile?.email ?? session.user?.email ?? "—"}
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Role</p>
            <span className="capitalize">{session.roles.join(", ") || "viewer"}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
