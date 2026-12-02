import { useEffect } from "react";
import { useRouterState } from "@tanstack/react-router";

import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

export function VisitTracker(): null {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { user, isAdmin, loading } = useAuth();
  useEffect(() => {
    if (loading || isAdmin || pathname.startsWith("/admin")) {
      return;
    }
    try {
      const stored = sessionStorage.getItem("store-visitor");
      const visitor = stored ?? crypto.randomUUID();
      sessionStorage.setItem("store-visitor", visitor);
      void supabase.rpc("record_store_visit", { _visitor_id: visitor }).then(() => null);
    } catch {
      // Storage-disabled browsers are not counted; shopping remains available.
    }
  }, [pathname, user?.id, isAdmin, loading]);
  return null;
}