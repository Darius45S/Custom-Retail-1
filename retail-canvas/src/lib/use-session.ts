import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { User } from "@supabase/supabase-js";

export type Role = "admin" | "manager" | "viewer";

export interface SessionState {
  loading: boolean;
  user: User | null;
  profile: { id: string; full_name: string | null; email: string | null; organization_id: string | null } | null;
  roles: Role[];
}

const ROLE_RANK: Record<Role, number> = { viewer: 0, manager: 1, admin: 2 };

export function useSession(): SessionState & { can: (min: Role) => boolean } {
  const [state, setState] = useState<SessionState>({
    loading: true,
    user: null,
    profile: null,
    roles: [],
  });

  useEffect(() => {
    let active = true;

    async function hydrate(user: User | null) {
      if (!user) {
        if (active) setState({ loading: false, user: null, profile: null, roles: [] });
        return;
      }
      const [{ data: profile }, { data: roles }] = await Promise.all([
        supabase
          .from("profiles")
          .select("id, full_name, email, organization_id")
          .eq("id", user.id)
          .maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", user.id),
      ]);
      if (!active) return;
      setState({
        loading: false,
        user,
        profile: profile ?? null,
        roles: (roles ?? []).map((r) => r.role as Role),
      });
    }

    supabase.auth.getUser().then(({ data }) => hydrate(data.user ?? null));

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") {
        hydrate(session?.user ?? null);
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const highest = state.roles.reduce((acc, r) => Math.max(acc, ROLE_RANK[r] ?? 0), -1);

  return {
    ...state,
    can: (min: Role) => highest >= ROLE_RANK[min],
  };
}
