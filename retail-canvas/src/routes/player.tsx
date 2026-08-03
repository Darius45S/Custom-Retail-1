import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Radio, WifiOff } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import {
  signedMediaUrl,
  type Broadcast,
  type Display,
  type MediaAsset,
  type Playlist,
  type PlaylistItem,
} from "@/data/signage";

export const Route = createFileRoute("/player")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "SignalGrid Player" },
      {
        name: "description",
        content: "TV player endpoint — pair a display and play its assigned content.",
      },
    ],
  }),
  component: PlayerApp,
});

const STORAGE_KEY = "signalgrid.player_device_id";
const HEARTBEAT_MS = 30_000;

type PlaylistItemRow = PlaylistItem & { media_assets: MediaAsset };

function usePairedDeviceId() {
  const [deviceId, setDeviceId] = useState<string | null>(null);
  useEffect(() => {
    setDeviceId(window.localStorage.getItem(STORAGE_KEY));
  }, []);
  const pair = (id: string) => {
    window.localStorage.setItem(STORAGE_KEY, id);
    setDeviceId(id);
  };
  const unpair = () => {
    window.localStorage.removeItem(STORAGE_KEY);
    setDeviceId(null);
  };
  return { deviceId, pair, unpair };
}

function PlayerApp() {
  const { deviceId, pair, unpair } = usePairedDeviceId();
  if (deviceId === null) {
    // Distinguish "not checked yet" (null on first render, then either a string or explicit empty)
  }
  return deviceId ? (
    <PlayerScreen deviceId={deviceId} onUnpair={unpair} />
  ) : (
    <ActivationScreen onPaired={pair} />
  );
}

function ActivationScreen({ onPaired }: { onPaired: (id: string) => void }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleActivate(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const { data, error: fetchErr } = await supabase
        .from("displays")
        .select("id, activated_at, deleted_at")
        .eq("activation_code", code.trim().toUpperCase())
        .is("deleted_at", null)
        .maybeSingle();
      if (fetchErr) throw fetchErr;
      if (!data) {
        setError("Activation code not found. Ask an admin to register this display.");
        return;
      }
      const { error: updErr } = await supabase
        .from("displays")
        .update({
          activated_at: data.activated_at ?? new Date().toISOString(),
          status: "online",
          last_online_at: new Date().toISOString(),
          last_heartbeat_at: new Date().toISOString(),
        })
        .eq("id", data.id);
      if (updErr) throw updErr;
      onPaired(data.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not activate this display.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-black px-6 text-white">
      <span className="brand-gradient mb-6 flex size-14 items-center justify-center rounded-2xl">
        <Radio className="size-6" />
      </span>
      <h1 className="text-2xl font-semibold">Pair this display</h1>
      <p className="mt-2 max-w-sm text-center text-sm text-white/60">
        Register this device from the console under Displays, then enter its activation code below.
      </p>
      <form onSubmit={handleActivate} className="mt-8 flex w-full max-w-xs flex-col gap-3">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="ACTIVATION CODE"
          autoFocus
          className="rounded-lg border border-white/15 bg-white/5 px-4 py-3 text-center font-mono text-lg tracking-[0.3em] text-white uppercase placeholder:text-white/30 focus:border-white/40 focus:outline-none"
        />
        {error && <p className="text-center text-sm text-red-400">{error}</p>}
        <button
          type="submit"
          disabled={busy}
          className="rounded-lg bg-white px-4 py-3 text-sm font-semibold text-black transition-opacity disabled:opacity-50"
        >
          {busy ? "Pairing…" : "Pair display"}
        </button>
      </form>
    </div>
  );
}

function displayTargeted(display: Display, broadcast: Broadcast): boolean {
  if (broadcast.target_type === "organization") return true;
  if (broadcast.target_type === "display") return broadcast.target_ids.includes(display.id);
  if (broadcast.target_type === "shop")
    return Boolean(display.shop_id) && broadcast.target_ids.includes(display.shop_id!);
  return false;
}

function PlayerScreen({ deviceId, onUnpair }: { deviceId: string; onUnpair: () => void }) {
  const qc = useQueryClient();
  const [index, setIndex] = useState(0);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const displayQuery = useQuery({
    queryKey: ["player-display", deviceId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("displays")
        .select("*")
        .eq("id", deviceId)
        .maybeSingle();
      if (error) throw error;
      return data as Display | null;
    },
    refetchInterval: 20_000,
  });

  const playlistId = displayQuery.data?.current_playlist_id ?? null;

  const playlistQuery = useQuery({
    queryKey: ["player-playlist", playlistId],
    queryFn: async () => {
      const [{ data: playlist, error: e1 }, { data: items, error: e2 }] = await Promise.all([
        supabase.from("playlists").select("*").eq("id", playlistId!).maybeSingle(),
        supabase
          .from("playlist_items")
          .select("*, media_assets(*)")
          .eq("playlist_id", playlistId!)
          .order("position"),
      ]);
      if (e1) throw e1;
      if (e2) throw e2;
      return {
        playlist: playlist as Playlist | null,
        items: (items ?? []) as unknown as PlaylistItemRow[],
      };
    },
    enabled: Boolean(playlistId),
    refetchInterval: 30_000,
  });

  const broadcastQuery = useQuery({
    queryKey: ["player-broadcast"],
    queryFn: async () => {
      const nowIso = new Date().toISOString();
      const { data, error } = await supabase
        .from("broadcasts")
        .select("*")
        .eq("is_active", true)
        .is("deleted_at", null)
        .lte("starts_at", nowIso)
        .or(`expires_at.is.null,expires_at.gt.${nowIso}`)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Broadcast[];
    },
    refetchInterval: 15_000,
  });

  const items = playlistQuery.data?.items ?? [];
  const current = items.length > 0 ? items[index % items.length] : undefined;

  const activeBroadcast = useMemo(() => {
    if (!displayQuery.data) return null;
    return (broadcastQuery.data ?? []).find((b) => displayTargeted(displayQuery.data!, b)) ?? null;
  }, [broadcastQuery.data, displayQuery.data]);

  // Resolve a signed URL for the current item's media.
  useEffect(() => {
    if (!current) return;
    if (urls[current.media_id]) return;
    let active = true;
    signedMediaUrl(current.media_assets.storage_path).then((url) => {
      if (active && url) setUrls((prev) => ({ ...prev, [current.media_id]: url }));
    });
    return () => {
      active = false;
    };
  }, [current, urls]);

  // Advance playback.
  useEffect(() => {
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    if (!current || activeBroadcast) return;
    const seconds =
      current.duration_seconds ?? playlistQuery.data?.playlist?.default_duration_seconds ?? 8;
    if (current.media_assets.media_type === "video") return; // advances on video `onEnded`
    advanceTimer.current = setTimeout(() => setIndex((i) => i + 1), seconds * 1000);
    return () => {
      if (advanceTimer.current) clearTimeout(advanceTimer.current);
    };
  }, [current, activeBroadcast, playlistQuery.data?.playlist?.default_duration_seconds]);

  // Heartbeat loop.
  useEffect(() => {
    if (!displayQuery.data) return;
    const send = async () => {
      const payload = {
        display_id: deviceId,
        status: activeBroadcast
          ? "playing"
          : items.length > 0
            ? ("playing" as const)
            : ("idle" as const),
        current_media_title: current?.media_assets.title ?? null,
        playlist_id: playlistId,
        payload: {},
      };
      await supabase.from("device_heartbeats").insert(payload);
      await supabase
        .from("displays")
        .update({
          status: payload.status,
          current_media_title: payload.current_media_title,
          last_heartbeat_at: new Date().toISOString(),
          last_online_at: new Date().toISOString(),
        })
        .eq("id", deviceId);
      qc.invalidateQueries({ queryKey: ["player-display", deviceId] });
    };
    send();
    const id = setInterval(send, HEARTBEAT_MS);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deviceId, displayQuery.data?.id]);

  if (displayQuery.isLoading) {
    return <BlackScreen message="Loading display…" />;
  }

  if (!displayQuery.data) {
    return (
      <BlackScreen
        message="Display not found. It may have been removed from the console."
        icon={<WifiOff className="size-6" />}
        unpair={onUnpair}
      />
    );
  }

  if (activeBroadcast) {
    return <BroadcastOverlay broadcast={activeBroadcast} />;
  }

  if (!playlistId) {
    return <BlackScreen message="No playlist assigned yet. Publish one from the console." />;
  }

  if (!current) {
    return <BlackScreen message="This playlist has no media items." />;
  }

  const url = urls[current.media_id];

  return (
    <div className="fixed inset-0 flex items-center justify-center overflow-hidden bg-black">
      {!url ? (
        <span className="text-sm text-white/40">Loading media…</span>
      ) : current.media_assets.media_type === "video" ? (
        <video
          key={current.id}
          src={url}
          autoPlay
          muted
          className="h-full w-full object-contain"
          onEnded={() => setIndex((i) => i + 1)}
        />
      ) : (
        <img
          key={current.id}
          src={url}
          alt={current.media_assets.title}
          className="h-full w-full object-contain"
        />
      )}
      <button
        onClick={onUnpair}
        className="absolute bottom-3 left-3 rounded bg-white/5 px-2 py-1 text-[10px] text-white/20 opacity-0 transition-opacity hover:opacity-100"
      >
        Unpair
      </button>
    </div>
  );
}

function BroadcastOverlay({ broadcast }: { broadcast: Broadcast }) {
  const toneBg: Record<Broadcast["broadcast_type"], string> = {
    emergency: "#7f1d1d",
    warning: "#78350f",
    success: "#14532d",
    promotion: "#4c1d95",
    information: "#1e293b",
  };
  return (
    <div
      className="fixed inset-0 flex flex-col items-center justify-center px-12 text-center"
      style={{
        background: broadcast.background_color || toneBg[broadcast.broadcast_type],
        color: broadcast.text_color || "#fff",
      }}
    >
      <h1 className="font-bold" style={{ fontSize: `${broadcast.font_size || 64}px` }}>
        {broadcast.title}
      </h1>
      <p className={"mt-6 max-w-4xl text-2xl " + (broadcast.scrolling ? "animate-pulse" : "")}>
        {broadcast.message}
      </p>
    </div>
  );
}

function BlackScreen({
  message,
  icon,
  unpair,
}: {
  message: string;
  icon?: React.ReactNode;
  unpair?: () => void;
}) {
  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center gap-3 bg-black text-white/50">
      {icon}
      <p className="max-w-sm text-center text-sm">{message}</p>
      {unpair && (
        <button onClick={unpair} className="mt-2 text-xs text-white/30 underline">
          Unpair this device
        </button>
      )}
    </div>
  );
}
