import { createFileRoute, Link, Outlet, redirect } from "@tanstack/react-router";
import { LayoutDashboard, Package, ReceiptText } from "lucide-react";

import { checkIsAdmin } from "@/hooks/use-auth";

// UI gate only; the database's row-level security enforces admin access to the data itself.
export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: async ({ context }) => {
    const isAdmin = await checkIsAdmin(context.userId);
    if (!isAdmin) {
      throw redirect({ to: "/akses-ditolak" });
    }
  },
  head: () => ({ meta: [{ title: "Dashboard Admin — CINTA COMPUTER" }, { name: "robots", content: "noindex" }] }),
  component: AdminLayout,
});

function AdminLayout() {
  const tab = "inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground";
  const active = "bg-primary text-primary-foreground hover:text-primary-foreground";
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-bold">Dashboard Admin</h1>
      <nav className="mt-4 flex flex-wrap gap-2 border-b pb-3">
        <Link to="/admin" className={tab} activeProps={{ className: active }} activeOptions={{ exact: true }}>
          <LayoutDashboard className="h-4 w-4" /> Ringkasan
        </Link>
        <Link to="/admin/produk" className={tab} activeProps={{ className: active }}>
          <Package className="h-4 w-4" /> Produk
        </Link>
        <Link to="/admin/pesanan" className={tab} activeProps={{ className: active }}>
          <ReceiptText className="h-4 w-4" /> Pesanan
        </Link>
      </nav>
      <div className="mt-6">
        <Outlet />
      </div>
    </div>
  );
}
