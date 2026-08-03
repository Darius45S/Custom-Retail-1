import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Users as UsersIcon } from "lucide-react";

import { PageHeader } from "@/components/console/page-header";
import { EmptyState } from "@/components/console/empty-state";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatRelative, initials } from "@/lib/format";
import { useSetUserRole, useTeam } from "@/data/signage";
import { useSession, type Role } from "@/lib/use-session";

export const Route = createFileRoute("/_authenticated/users")({
  head: () => ({
    meta: [
      { title: "Users — SignalGrid" },
      { name: "description", content: "Team members and their access level." },
    ],
  }),
  component: UsersPage,
});

const ROLE_TONE: Record<Role, string> = {
  admin: "border-primary/30 bg-primary/12 text-primary",
  manager: "border-info/25 bg-info/12 text-info",
  viewer: "text-muted-foreground",
};

function UsersPage() {
  const { data: team, isLoading } = useTeam();
  const setUserRole = useSetUserRole();
  const session = useSession();
  const isAdmin = session.can("admin");

  async function handleRoleChange(userId: string, role: Role) {
    try {
      await setUserRole.mutateAsync({ userId, role });
      toast.success("Role updated.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update role.");
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader title="Users" description="Team members with access to this console." />

      <div className="panel overflow-hidden">
        {isLoading ? (
          <div className="space-y-2 p-5">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : !team || team.length === 0 ? (
          <EmptyState
            icon={UsersIcon}
            title="No team members"
            description="Invite teammates to collaborate on your signage estate."
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Member</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Last seen</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {team.map((member) => {
                const primaryRole = (member.roles[0] as Role | undefined) ?? "viewer";
                return (
                  <TableRow key={member.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="size-8">
                          <AvatarFallback className="bg-primary/15 text-xs font-semibold text-primary">
                            {initials(member.full_name ?? member.email)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-medium">{member.full_name ?? "Unnamed"}</p>
                          <p className="text-xs text-muted-foreground">{member.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      {isAdmin ? (
                        <Select
                          value={primaryRole}
                          onValueChange={(v: Role) => handleRoleChange(member.id, v)}
                        >
                          <SelectTrigger className="w-32">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="admin">Admin</SelectItem>
                            <SelectItem value="manager">Manager</SelectItem>
                            <SelectItem value="viewer">Viewer</SelectItem>
                          </SelectContent>
                        </Select>
                      ) : (
                        <Badge variant="outline" className={ROLE_TONE[primaryRole]}>
                          {primaryRole}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatRelative(member.last_seen_at)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
