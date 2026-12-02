import { createFileRoute, Link, Outlet, redirect } from "@tanstack/react-router";
import { ChartNoAxesCombined, LayoutDashboard, Package, ReceiptText, Sparkles } from "lucide-react";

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
  const tab = "inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-muted-foreground transition hover:bg-secondary hover:text-primary";
  const active = "bg-primary text-primary-foreground shadow-sm hover:bg-primary hover:text-primary-foreground";
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="bg-hero relative isolate overflow-hidden rounded-[2rem] p-6 text-primary-foreground shadow-soft sm:p-8">
        <div className="bg-dots absolute inset-0 -z-10 opacity-35" />
        <p className="inline-flex items-center gap-2 rounded-full bg-primary-foreground/10 px-3 py-1.5 text-xs font-bold">
          <Sparkles className="h-4 w-4 text-accent" /> Pusat Kendali
        </p>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Dashboard Admin</h1>
        <p className="mt-2 text-sm text-primary-foreground/75">Pantau pesanan, produk, dan performa toko dalam satu tempat.</p>
      </div>
      <nav className="mt-5 flex flex-wrap gap-2 rounded-2xl border bg-card p-2 shadow-soft" aria-label="Menu admin">
        <Link to="/admin" className={tab} activeProps={{ className: active }} activeOptions={{ exact: true }}>
          <LayoutDashboard className="h-4 w-4" /> Ringkasan
        </Link>
        <Link to="/admin/produk" className={tab} activeProps={{ className: active }}>
          <Package className="h-4 w-4" /> Produk
        </Link>
        <Link to="/admin/analitik" search={{ days: 30, period: "day" }} className={tab} activeProps={{ className: active }}>
          <ChartNoAxesCombined className="h-4 w-4" /> Analitik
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
