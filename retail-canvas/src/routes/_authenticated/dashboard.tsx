import { createFileRoute, Link } from "@tanstack/react-router";
import {
  MonitorPlay,
  WifiOff,
  AlertTriangle,
  Store,
  Activity,
  Megaphone,
  ListVideo,
  ArrowUpRight,
} from "lucide-react";

import { PageHeader } from "@/components/console/page-header";
import { StatCard } from "@/components/console/stat-card";
import { StatusBadge } from "@/components/console/status-badge";
import { EmptyState } from "@/components/console/empty-state";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { formatRelative, percent } from "@/lib/format";
import {
  ONLINE_STATUSES,
  useActivity,
  useActiveBroadcast,
  useDisplays,
  usePublications,
  useRealtimeSignage,
  useShops,
} from "@/data/signage";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — SignalGrid" },
      {
        name: "description",
        content: "Live health and activity across every display in your retail estate.",
      },
      { property: "og:title", content: "Dashboard — SignalGrid" },
      {
        property: "og:description",
        content: "Live signage fleet health, publishing activity and broadcast status.",
      },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  useRealtimeSignage();
  const { data: displays, isLoading } = useDisplays();
  const { data: shops } = useShops();
  const { data: activity } = useActivity(8);
  const { data: publications } = usePublications();
  const { data: broadcast } = useActiveBroadcast();

  const all = displays ?? [];
  const online = all.filter((d) => ONLINE_STATUSES.includes(d.status)).length;
  const offline = all.filter((d) => d.status === "offline").length;
  const errored = all.filter((d) => d.status === "error" || d.status === "needs_attention").length;
  const health = percent(online, all.length);

  const attention = all
    .filter((d) => d.status === "offline" || d.status === "error" || d.status === "needs_attention")
    .slice(0, 6);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        title="Operations dashboard"
        description="Real-time health of every screen across your retail estate."
        actions={
          <>
            <Button asChild variant="outline">
              <Link to="/broadcast">
                <Megaphone className="size-4" /> Broadcast
              </Link>
            </Button>
            <Button asChild>
              <Link to="/playlists">
                <ListVideo className="size-4" /> Publish content
              </Link>
            </Button>
          </>
        }
      />

      {broadcast ? (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-destructive/30 bg-destructive/8 px-4 py-3">
          <span className="size-2 shrink-0 rounded-full bg-destructive live-dot" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-destructive">
              Broadcast override active — {broadcast.title}
            </p>
            <p className="truncate text-xs text-muted-foreground">{broadcast.message}</p>
          </div>
          <Button asChild size="sm" variant="outline">
            <Link to="/broadcast">Manage</Link>
          </Button>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Displays online"
          value={`${online}/${all.length}`}
          hint={`${health}% of fleet reporting`}
          icon={MonitorPlay}
          tone="success"
          loading={isLoading}
        />
        <StatCard
          label="Offline"
          value={offline}
          hint="No heartbeat received"
          icon={WifiOff}
          tone={offline ? "warning" : "default"}
          loading={isLoading}
        />
        <StatCard
          label="Needs attention"
          value={errored}
          hint="Playback or sync errors"
          icon={AlertTriangle}
          tone={errored ? "danger" : "default"}
          loading={isLoading}
        />
        <StatCard
          label="Shops"
          value={shops?.length ?? 0}
          hint="Locations under management"
          icon={Store}
          tone="info"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="panel space-y-4 p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold">Fleet health</h2>
              <p className="text-xs text-muted-foreground">
                Share of displays currently reporting in
              </p>
            </div>
            <span className="text-2xl font-semibold tabular-nums">{health}%</span>
          </div>
          <Progress value={health} className="h-2" />

          <div className="pt-2">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Requires attention
              </h3>
              <Link to="/displays" className="text-xs text-primary hover:underline">
                View all displays
              </Link>
            </div>
            {isLoading ? (
              <div className="space-y-2">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : attention.length === 0 ? (
              <div className="rounded-md border border-border bg-surface px-4 py-6 text-center text-sm text-muted-foreground">
                Every display is healthy.
              </div>
            ) : (
              <ul className="divide-y divide-border overflow-hidden rounded-md border border-border">
                {attention.map((d) => (
                  <li key={d.id} className="flex items-center gap-3 bg-surface px-4 py-2.5">
                    <div className="min-w-0 flex-1">
                      <Link
                        to="/displays/$id"
                        params={{ id: d.id }}
                        className="truncate text-sm font-medium hover:underline"
                      >
                        {d.name}
                      </Link>
                      <p className="truncate text-xs text-muted-foreground">
                        {d.shops?.name ?? "Unassigned"} · seen {formatRelative(d.last_heartbeat_at)}
                      </p>
                    </div>
                    <StatusBadge status={d.status} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="panel space-y-4 p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Recent activity</h2>
            <Link to="/logs" className="text-xs text-primary hover:underline">
              <ArrowUpRight className="inline size-3.5" />
            </Link>
          </div>
          {activity && activity.length > 0 ? (
            <ol className="space-y-3">
              {activity.map((a) => (
                <li key={a.id} className="flex gap-3">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" />
                  <div className="min-w-0">
                    <p className="truncate text-sm">{a.summary ?? a.action}</p>
                    <p className="text-xs text-muted-foreground">
                      {a.actor_label ?? "system"} · {formatRelative(a.created_at)}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <EmptyState
              icon={Activity}
              title="No activity yet"
              description="Actions across the console appear here."
            />
          )}
        </div>
      </div>

      <div className="panel p-5">
        <h2 className="mb-3 text-sm font-semibold">Recent publications</h2>
        {publications && publications.length > 0 ? (
          <ul className="divide-y divide-border">
            {publications.slice(0, 5).map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-3 py-2.5">
                <span className="text-sm font-medium">{p.playlists?.name ?? "Playlist"}</span>
                <span className="text-xs text-muted-foreground">
                  v{p.playlist_version} → {p.device_count} display(s) · {p.target_type}
                </span>
                <span className="ml-auto text-xs text-muted-foreground">
                  {formatRelative(p.published_at)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={ListVideo}
            title="Nothing published yet"
            description="Build a playlist and publish it to your screens."
            action={
              <Button asChild size="sm">
                <Link to="/playlists">Go to playlists</Link>
              </Button>
            }
          />
        )}
      </div>
    </div>
  );
}
