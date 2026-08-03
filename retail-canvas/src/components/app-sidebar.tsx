import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Store,
  MonitorPlay,
  Images,
  ListVideo,
  CalendarClock,
  Megaphone,
  ScrollText,
  Users,
  Settings,
  Radio,
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarFooter,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

const GROUPS: { label: string; items: { title: string; url: string; icon: typeof Store }[] }[] = [
  {
    label: "Overview",
    items: [{ title: "Dashboard", url: "/dashboard", icon: LayoutDashboard }],
  },
  {
    label: "Estate",
    items: [
      { title: "Shops", url: "/shops", icon: Store },
      { title: "Displays", url: "/displays", icon: MonitorPlay },
    ],
  },
  {
    label: "Content",
    items: [
      { title: "Media Library", url: "/media", icon: Images },
      { title: "Playlists", url: "/playlists", icon: ListVideo },
      { title: "Scheduler", url: "/scheduler", icon: CalendarClock },
      { title: "Broadcast", url: "/broadcast", icon: Megaphone },
    ],
  },
  {
    label: "Operations",
    items: [
      { title: "Activity Logs", url: "/logs", icon: ScrollText },
      { title: "Users", url: "/users", icon: Users },
      { title: "Settings", url: "/settings", icon: Settings },
    ],
  },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const pathname = useRouterState({ select: (r) => r.location.pathname });

  return (
    <Sidebar collapsible="icon" className="border-sidebar-border">
      <SidebarHeader className="border-b border-sidebar-border px-3 py-4">
        <Link to="/dashboard" className="flex items-center gap-2.5">
          <span className="brand-gradient flex size-8 shrink-0 items-center justify-center rounded-lg text-primary-foreground">
            <Radio className="size-4" />
          </span>
          {!collapsed && (
            <span className="flex flex-col leading-tight">
              <span className="text-sm font-semibold text-sidebar-accent-foreground">SignalGrid</span>
              <span className="text-[11px] text-sidebar-foreground/70">Signage Control</span>
            </span>
          )}
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-1.5 py-2">
        {GROUPS.map((group) => (
          <SidebarGroup key={group.label}>
            {!collapsed && (
              <SidebarGroupLabel className="text-[10px] tracking-[0.12em] text-sidebar-foreground/50 uppercase">
                {group.label}
              </SidebarGroupLabel>
            )}
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
                  const active = pathname === item.url || pathname.startsWith(`${item.url}/`);
                  return (
                    <SidebarMenuItem key={item.url}>
                      <SidebarMenuButton asChild isActive={active} tooltip={item.title}>
                        <Link
                          to={item.url}
                          className={cn(
                            "flex items-center gap-2.5 rounded-md text-sm",
                            active && "font-medium",
                          )}
                        >
                          <item.icon className="size-4 shrink-0" />
                          {!collapsed && <span>{item.title}</span>}
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border p-3">
        {!collapsed && (
          <p className="text-[11px] leading-relaxed text-sidebar-foreground/60">
            Player endpoint
            <br />
            <Link to="/player" className="font-mono text-sidebar-primary hover:underline">
              /player
            </Link>
          </p>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
