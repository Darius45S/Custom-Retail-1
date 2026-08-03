import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { ListVideo, Plus, Repeat, Shuffle } from "lucide-react";

import { PageHeader } from "@/components/console/page-header";
import { EmptyState } from "@/components/console/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { formatRelative } from "@/lib/format";
import { useOrganization, usePlaylists, useSavePlaylist } from "@/data/signage";
import { useSession } from "@/lib/use-session";

export const Route = createFileRoute("/_authenticated/playlists")({
  head: () => ({
    meta: [
      { title: "Playlists — SignalGrid" },
      { name: "description", content: "Build and publish playlists across your signage estate." },
    ],
  }),
  component: PlaylistsPage,
});

function PlaylistsPage() {
  const { data: playlists, isLoading } = usePlaylists();
  const { data: org } = useOrganization();
  const savePlaylist = useSavePlaylist();
  const session = useSession();
  const canEdit = session.can("manager");

  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  async function handleCreate() {
    if (!org?.id) {
      toast.error("No organization found for this account.");
      return;
    }
    if (!name.trim()) {
      toast.error("Playlist name is required.");
      return;
    }
    try {
      await savePlaylist.mutateAsync({
        organization_id: org.id,
        name: name.trim(),
        ...(description ? { description } : {}),
      });
      toast.success("Playlist created.");
      setOpen(false);
      setName("");
      setDescription("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create playlist.");
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        title="Playlists"
        description="Ordered sequences of media, published to shops, groups or individual displays."
        actions={
          canEdit ? (
            <Button onClick={() => setOpen(true)}>
              <Plus className="size-4" /> New playlist
            </Button>
          ) : undefined
        }
      />

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-36 w-full" />
          ))}
        </div>
      ) : !playlists || playlists.length === 0 ? (
        <EmptyState
          icon={ListVideo}
          title="No playlists yet"
          description="Create a playlist, add media, then publish it to your screens."
          action={
            canEdit ? (
              <Button size="sm" onClick={() => setOpen(true)}>
                <Plus className="size-4" /> New playlist
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {playlists.map((p) => (
            <Link
              key={p.id}
              to="/playlists/$id"
              params={{ id: p.id }}
              className="panel block space-y-3 p-5 transition-shadow hover:shadow-[var(--shadow-float)]"
            >
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-semibold">{p.name}</h2>
                {p.is_archived && <Badge variant="outline">Archived</Badge>}
              </div>
              {p.description && (
                <p className="line-clamp-2 text-sm text-muted-foreground">{p.description}</p>
              )}
              <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <ListVideo className="size-3.5" /> {p.playlist_items.length} item
                  {p.playlist_items.length === 1 ? "" : "s"}
                </span>
                {p.loop_enabled && (
                  <span className="inline-flex items-center gap-1">
                    <Repeat className="size-3.5" /> loop
                  </span>
                )}
                {p.shuffle && (
                  <span className="inline-flex items-center gap-1">
                    <Shuffle className="size-3.5" /> shuffle
                  </span>
                )}
                <span className="ml-auto">
                  v{p.version} · {formatRelative(p.updated_at)}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>New playlist</DialogTitle>
            <DialogDescription>
              You'll add media and publishing targets on the next screen.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="pl-name">Name</Label>
              <Input
                id="pl-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Weekly promotions"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pl-desc">Description</Label>
              <Input
                id="pl-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreate} disabled={savePlaylist.isPending}>
              {savePlaylist.isPending ? "Creating…" : "Create playlist"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
