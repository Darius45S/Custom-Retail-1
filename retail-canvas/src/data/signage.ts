import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert, TablesUpdate } from "@/integrations/supabase/types";

export type Shop = Tables<"shops">;
export type Display = Tables<"displays">;
export type MediaAsset = Tables<"media_assets">;
export type Playlist = Tables<"playlists">;
export type PlaylistItem = Tables<"playlist_items">;
export type Broadcast = Tables<"broadcasts">;
export type Schedule = Tables<"schedules">;
export type Publication = Tables<"publications">;
export type ActivityLog = Tables<"activity_logs">;
export type DisplayStatus = Display["status"];

export const ONLINE_STATUSES: DisplayStatus[] = [
  "online",
  "playing",
  "idle",
  "downloading",
  "updating",
];

/* ------------------------------------------------------------------ */
/* Audit                                                               */
/* ------------------------------------------------------------------ */

export async function logActivity(input: {
  organizationId: string;
  action: string;
  entityType?: string;
  entityId?: string;
  summary?: string;
  metadata?: Record<string, unknown>;
}) {
  const { data } = await supabase.auth.getUser();
  await supabase.from("activity_logs").insert({
    organization_id: input.organizationId,
    actor_id: data.user?.id ?? null,
    actor_label: data.user?.email ?? "system",
    action: input.action,
    entity_type: input.entityType ?? null,
    entity_id: input.entityId ?? null,
    summary: input.summary ?? null,
    metadata: (input.metadata ?? {}) as never,
  });
}

/* ------------------------------------------------------------------ */
/* Organization                                                        */
/* ------------------------------------------------------------------ */

export function useOrganization() {
  return useQuery({
    queryKey: ["organization"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("organizations")
        .select("*")
        .is("deleted_at", null)
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

export function useSaveOrganization() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (
      payload: { id: string } & Partial<
        Pick<
          Tables<"organizations">,
          "name" | "timezone" | "heartbeat_interval_seconds" | "logo_url"
        >
      >,
    ) => {
      const { id, ...rest } = payload;
      const { error } = await supabase.from("organizations").update(rest).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["organization"] }),
  });
}

/* ------------------------------------------------------------------ */
/* Shops                                                               */
/* ------------------------------------------------------------------ */

export function useShops() {
  return useQuery({
    queryKey: ["shops"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("shops")
        .select("*, displays(id, status)")
        .is("deleted_at", null)
        .order("name");
      if (error) throw error;
      return data as (Shop & { displays: { id: string; status: DisplayStatus }[] })[];
    },
  });
}

export function useSaveShop() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (
      payload: Partial<Shop> & { organization_id: string; name: string; code: string },
    ) => {
      if (payload.id) {
        const { id, ...rest } = payload;
        const { error } = await supabase
          .from("shops")
          .update(rest as TablesUpdate<"shops">)
          .eq("id", id);
        if (error) throw error;
        await logActivity({
          organizationId: payload.organization_id,
          action: "shop.updated",
          entityType: "shop",
          entityId: id,
          summary: `Shop ${payload.name} updated`,
        });
        return id;
      }
      const { data, error } = await supabase
        .from("shops")
        .insert(payload as TablesInsert<"shops">)
        .select("id")
        .single();
      if (error) throw error;
      await logActivity({
        organizationId: payload.organization_id,
        action: "shop.created",
        entityType: "shop",
        entityId: data.id,
        summary: `Shop ${payload.name} created`,
      });
      return data.id;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["shops"] });
      qc.invalidateQueries({ queryKey: ["displays"] });
    },
  });
}

export function useDeleteShop() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("shops")
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["shops"] }),
  });
}

/* ------------------------------------------------------------------ */
/* Displays                                                            */
/* ------------------------------------------------------------------ */

export type DisplayRow = Display & {
  shops: { id: string; name: string; code: string } | null;
  playlists: { id: string; name: string } | null;
};

export function useDisplays() {
  return useQuery({
    queryKey: ["displays"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("displays")
        .select("*, shops(id, name, code), playlists:current_playlist_id(id, name)")
        .is("deleted_at", null)
        .order("name");
      if (error) throw error;
      return data as unknown as DisplayRow[];
    },
    refetchInterval: 30_000,
  });
}

export function useDisplay(id: string) {
  return useQuery({
    queryKey: ["display", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("displays")
        .select("*, shops(id, name, code), playlists:current_playlist_id(id, name)")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data as unknown as DisplayRow | null;
    },
    enabled: Boolean(id),
  });
}

export function useHeartbeats(displayId: string) {
  return useQuery({
    queryKey: ["heartbeats", displayId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("device_heartbeats")
        .select("*")
        .eq("display_id", displayId)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data;
    },
    enabled: Boolean(displayId),
  });
}

export function useSaveDisplay() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (
      payload: Partial<Display> & { organization_id: string; name: string; device_code: string },
    ) => {
      if (payload.id) {
        const { id, ...rest } = payload;
        const { error } = await supabase
          .from("displays")
          .update(rest as TablesUpdate<"displays">)
          .eq("id", id);
        if (error) throw error;
        return id;
      }
      const { data, error } = await supabase
        .from("displays")
        .insert({ ...payload, registered_at: new Date().toISOString() } as TablesInsert<"displays">)
        .select("id")
        .single();
      if (error) throw error;
      await logActivity({
        organizationId: payload.organization_id,
        action: "device.created",
        entityType: "display",
        entityId: data.id,
        summary: `Display ${payload.name} (${payload.device_code}) added`,
      });
      return data.id;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["displays"] }),
  });
}

export function useDeleteDisplay() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("displays")
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["displays"] }),
  });
}

/* ------------------------------------------------------------------ */
/* Media                                                               */
/* ------------------------------------------------------------------ */

export function useMedia() {
  return useQuery({
    queryKey: ["media"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("media_assets")
        .select("*")
        .is("deleted_at", null)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as MediaAsset[];
    },
  });
}

export function useDeleteMedia() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (ids: string[]) => {
      const { error } = await supabase
        .from("media_assets")
        .update({ deleted_at: new Date().toISOString() })
        .in("id", ids);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["media"] }),
  });
}

export async function signedMediaUrl(path: string, seconds = 3600) {
  const { data } = await supabase.storage.from("media").createSignedUrl(path, seconds);
  return data?.signedUrl ?? null;
}

/* ------------------------------------------------------------------ */
/* Playlists                                                           */
/* ------------------------------------------------------------------ */

export function usePlaylists() {
  return useQuery({
    queryKey: ["playlists"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("playlists")
        .select("*, playlist_items(id)")
        .is("deleted_at", null)
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return data as (Playlist & { playlist_items: { id: string }[] })[];
    },
  });
}

export type PlaylistItemRow = PlaylistItem & { media_assets: MediaAsset };

export function usePlaylist(id: string) {
  return useQuery({
    queryKey: ["playlist", id],
    queryFn: async () => {
      const [{ data: playlist, error: e1 }, { data: items, error: e2 }] = await Promise.all([
        supabase.from("playlists").select("*").eq("id", id).maybeSingle(),
        supabase
          .from("playlist_items")
          .select("*, media_assets(*)")
          .eq("playlist_id", id)
          .order("position"),
      ]);
      if (e1) throw e1;
      if (e2) throw e2;
      return {
        playlist: playlist as Playlist | null,
        items: (items ?? []) as unknown as PlaylistItemRow[],
      };
    },
    enabled: Boolean(id),
  });
}

export function useSavePlaylist() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Partial<Playlist> & { organization_id: string; name: string }) => {
      if (payload.id) {
        const { id, ...rest } = payload;
        const { error } = await supabase
          .from("playlists")
          .update(rest as TablesUpdate<"playlists">)
          .eq("id", id);
        if (error) throw error;
        return id;
      }
      const { data, error } = await supabase
        .from("playlists")
        .insert(payload as TablesInsert<"playlists">)
        .select("id")
        .single();
      if (error) throw error;
      await logActivity({
        organizationId: payload.organization_id,
        action: "playlist.created",
        entityType: "playlist",
        entityId: data.id,
        summary: `Playlist ${payload.name} created`,
      });
      return data.id;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["playlists"] });
      qc.invalidateQueries({ queryKey: ["playlist"] });
    },
  });
}

export function useSetPlaylistItems() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      playlistId,
      items,
    }: {
      playlistId: string;
      items: {
        media_id: string;
        duration_seconds: number | null;
        transition: PlaylistItem["transition"];
      }[];
    }) => {
      const { error: delErr } = await supabase
        .from("playlist_items")
        .delete()
        .eq("playlist_id", playlistId);
      if (delErr) throw delErr;
      if (items.length) {
        const { error } = await supabase.from("playlist_items").insert(
          items.map((item, index) => ({
            playlist_id: playlistId,
            media_id: item.media_id,
            position: index,
            duration_seconds: item.duration_seconds,
            transition: item.transition,
          })),
        );
        if (error) throw error;
      }
      await supabase
        .from("playlists")
        .update({ updated_at: new Date().toISOString() })
        .eq("id", playlistId);
    },
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ["playlist", vars.playlistId] });
      qc.invalidateQueries({ queryKey: ["playlists"] });
    },
  });
}

/* ------------------------------------------------------------------ */
/* Publishing                                                          */
/* ------------------------------------------------------------------ */

export function usePublications() {
  return useQuery({
    queryKey: ["publications"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("publications")
        .select("*, playlists(name)")
        .order("published_at", { ascending: false })
        .limit(30);
      if (error) throw error;
      return data as unknown as (Publication & { playlists: { name: string } | null })[];
    },
  });
}

export function usePublish() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      organizationId: string;
      playlistId: string;
      playlistName: string;
      playlistVersion: number;
      targetType: Publication["target_type"];
      targetIds: string[];
      displayIds: string[];
    }) => {
      const { error } = await supabase.from("publications").insert({
        organization_id: input.organizationId,
        playlist_id: input.playlistId,
        playlist_version: input.playlistVersion,
        target_type: input.targetType,
        target_ids: input.targetIds,
        device_count: input.displayIds.length,
      });
      if (error) throw error;

      if (input.displayIds.length) {
        const { error: updErr } = await supabase
          .from("displays")
          .update({ current_playlist_id: input.playlistId, status: "downloading" })
          .in("id", input.displayIds);
        if (updErr) throw updErr;
      }

      await logActivity({
        organizationId: input.organizationId,
        action: "playlist.published",
        entityType: "playlist",
        entityId: input.playlistId,
        summary: `${input.playlistName} published to ${input.displayIds.length} display(s)`,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["publications"] });
      qc.invalidateQueries({ queryKey: ["displays"] });
      qc.invalidateQueries({ queryKey: ["activity"] });
    },
  });
}

/* ------------------------------------------------------------------ */
/* Schedules                                                           */
/* ------------------------------------------------------------------ */

export function useSchedules() {
  return useQuery({
    queryKey: ["schedules"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("schedules")
        .select("*, playlists(name)")
        .is("deleted_at", null)
        .order("start_date", { ascending: false });
      if (error) throw error;
      return data as unknown as (Schedule & { playlists: { name: string } | null })[];
    },
  });
}

export function useSaveSchedule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: TablesInsert<"schedules">) => {
      const { error } = await supabase.from("schedules").insert(payload);
      if (error) throw error;
      await logActivity({
        organizationId: payload.organization_id,
        action: "schedule.created",
        entityType: "schedule",
        summary: `Schedule ${payload.name} created`,
      });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["schedules"] }),
  });
}

export function useToggleSchedule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const { error } = await supabase
        .from("schedules")
        .update({ is_active: isActive })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["schedules"] }),
  });
}

/* ------------------------------------------------------------------ */
/* Broadcasts                                                          */
/* ------------------------------------------------------------------ */

export function useBroadcasts() {
  return useQuery({
    queryKey: ["broadcasts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("broadcasts")
        .select("*")
        .is("deleted_at", null)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Broadcast[];
    },
  });
}

export function useActiveBroadcast() {
  return useQuery({
    queryKey: ["broadcast-active"],
    queryFn: async () => {
      const nowIso = new Date().toISOString();
      const { data, error } = await supabase
        .from("broadcasts")
        .select("*")
        .eq("is_active", true)
        .is("deleted_at", null)
        .lte("starts_at", nowIso)
        .or(`expires_at.is.null,expires_at.gt.${nowIso}`)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data as Broadcast | null;
    },
    refetchInterval: 20_000,
  });
}

export function useSendBroadcast() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: TablesInsert<"broadcasts">) => {
      const { data, error } = await supabase
        .from("broadcasts")
        .insert(payload)
        .select("id")
        .single();
      if (error) throw error;
      await logActivity({
        organizationId: payload.organization_id,
        action: "broadcast.sent",
        entityType: "broadcast",
        entityId: data.id,
        summary: `${payload.broadcast_type ?? "information"} broadcast "${payload.title}" pushed live`,
      });
      return data.id;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["broadcasts"] });
      qc.invalidateQueries({ queryKey: ["broadcast-active"] });
      qc.invalidateQueries({ queryKey: ["activity"] });
    },
  });
}

export function useStopBroadcast() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("broadcasts")
        .update({ is_active: false, expires_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["broadcasts"] });
      qc.invalidateQueries({ queryKey: ["broadcast-active"] });
    },
  });
}

/* ------------------------------------------------------------------ */
/* Activity                                                            */
/* ------------------------------------------------------------------ */

export function useActivity(limit = 100) {
  return useQuery({
    queryKey: ["activity", limit],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("activity_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(limit);
      if (error) throw error;
      return data as ActivityLog[];
    },
  });
}

export function useTeam() {
  return useQuery({
    queryKey: ["team"],
    queryFn: async () => {
      const [{ data: profiles, error }, { data: roles }] = await Promise.all([
        supabase.from("profiles").select("*").is("deleted_at", null).order("created_at"),
        supabase.from("user_roles").select("user_id, role"),
      ]);
      if (error) throw error;
      return (profiles ?? []).map((p) => ({
        ...p,
        roles: (roles ?? []).filter((r) => r.user_id === p.id).map((r) => r.role),
      }));
    },
  });
}

export function useSetUserRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      userId,
      role,
    }: {
      userId: string;
      role: "admin" | "manager" | "viewer";
    }) => {
      const { error: delErr } = await supabase.from("user_roles").delete().eq("user_id", userId);
      if (delErr) throw delErr;
      const { error } = await supabase.from("user_roles").insert({ user_id: userId, role });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["team"] }),
  });
}

/* ------------------------------------------------------------------ */
/* Realtime                                                            */
/* ------------------------------------------------------------------ */

export function useRealtimeSignage() {
  const qc = useQueryClient();
  useEffect(() => {
    const channel = supabase
      .channel("signage-console")
      .on("postgres_changes", { event: "*", schema: "public", table: "displays" }, () => {
        qc.invalidateQueries({ queryKey: ["displays"] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "broadcasts" }, () => {
        qc.invalidateQueries({ queryKey: ["broadcasts"] });
        qc.invalidateQueries({ queryKey: ["broadcast-active"] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "publications" }, () => {
        qc.invalidateQueries({ queryKey: ["publications"] });
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [qc]);
}
