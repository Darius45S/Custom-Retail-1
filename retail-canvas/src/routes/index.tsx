import { createFileRoute, Link } from "@tanstack/react-router";
import { MonitorPlay, Radio, ShieldCheck, Zap, WifiOff, Megaphone, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SignalGrid — Digital Signage Control for Retail Chains" },
      {
        name: "description",
        content:
          "Control every supermarket display from one console: media, playlists, scheduling, instant publishing and emergency broadcast at any scale.",
      },
      { property: "og:title", content: "SignalGrid — Digital Signage Control for Retail Chains" },
      {
        property: "og:description",
        content:
          "Centralized, event-driven signage management for hundreds or thousands of in-store screens.",
      },
    ],
  }),
  component: Landing,
});

const FEATURES = [
  {
    icon: Zap,
    title: "Instant publishing",
    body: "Event-driven delivery pushes a new playlist to every targeted screen in under a second — no polling loops.",
  },
  {
    icon: WifiOff,
    title: "Offline-first playback",
    body: "Players cache verified media locally and keep playing through network loss, then sync only the diff.",
  },
  {
    icon: Megaphone,
    title: "Emergency broadcast",
    body: "Override every screen in the chain instantly, then resume the original playlist automatically on expiry.",
  },
  {
    icon: ShieldCheck,
    title: "Role-based control",
    body: "Administrator, manager and viewer roles with row-level security and a full audit trail on every action.",
  },
];

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-2.5">
          <span className="brand-gradient flex size-9 items-center justify-center rounded-lg text-primary-foreground">
            <Radio className="size-4.5" />
          </span>
          <span className="text-base font-semibold tracking-tight">SignalGrid</span>
        </div>
        <Button asChild size="sm">
          <Link to="/auth">
            Open console <ArrowRight className="size-4" />
          </Link>
        </Button>
      </header>

      <main>
        <section className="relative mx-auto max-w-6xl overflow-hidden px-6 pt-14 pb-20">
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-96 opacity-70"
            style={{ background: "var(--gradient-panel)" }}
          />
          <div className="relative max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs text-muted-foreground">
              <span className="size-1.5 rounded-full bg-success live-dot" />
              Built for 100 → 5,000 displays
            </span>
            <h1 className="mt-6 text-4xl leading-[1.08] font-semibold tracking-tight sm:text-5xl">
              Every screen in every store,{" "}
              <span className="text-gradient-brand">controlled from one console.</span>
            </h1>
            <p className="mt-5 text-base text-muted-foreground sm:text-lg">
              SignalGrid is a centralized digital signage platform for supermarket chains. Upload media,
              build playlists, schedule campaigns and push emergency messages to thousands of in-store
              displays — remotely, instantly, and reliably.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link to="/auth">Get started</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/player">
                  <MonitorPlay className="size-4" /> TV player
                </Link>
              </Button>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 pb-24">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f) => (
              <div key={f.title} className="panel p-5">
                <span className="flex size-9 items-center justify-center rounded-lg bg-primary/12 text-primary">
                  <f.icon className="size-4.5" />
                </span>
                <h2 className="mt-4 text-sm font-semibold">{f.title}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{f.body}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-8">
        <p className="mx-auto max-w-6xl px-6 text-xs text-muted-foreground">
          SignalGrid — enterprise signage management.
        </p>
      </footer>
    </div>
  );
}
