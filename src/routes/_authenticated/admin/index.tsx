import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, Download, Package, ReceiptText, Users, Wallet } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { StatusBadge } from "@/components/shop/StatusBadge";
import { Button } from "@/components/ui/button";
import { allOrdersQuery, productsQuery, profilesQuery } from "@/lib/queries";
import { ORDER_STATUSES, formatDate, formatRupiah, statusLabel } from "@/lib/shop";

const allProducts = productsQuery({ q: "", category: "", sort: "" });

export const Route = createFileRoute("/_authenticated/admin/")({
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(allOrdersQuery()),
      context.queryClient.ensureQueryData(allProducts),
      context.queryClient.ensureQueryData(profilesQuery()),
    ]);
  },
  head: () => ({ meta: [
    { title: "Ringkasan Admin — CINTA COMPUTER" },
    { name: "description", content: "Ringkasan produk, pengguna, stok, dan penjualan CINTA COMPUTER." },
    { property: "og:title", content: "Ringkasan Admin — CINTA COMPUTER" },
    { property: "og:description", content: "Ringkasan produk, pengguna, stok, dan penjualan CINTA COMPUTER." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: AdminSummary,
});

function csvCell(value: string | number): string {
  return `"${String(value).replaceAll('"', '""')}"`;
}

function AdminSummary() {
  const { data: orders } = useSuspenseQuery(allOrdersQuery());
  const { data: products } = useSuspenseQuery(allProducts);
  const { data: profiles } = useSuspenseQuery(profilesQuery());

  const paid = orders.filter((o) => o.status !== "dibatalkan" && o.status !== "menunggu_pembayaran");
  const revenue = paid.reduce((s, o) => s + o.total, 0);
  const lowStock = products.filter((p) => p.stock <= 5);
  const byStatus = ORDER_STATUSES.map((s) => ({
    status: s.label,
    jumlah: orders.filter((o) => o.status === s.value).length,
  }));

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return d.toISOString().slice(0, 10);
  });
  const daily = days.map((day) => ({
    hari: new Date(day).toLocaleDateString("id-ID", { weekday: "short", day: "numeric" }),
    penjualan: orders.filter((o) => o.status !== "dibatalkan" && o.created_at.slice(0, 10) === day).reduce((s, o) => s + o.total, 0),
  }));

  const exportCsv = (): void => {
    const header = ["Invoice", "Tanggal", "Penerima", "Status", "Subtotal", "Diskon", "Ongkir", "Total"];
    const rows = orders.map((o) =>
      [o.invoice_number, o.created_at, o.recipient_name, statusLabel(o.status), o.subtotal, o.discount, o.shipping_cost, o.total]
        .map((cell) => csvCell(cell))
        .join(","),
    );
    const blob = new Blob([[header.map((cell) => csvCell(cell)).join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `laporan-pesanan-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const stats = [
    { icon: Wallet, label: "Pendapatan (dibayar)", value: formatRupiah(revenue) },
    { icon: ReceiptText, label: "Total pesanan", value: String(orders.length) },
    { icon: Package, label: "Produk", value: String(products.length) },
    { icon: Users, label: "Pengguna", value: String(profiles.length) },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Ringkasan toko</h2>
        <Button variant="outline" onClick={exportCsv} disabled={orders.length === 0}>
          <Download className="h-4 w-4" /> Ekspor Laporan (CSV)
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border bg-card p-5 shadow-soft">
            <s.icon className="h-5 w-5 text-accent" />
            <p className="mt-3 text-sm text-muted-foreground">{s.label}</p>
            <p className="font-display text-xl font-bold sm:text-2xl">{s.value}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border bg-card p-5 shadow-soft">
          <p className="font-medium">Penjualan 7 hari terakhir</p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={daily}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="hari" fontSize={12} />
                <YAxis fontSize={11} tickFormatter={(v: number) => `${Math.round(v / 1000)}rb`} />
                <Tooltip formatter={(v: number) => formatRupiah(v)} />
                <Bar dataKey="penjualan" fill="var(--chart-1)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="rounded-2xl border bg-card p-5 shadow-soft">
          <p className="font-medium">Pesanan per status</p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byStatus} layout="vertical" margin={{ left: 40 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis type="number" allowDecimals={false} fontSize={12} />
                <YAxis type="category" dataKey="status" fontSize={11} width={110} />
                <Tooltip />
                <Bar dataKey="jumlah" fill="var(--chart-2)" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border bg-card p-5 shadow-soft">
          <p className="font-medium">Pesanan terbaru</p>
          <ul className="mt-3 divide-y text-sm">
            {orders.slice(0, 5).map((o) => (
              <li key={o.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 py-2">
                <div className="min-w-0">
                  <p className="truncate font-mono">{o.invoice_number}</p>
                  <p className="text-xs text-muted-foreground">{formatDate(o.created_at)}</p>
                </div>
                <StatusBadge status={o.status} />
              </li>
            ))}
            {orders.length === 0 && <li className="py-2 text-muted-foreground">Belum ada pesanan.</li>}
          </ul>
        </div>
        <div className="rounded-2xl border bg-card p-5 shadow-soft">
          <p className="flex items-center gap-2 font-medium">
            <AlertTriangle className="h-4 w-4 text-warning-foreground" /> Stok menipis (≤ 5)
          </p>
          <ul className="mt-3 divide-y text-sm">
            {lowStock.map((p) => (
              <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 py-2">
                <span className="truncate">{p.name}</span>
                <span className={p.stock === 0 ? "font-semibold text-destructive" : ""}>{p.stock}</span>
              </li>
            ))}
            {lowStock.length === 0 && <li className="py-2 text-muted-foreground">Semua stok aman.</li>}
          </ul>
        </div>
      </div>
    </div>
  );
}
