import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowDown,
  ArrowUp,
  ListVideo,
  Pause,
  Play,
  Plus,
  Rocket,
  Trash2,
  X,
} from "lucide-react";

import { PageHeader } from "@/components/console/page-header";
import { EmptyState } from "@/components/console/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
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
import { formatDuration } from "@/lib/format";
import {
  signedMediaUrl,
  useDisplays,
  useMedia,
  usePlaylist,
  usePublish,
  useSavePlaylist,
  useSetPlaylistItems,
  useShops,
  type Publication,
} from "@/data/signage";
import { useSession } from "@/lib/use-session";

export const Route = createFileRoute("/_authenticated/playlists/$id")({
  head: () => ({ meta: [{ title: "Playlist — SignalGrid" }] }),
  component: PlaylistDetail,
});

type DraftItem = {
  key: string;
  media_id: string;
  title: string;
  media_type: "image" | "video" | "animation";
  storage_path: string;
  duration_seconds: number | null;
  transition: "none" | "fade" | "slide" | "zoom" | "crossfade" | null;
};

function PlaylistDetail() {
  const { id } = Route.useParams();
  const { data, isLoading } = usePlaylist(id);
  const { data: media } = useMedia();
  const { data: shops } = useShops();
  const { data: displays } = useDisplays();
  const savePlaylist = useSavePlaylist();
  const setItems = useSetPlaylistItems();
  const publish = usePublish();
  const session = useSession();
  const canEdit = session.can("manager");

  const [draft, setDraft] = useState<DraftItem[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [targetType, setTargetType] = useState<Publication["target_type"]>("organization");
  const [targetIds, setTargetIds] = useState<string[]>([]);

  useEffect(() => {
    if (data?.items) {
      setDraft(
        data.items.map((it) => ({
          key: it.id,
          media_id: it.media_id,
          title: it.media_assets.title,
          media_type: it.media_assets.media_type,
          storage_path: it.media_assets.storage_path,
          duration_seconds: it.duration_seconds,
          transition: it.transition,
        })),
      );
    }
  }, [data?.items]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const playlist = data?.playlist;
  if (!playlist) {
    return (
      <div className="mx-auto max-w-5xl">
        <EmptyState
          icon={ListVideo}
          title="Playlist not found"
          description="It may have been removed."
        />
      </div>
    );
  }

  // Persist the given item order/config to the database immediately. Every
  // add, remove, reorder and duration edit calls this — there is no separate
  // "save" step to forget about.
  async function persist(next: DraftItem[]) {
    setDraft(next);
    try {
      await setItems.mutateAsync({
        playlistId: id,
        items: next.map((d) => ({
          media_id: d.media_id,
          duration_seconds: d.duration_seconds,
          transition: d.transition,
        })),
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save playlist changes.");
    }
  }

  function move(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= draft.length) return;
    const next = [...draft];
    [next[index], next[target]] = [next[target]!, next[index]!];
    persist(next);
  }

  function removeItem(key: string) {
    persist(draft.filter((d) => d.key !== key));
  }

  function addMedia(m: {
    id: string;
    title: string;
    media_type: DraftItem["media_type"];
    storage_path: string;
  }) {
    const next = [
      ...draft,
      {
        key: crypto.randomUUID(),
        media_id: m.id,
        title: m.title,
        media_type: m.media_type,
        storage_path: m.storage_path,
        duration_seconds: playlist!.default_duration_seconds,
        transition: null,
      },
    ];
    persist(next);
    toast.success(`${m.title} added to playlist.`);
  }

  function updateDuration(key: string, value: number | null) {
    const next = draft.map((d) => (d.key === key ? { ...d, duration_seconds: value } : d));
    setDraft(next);
  }

  function commitDuration(key: string) {
    persist(draft);
  }

  async function updatePlaylistField(
    field: "loop_enabled" | "shuffle" | "default_duration_seconds",
    value: boolean | number,
  ) {
    try {
      await savePlaylist.mutateAsync({
        id: playlist!.id,
        organization_id: playlist!.organization_id,
        name: playlist!.name,
        [field]: value,
      } as never);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update playlist.");
    }
  }

  function targetOptions() {
    if (targetType === "shop") return (shops ?? []).map((s) => ({ id: s.id, label: s.name }));
    if (targetType === "display") return (displays ?? []).map((d) => ({ id: d.id, label: d.name }));
    return [];
  }

  async function handlePublish() {
    let displayIds: string[] = [];
    if (targetType === "organization") {
      displayIds = (displays ?? []).map((d) => d.id);
    } else if (targetType === "shop") {
      displayIds = (displays ?? [])
        .filter((d) => d.shop_id && targetIds.includes(d.shop_id))
        .map((d) => d.id);
    } else if (targetType === "display") {
      displayIds = targetIds;
    }
    if (targetType !== "organization" && targetIds.length === 0) {
      toast.error("Select at least one target.");
      return;
    }
    if (displayIds.length === 0) {
      toast.error("No displays match that target. Register a display first.");
      return;
    }
    try {
      await publish.mutateAsync({
        organizationId: playlist!.organization_id,
        playlistId: playlist!.id,
        playlistName: playlist!.name,
        playlistVersion: playlist!.version,
        targetType,
        targetIds: targetType === "organization" ? [] : targetIds,
        displayIds,
      });
      toast.success(`Published to ${displayIds.length} display(s).`);
      setPublishOpen(false);
      setTargetIds([]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not publish.");
    }
  }

  const usedIds = new Set(draft.map((d) => d.media_id));

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="mb-2 -ml-2 text-muted-foreground">
          <Link to="/playlists">
            <ArrowLeft className="size-4" /> All playlists
          </Link>
        </Button>
        <PageHeader
          title={playlist.name}
          description={playlist.description ?? "No description"}
          actions={
            <>
              <Button
                variant="outline"
                onClick={() => setPreviewOpen(true)}
                disabled={draft.length === 0}
              >
                <Play className="size-4" /> Preview
              </Button>
              {canEdit && (
                <Button onClick={() => setPublishOpen(true)}>
                  <Rocket className="size-4" /> Publish
                </Button>
              )}
            </>
          }
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="panel space-y-4 p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              Items ({draft.length})
              {setItems.isPending && (
                <span className="text-xs font-normal text-muted-foreground">Saving…</span>
              )}
            </h2>
            {canEdit && (
              <Button size="sm" variant="outline" onClick={() => setPickerOpen(true)}>
                <Plus className="size-4" /> Add media
              </Button>
            )}
          </div>

          {draft.length === 0 ? (
            <EmptyState
              icon={ListVideo}
              title="No items yet"
              description="Add media from your library to build this playlist."
              action={
                canEdit ? (
                  <Button size="sm" onClick={() => setPickerOpen(true)}>
                    <Plus className="size-4" /> Add media
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <ul className="space-y-2">
              {draft.map((item, index) => (
                <li
                  key={item.key}
                  className="flex items-center gap-3 rounded-md border border-border bg-surface px-3 py-2.5"
                >
                  <span className="w-5 shrink-0 text-center text-xs text-muted-foreground">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{item.title}</p>
                    <p className="text-xs text-muted-foreground capitalize">{item.media_type}</p>
                  </div>
                  <Input
                    type="number"
                    min={1}
                    className="h-8 w-20"
                    value={item.duration_seconds ?? ""}
                    disabled={!canEdit}
                    onChange={(e) => updateDuration(item.key, Number(e.target.value) || null)}
                    onBlur={() => commitDuration(item.key)}
                  />
                  <span className="text-xs text-muted-foreground">
                    {formatDuration(item.duration_seconds)}
                  </span>
                  {canEdit && (
                    <div className="flex items-center gap-0.5">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-7"
                        disabled={index === 0}
                        onClick={() => move(index, -1)}
                      >
                        <ArrowUp className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-7"
                        disabled={index === draft.length - 1}
                        onClick={() => move(index, 1)}
                      >
                        <ArrowDown className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-7 text-destructive hover:text-destructive"
                        onClick={() => removeItem(item.key)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="panel space-y-4 p-5">
          <h2 className="text-sm font-semibold">Playback settings</h2>
          <div className="flex items-center justify-between">
            <Label htmlFor="pl-loop" className="text-sm font-normal">
              Loop
            </Label>
            <Switch
              id="pl-loop"
              checked={playlist.loop_enabled}
              disabled={!canEdit}
              onCheckedChange={(v) => updatePlaylistField("loop_enabled", v)}
            />
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="pl-shuffle" className="text-sm font-normal">
              Shuffle
            </Label>
            <Switch
              id="pl-shuffle"
              checked={playlist.shuffle}
              disabled={!canEdit}
              onCheckedChange={(v) => updatePlaylistField("shuffle", v)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pl-default-dur" className="text-sm font-normal">
              Default duration (s)
            </Label>
            <Input
              id="pl-default-dur"
              type="number"
              min={1}
              defaultValue={playlist.default_duration_seconds}
              disabled={!canEdit}
              onBlur={(e) => {
                const v = Number(e.target.value);
                if (v && v !== playlist.default_duration_seconds)
                  updatePlaylistField("default_duration_seconds", v);
              }}
            />
          </div>
          <div className="border-t border-border pt-3 text-xs text-muted-foreground">
            Version {playlist.version} · priority {playlist.priority}
          </div>
        </div>
      </div>

      <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
        <DialogContent className="max-h-[80vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Add media</DialogTitle>
          </DialogHeader>
          {!media || media.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No media uploaded yet. Go to Media Library to upload images or videos first.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {media.map((m) => (
                <li key={m.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <p className="text-sm font-medium">{m.title}</p>
                    <p className="text-xs text-muted-foreground capitalize">{m.media_type}</p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => addMedia(m)}>
                    {usedIds.has(m.id) ? "Add again" : "Add"}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={publishOpen} onOpenChange={setPublishOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Publish playlist</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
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
              <div className="max-h-56 space-y-1 overflow-y-auto rounded-md border border-border p-2">
                {targetOptions().length === 0 && (
                  <p className="p-2 text-xs text-muted-foreground">Nothing to select yet.</p>
                )}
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
            <Button variant="outline" onClick={() => setPublishOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handlePublish} disabled={publish.isPending}>
              {publish.isPending ? "Publishing…" : "Publish now"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {previewOpen && (
        <PlaylistPreview
          items={draft}
          defaultDuration={playlist.default_duration_seconds}
          onClose={() => setPreviewOpen(false)}
        />
      )}
    </div>
  );
}

function PlaylistPreview({
  items,
  defaultDuration,
  onClose,
}: {
  items: DraftItem[];
  defaultDuration: number;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [url, setUrl] = useState<string | null>(null);
  const [playing, setPlaying] = useState(true);
  const current = items[index % items.length];

  useEffect(() => {
    let active = true;
    setUrl(null);
    if (current) {
      signedMediaUrl(current.storage_path).then((u) => active && setUrl(u));
    }
    return () => {
      active = false;
    };
  }, [current]);

  useEffect(() => {
    if (!playing || !current || current.media_type === "video") return;
    const seconds = current.duration_seconds ?? defaultDuration;
    const t = setTimeout(() => setIndex((i) => (i + 1) % items.length), seconds * 1000);
    return () => clearTimeout(t);
  }, [current, playing, defaultDuration, items.length]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black">
      <div className="flex items-center justify-between px-4 py-3 text-white/70">
        <p className="text-sm">
          Previewing item {index + 1} of {items.length} · {current?.title}
        </p>
        <div className="flex items-center gap-2">
          <Button
            size="icon"
            variant="ghost"
            className="text-white hover:bg-white/10"
            onClick={() => setPlaying((p) => !p)}
          >
            {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="text-white hover:bg-white/10"
            onClick={onClose}
          >
            <X className="size-4" />
          </Button>
        </div>
      </div>
      <div className="flex flex-1 items-center justify-center overflow-hidden">
        {!url ? (
          <span className="text-sm text-white/40">Loading…</span>
        ) : current?.media_type === "video" ? (
          <video
            key={current.key}
            src={url}
            autoPlay={playing}
            muted
            controls
            className="max-h-full max-w-full object-contain"
            onEnded={() => setIndex((i) => (i + 1) % items.length)}
          />
        ) : (
          <img
            key={current?.key}
            src={url}
            alt={current?.title}
            className="max-h-full max-w-full object-contain"
          />
        )}
      </div>
    </div>
  );
}
