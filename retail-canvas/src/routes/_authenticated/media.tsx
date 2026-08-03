import { useCallback, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Images, Trash2, Upload, Video, FileImage, Sparkles } from "lucide-react";

import { PageHeader } from "@/components/console/page-header";
import { EmptyState } from "@/components/console/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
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
import { formatBytes } from "@/lib/format";
import { supabase } from "@/integrations/supabase/client";
import { useDeleteMedia, useMedia, useOrganization, type MediaAsset } from "@/data/signage";
import { useQueryClient } from "@tanstack/react-query";
import { useSession } from "@/lib/use-session";

export const Route = createFileRoute("/_authenticated/media")({
  head: () => ({
    meta: [
      { title: "Media Library — SignalGrid" },
      {
        name: "description",
        content: "Images, videos and animations available to your playlists.",
      },
    ],
  }),
  component: MediaPage,
});

function mediaTypeFromMime(mime: string): MediaAsset["media_type"] {
  if (mime.startsWith("video/")) return "video";
  if (mime === "image/gif") return "animation";
  return "image";
}

function TypeIcon({ type }: { type: MediaAsset["media_type"] }) {
  if (type === "video") return <Video className="size-3.5" />;
  if (type === "animation") return <Sparkles className="size-3.5" />;
  return <FileImage className="size-3.5" />;
}

function MediaPage() {
  const { data: media, isLoading } = useMedia();
  const { data: org } = useOrganization();
  const deleteMedia = useDeleteMedia();
  const qc = useQueryClient();
  const session = useSession();
  const canEdit = session.can("manager");

  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [uploading, setUploading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = (media ?? []).filter(
    (m) => !query.trim() || m.title.toLowerCase().includes(query.trim().toLowerCase()),
  );

  const uploadFiles = useCallback(
    async (files: FileList | null) => {
      if (!files || files.length === 0) return;
      if (!org?.id) {
        toast.error("No organization found for this account.");
        return;
      }
      setUploading(true);
      let succeeded = 0;
      for (const file of Array.from(files)) {
        try {
          const ext = file.name.split(".").pop() ?? "bin";
          const path = `${org.id}/${crypto.randomUUID()}.${ext}`;
          const { error: upErr } = await supabase.storage.from("media").upload(path, file, {
            cacheControl: "3600",
            upsert: false,
          });
          if (upErr) throw upErr;

          const { error: insErr } = await supabase.from("media_assets").insert({
            organization_id: org.id,
            title: file.name.replace(/\.[^.]+$/, ""),
            media_type: mediaTypeFromMime(file.type),
            mime_type: file.type || null,
            storage_path: path,
            file_size_bytes: file.size,
            tags: [],
          });
          if (insErr) throw insErr;
          succeeded += 1;
        } catch (err) {
          toast.error(
            err instanceof Error ? `${file.name}: ${err.message}` : `${file.name} failed to upload`,
          );
        }
      }
      setUploading(false);
      if (succeeded) {
        toast.success(`Uploaded ${succeeded} file${succeeded > 1 ? "s" : ""}.`);
        qc.invalidateQueries({ queryKey: ["media"] });
      }
    },
    [org?.id, qc],
  );

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleDeleteSelected() {
    try {
      await deleteMedia.mutateAsync(Array.from(selected));
      toast.success(`Removed ${selected.size} asset${selected.size > 1 ? "s" : ""}.`);
      setSelected(new Set());
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not remove media.");
    } finally {
      setConfirmDelete(false);
    }
  }

  return (
    <div
      className="mx-auto max-w-7xl space-y-6"
      onDragOver={(e) => canEdit && e.preventDefault()}
      onDrop={(e) => {
        if (!canEdit) return;
        e.preventDefault();
        uploadFiles(e.dataTransfer.files);
      }}
    >
      <PageHeader
        title="Media library"
        description="Images, videos and animations available to your playlists."
        actions={
          canEdit ? (
            <>
              {selected.size > 0 && (
                <Button
                  variant="outline"
                  className="text-destructive hover:text-destructive"
                  onClick={() => setConfirmDelete(true)}
                >
                  <Trash2 className="size-4" /> Delete {selected.size}
                </Button>
              )}
              <input
                ref={inputRef}
                type="file"
                multiple
                accept="image/*,video/*"
                className="hidden"
                onChange={(e) => uploadFiles(e.target.files)}
              />
              <Button onClick={() => inputRef.current?.click()} disabled={uploading}>
                <Upload className="size-4" /> {uploading ? "Uploading…" : "Upload media"}
              </Button>
            </>
          ) : undefined
        }
      />

      <Input
        placeholder="Search media…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="max-w-sm"
      />

      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="aspect-video w-full" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Images}
          title={canEdit ? "No media yet" : "No media available"}
          description={
            canEdit
              ? "Upload images or videos, or drag & drop files anywhere on this page."
              : "Ask a manager to upload media."
          }
          action={
            canEdit ? (
              <Button size="sm" onClick={() => inputRef.current?.click()}>
                <Upload className="size-4" /> Upload media
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {filtered.map((m) => (
            <div key={m.id} className="panel group relative overflow-hidden p-0">
              {canEdit && (
                <label className="absolute top-2 left-2 z-10 flex size-6 items-center justify-center rounded-md bg-background/80 backdrop-blur">
                  <Checkbox
                    checked={selected.has(m.id)}
                    onCheckedChange={() => toggleSelect(m.id)}
                  />
                </label>
              )}
              <div className="flex aspect-video items-center justify-center bg-muted text-muted-foreground">
                <TypeIcon type={m.media_type} />
              </div>
              <div className="space-y-1 p-3">
                <p className="truncate text-sm font-medium" title={m.title}>
                  {m.title}
                </p>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <Badge variant="outline" className="gap-1 text-[10px] capitalize">
                    <TypeIcon type={m.media_type} /> {m.media_type}
                  </Badge>
                  <span>{formatBytes(m.file_size_bytes)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Remove {selected.size} asset{selected.size > 1 ? "s" : ""}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Playlists referencing these assets will lose those items. This cannot be undone from
              the console.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteSelected}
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
