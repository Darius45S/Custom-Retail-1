import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Moon, Sun, Search, LogOut, Bell, PanelLeft } from "lucide-react";

import { SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useTheme } from "@/lib/theme";
import { initials } from "@/lib/format";
import { useDisplays, useMedia, usePlaylists, useShops, useActiveBroadcast } from "@/data/signage";
import type { SessionState } from "@/lib/use-session";

export function ConsoleTopbar({ session }: { session: SessionState }) {
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const { data: shops } = useShops();
  const { data: displays } = useDisplays();
  const { data: media } = useMedia();
  const { data: playlists } = usePlaylists();
  const { data: broadcast } = useActiveBroadcast();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const results = useMemo(
    () => ({
      displays: (displays ?? []).slice(0, 40),
      shops: shops ?? [],
      playlists: playlists ?? [],
      media: (media ?? []).slice(0, 40),
    }),
    [displays, shops, playlists, media],
  );

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const name = session.profile?.full_name ?? session.user?.email ?? "Account";

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-background/85 px-3 backdrop-blur-md sm:px-4">
      <SidebarTrigger className="text-muted-foreground">
        <PanelLeft className="size-4" />
      </SidebarTrigger>

      <button
        onClick={() => setOpen(true)}
        className="group flex h-9 flex-1 items-center gap-2 rounded-md border border-border bg-surface px-3 text-sm text-muted-foreground transition-colors hover:border-border-strong sm:max-w-md"
      >
        <Search className="size-4" />
        <span className="truncate">Search displays, shops, playlists, media…</span>
        <kbd className="ml-auto hidden rounded border border-border px-1.5 py-0.5 font-mono text-[10px] sm:inline">
          ⌘K
        </kbd>
      </button>

      <div className="ml-auto flex items-center gap-1.5">
        {broadcast ? (
          <Badge variant="outline" className="hidden border-destructive/30 bg-destructive/10 text-destructive md:inline-flex">
            <span className="mr-1.5 size-1.5 rounded-full bg-destructive live-dot" />
            Broadcast live
          </Badge>
        ) : null}

        <Button variant="ghost" size="icon" onClick={toggle} aria-label="Toggle theme">
          {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
        </Button>

        <Button variant="ghost" size="icon" onClick={() => navigate({ to: "/logs" })} aria-label="Notifications">
          <Bell className="size-4" />
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-9 gap-2 px-2">
              <Avatar className="size-6">
                <AvatarFallback className="bg-primary/15 text-[10px] font-semibold text-primary">
                  {initials(name)}
                </AvatarFallback>
              </Avatar>
              <span className="hidden max-w-32 truncate text-sm md:inline">{name}</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="space-y-0.5">
              <p className="truncate text-sm">{name}</p>
              <p className="truncate text-xs font-normal text-muted-foreground">
                {session.roles.join(", ") || "no role"}
              </p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => navigate({ to: "/settings" })}>Settings</DropdownMenuItem>
            <DropdownMenuItem onSelect={signOut} className="text-destructive focus:text-destructive">
              <LogOut className="size-4" /> Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder="Search the estate…" />
        <CommandList>
          <CommandEmpty>No matches found.</CommandEmpty>
          <CommandGroup heading="Displays">
            {results.displays.map((d) => (
              <CommandItem
                key={d.id}
                value={`${d.name} ${d.device_code}`}
                onSelect={() => {
                  setOpen(false);
                  navigate({ to: "/displays/$id", params: { id: d.id } });
                }}
              >
                {d.name}
                <span className="ml-auto font-mono text-xs text-muted-foreground">{d.device_code}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Shops">
            {results.shops.map((s) => (
              <CommandItem
                key={s.id}
                value={`${s.name} ${s.code}`}
                onSelect={() => {
                  setOpen(false);
                  navigate({ to: "/shops" });
                }}
              >
                {s.name}
                <span className="ml-auto font-mono text-xs text-muted-foreground">{s.code}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Playlists">
            {results.playlists.map((p) => (
              <CommandItem
                key={p.id}
                value={p.name}
                onSelect={() => {
                  setOpen(false);
                  navigate({ to: "/playlists/$id", params: { id: p.id } });
                }}
              >
                {p.name}
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Media">
            {results.media.map((m) => (
              <CommandItem
                key={m.id}
                value={m.title}
                onSelect={() => {
                  setOpen(false);
                  navigate({ to: "/media" });
                }}
              >
                {m.title}
                <span className="ml-auto text-xs text-muted-foreground">{m.media_type}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </header>
  );
}
