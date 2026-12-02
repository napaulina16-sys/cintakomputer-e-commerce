import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import type { ErrorComponentProps } from "@tanstack/react-router";
import { RefreshCw, TrendingUp, Users, Wallet, Warehouse } from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";
import { Area, Bar, BarChart, CartesianGrid, Cell, ComposedChart, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { z } from "zod";

import { FinanceEditor } from "@/components/shop/FinanceEditor";
import { Button } from "@/components/ui/button";
import { dayRange, financialSeries, netProfit, profitRows, realized } from "@/lib/analytics";
import type { ProfitRow } from "@/lib/analytics";
import { adminAnalyticsQuery } from "@/lib/queries";
import { PAYMENT_METHODS, formatRupiah } from "@/lib/shop";

const daysSchema = z.coerce.number().pipe(z.union([z.literal(7), z.literal(30), z.literal(90), z.literal(365)]));
const periodSchema = z.enum(["day", "month"]);

export const Route = createFileRoute("/_authenticated/admin/analitik")({
  validateSearch: (search) => ({ days: daysSchema.safeParse(search['days']).data ?? 30, period: periodSchema.safeParse(search['period']).data ?? "day" }),
  loaderDeps: ({ search }) => ({ days: search.days }),
  loader: async ({ context, deps }) => { await context.queryClient.ensureQueryData(adminAnalyticsQuery(deps.days)); },
  head: () => ({ meta: [
    { title: "Analitik Keuangan & Pengunjung — CINTA COMPUTER" },
    { name: "description", content: "Laporan privat modal, laba, pengunjung, stok dan pembayaran toko CINTA COMPUTER." },
    { property: "og:title", content: "Analitik Keuangan & Pengunjung — CINTA COMPUTER" },
    { property: "og:description", content: "Laporan privat modal, laba, pengunjung, stok dan pembayaran toko CINTA COMPUTER." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" },
  ] }),
  errorComponent: AnalyticsError,
  notFoundComponent: () => <p>Laporan tidak ditemukan.</p>,
  component: AnalyticsPage,
});

function AnalyticsError({ error }: ErrorComponentProps): ReactNode {
  const router = useRouter();
  return <div role="alert" className="space-y-3 py-8"><p>{error instanceof Error ? error.message : "Laporan belum dapat dimuat."}</p><Button onClick={() => { void router.invalidate(); }}>Coba Lagi</Button></div>;
}

function amount(value: number | null): string {
  return value === null ? "Belum lengkap" : formatRupiah(value);
}

function compact(value: number): string {
  return new Intl.NumberFormat("id-ID", { notation: "compact", maximumFractionDigits: 1 }).format(value);
}

function ChartPanel({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }): ReactNode {
  return <section className="min-w-0 border-t py-5"><h3 className="font-display text-lg font-semibold">{title}</h3><p className="mt-1 text-xs leading-5 text-muted-foreground">{subtitle}</p><div className="mt-4 h-72 min-w-0 overflow-hidden">{children}</div></section>;
}

function ProfitTable({ rows }: { rows: Array<ProfitRow> }): ReactNode {
  return <div className="mt-4 max-w-full overflow-x-auto rounded-xl border bg-card"><table className="w-full min-w-[850px] text-sm">
    <thead className="bg-secondary text-left"><tr>{["Produk / Kategori", "Terjual", "Total Modal", "Pendapatan", "Laba Bersih", "Margin"].map((name) => <th key={name} className="p-3 font-semibold">{name}</th>)}</tr></thead>
    <tbody>{rows.map((row) => <tr key={`${row.name}-${row.category}`} className="border-t"><td className="p-3 font-medium">{row.name}<span className="block text-xs text-muted-foreground">{row.category}</span></td><td className="p-3 tabular-nums">{row.quantity}</td><td className="p-3 whitespace-nowrap tabular-nums">{amount(row.cost)}</td><td className="p-3 whitespace-nowrap tabular-nums">{amount(row.revenue)}</td><td className={`p-3 whitespace-nowrap tabular-nums ${row.profit !== null && row.profit < 0 ? "text-destructive" : "text-success"}`}>{amount(row.profit)}</td><td className="p-3">{row.margin === null ? "—" : `${row.margin.toFixed(1)}%`}</td></tr>)}
      {rows.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">Belum ada transaksi terverifikasi dibayar dalam rentang ini.</td></tr>}
    </tbody></table></div>;
}

function AnalyticsPage(): ReactNode {
  const { days, period } = Route.useSearch();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const { data } = useSuspenseQuery(adminAnalyticsQuery(days));
  const [group, setGroup] = useState<"product" | "category">("product");
  const series = financialSeries(data, days, period);
  const rows = profitRows(data.orders, group);
  const categories = profitRows(data.orders, "category");
  const donut = categories.filter((row) => row.profit !== null && row.profit > 0);
  const donutTotal = donut.reduce((sum, row) => sum + (row.profit ?? 0), 0);
  const visitors = dayRange(data.today, days).map((day) => data.visits.find((visit) => visit.day === day) ?? { day, total: 0, unique_visitors: 0, logged_in: 0 });
  const paid = data.orders.filter((order) => realized(order));
  const revenue = paid.reduce((sum, order) => sum + order.total, 0);
  const incomplete = paid.filter((order) => netProfit(order) === null).length;
  const profit = incomplete === 0 ? paid.reduce((sum, order) => sum + (netProfit(order) ?? 0), 0) : null;
  const missingCapital = data.products.filter((product) => product.unit_cost === null).length;
  const stockValue = missingCapital === 0 ? data.products.reduce((sum, product) => sum + product.stock * (product.unit_cost ?? 0), 0) : null;
  const critical = data.products.filter((product) => product.stock <= 5);
  const payments = PAYMENT_METHODS.map((method) => {
    const orders = data.orders.filter((order) => order.payment_method === method.value);
    return { method: method.label, paid: orders.filter((order) => realized(order)).length, pending: orders.filter((order) => order.payment_status === "pending" && order.status !== "dibatalkan").length, unknown: orders.filter((order) => order.payment_status === "unknown" && order.status !== "dibatalkan").length, refunded: orders.filter((order) => order.payment_status === "refunded" || order.status === "dibatalkan").length };
  });
  const stats = [
    { icon: Users, label: "Total kunjungan", value: String(data.visits.reduce((sum, visit) => sum + visit.total, 0)) },
    { icon: Wallet, label: "Pendapatan dibayar", value: amount(revenue) },
    { icon: TrendingUp, label: "Laba bersih", value: amount(profit) },
    { icon: Warehouse, label: "Modal dalam stok", value: amount(stockValue) },
  ];
  const selectClass = "h-10 rounded-xl border border-input bg-card px-3 text-sm";
  return <div className="min-w-0 space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div><p className="text-xs font-bold uppercase text-primary">Khusus Admin · WITA</p><h2 className="mt-1 text-2xl font-bold">Analitik toko</h2><p className="mt-1 text-sm text-muted-foreground">{dayRange(data.today, days).at(0)} — {data.today}</p></div>
      <div className="flex flex-wrap items-center gap-2">
        <select aria-label="Rentang analitik" value={days} className={selectClass} onChange={(e) => { const value = daysSchema.parse(e.target.value); void navigate({ search: (previous) => ({ ...previous, days: value }) }); }}><option value={7}>7 hari terakhir</option><option value={30}>30 hari terakhir</option><option value={90}>90 hari terakhir</option><option value={365}>365 hari terakhir</option></select>
        <select aria-label="Periode keuangan" value={period} className={selectClass} onChange={(e) => { const value = periodSchema.parse(e.target.value); void navigate({ search: (previous) => ({ ...previous, period: value }) }); }}><option value="day">Harian</option><option value="month">Bulanan</option></select>
        <Button variant="outline" size="icon" title="Perbarui laporan" aria-label="Perbarui laporan" onClick={() => { void queryClient.invalidateQueries({ queryKey: ["admin-analytics"] }); }}><RefreshCw /></Button>
      </div>
    </div>
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">{stats.map((stat) => <div key={stat.label} className="min-w-0 rounded-2xl border bg-card p-5 shadow-soft"><stat.icon className="h-5 w-5 text-accent" /><p className="mt-3 text-xs text-muted-foreground">{stat.label}</p><p className="mt-1 break-words font-display text-xl font-bold">{stat.value}</p></div>)}</div>
    <div className="border-l-4 border-accent bg-accent/10 px-4 py-3 text-sm leading-6">
      Pendapatan dan laba hanya dari pembayaran terverifikasi, bukan pesanan menunggu. Modal/biaya kosong tidak dianggap nol. {missingCapital} produk belum memiliki modal; {incomplete} transaksi dibayar belum lengkap. Ongkir diterima termasuk pendapatan, biaya kirim nyata dikurangkan. Biaya dan diskon dialokasikan proporsional nilai barang.
    </div>
    <div className="grid min-w-0 gap-x-8 lg:grid-cols-2">
      <ChartPanel title="Pengunjung harian" subtitle="Sesi kunjungan per 30 menit; unik per sesi browser/hari, login unik per akun/hari. Mulai sejak pencatatan aktif; trafik Admin tidak dihitung.">
        <ResponsiveContainer width="100%" height="100%"><LineChart data={visitors}><CartesianGrid stroke="var(--border)" strokeDasharray="3 3" /><XAxis dataKey="day" tickFormatter={(value: string) => value.slice(5)} fontSize={11} minTickGap={30} /><YAxis allowDecimals={false} width={35} fontSize={11} /><Tooltip /><Legend /><Line type="monotone" dataKey="total" name="Kunjungan" stroke="var(--chart-1)" dot={false} strokeWidth={2} /><Line type="monotone" dataKey="unique_visitors" name="Unik (sesi)" stroke="var(--chart-2)" dot={false} /><Line type="monotone" dataKey="logged_in" name="Login unik" stroke="var(--chart-3)" dot={false} /></LineChart></ResponsiveContainer>
      </ChartPanel>
      <ChartPanel title="Modal, pendapatan & laba" subtitle="Rupiah · Transaksi dibayar dikelompokkan berdasarkan tanggal pesanan. Garis laba terputus saat modal/biaya belum lengkap.">
        <ResponsiveContainer width="100%" height="100%"><ComposedChart data={series}><CartesianGrid stroke="var(--border)" strokeDasharray="3 3" /><XAxis dataKey="period" tickFormatter={(value: string) => value.slice(5)} fontSize={11} minTickGap={30} /><YAxis tickFormatter={compact} width={50} fontSize={11} /><Tooltip /><Legend /><Bar dataKey="capital" name="Modal" fill="var(--chart-2)" /><Bar dataKey="revenue" name="Pendapatan" fill="var(--chart-1)" /><Line type="monotone" dataKey="profit" name="Laba bersih" stroke="var(--chart-3)" strokeWidth={3} dot={false} connectNulls={false} /></ComposedChart></ResponsiveContainer>
      </ChartPanel>
    </div>
    <section className="border-t pt-5"><div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-lg font-semibold">Rincian laba rugi</h3><div className="flex gap-1"><Button variant={group === "product" ? "default" : "outline"} onClick={() => { setGroup("product"); }}>Produk</Button><Button variant={group === "category" ? "default" : "outline"} onClick={() => { setGroup("category"); }}>Kategori</Button></div></div><ProfitTable rows={rows} /></section>
    <div className="grid min-w-0 gap-x-8 lg:grid-cols-2">
      <ChartPanel title="Kontribusi laba per kategori" subtitle="Persentase laba positif yang datanya lengkap; kategori rugi atau belum lengkap tetap tercantum pada tabel, tidak masuk donat.">
        {donut.length === 0 ? <div className="flex h-full items-center justify-center text-sm text-muted-foreground">Belum ada laba positif terverifikasi.</div> : <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={donut} dataKey="profit" nameKey="name" innerRadius="48%" outerRadius="72%" paddingAngle={3}>{donut.map((row, index) => <Cell key={row.name} fill={`var(--chart-${index % 5 + 1})`} />)}</Pie><Tooltip formatter={(value: number) => `${formatRupiah(value)} · ${(value / donutTotal * 100).toFixed(1)}%`} /><Legend /></PieChart></ResponsiveContainer>}
      </ChartPanel>
      <ChartPanel title="Tren penjualan & pesanan" subtitle="Tanggal pesanan masuk; selesai = status terkini dari kelompok pesanan tersebut. Nilai transaksi tidak termasuk pembatalan, bukan omzet dibayar.">
        <ResponsiveContainer width="100%" height="100%"><ComposedChart data={series}><CartesianGrid stroke="var(--border)" strokeDasharray="3 3" /><XAxis dataKey="period" tickFormatter={(value: string) => value.slice(5)} fontSize={11} minTickGap={30} /><YAxis yAxisId="count" allowDecimals={false} width={30} fontSize={11} /><YAxis yAxisId="money" orientation="right" tickFormatter={compact} width={50} fontSize={11} /><Tooltip /><Legend /><Area yAxisId="money" dataKey="transaction" name="Nilai transaksi" fill="var(--chart-2)" fillOpacity={0.12} stroke="var(--chart-2)" /><Line yAxisId="count" dataKey="incoming" name="Pesanan masuk" stroke="var(--chart-1)" dot={false} strokeWidth={2} /><Line yAxisId="count" dataKey="completed" name="Selesai" stroke="var(--chart-3)" dot={false} strokeWidth={2} /></ComposedChart></ResponsiveContainer>
      </ChartPanel>
    </div>
    <section className="border-t pt-5"><h3 className="text-lg font-semibold">Stok kritis & modal mengendap</h3><p className="mt-1 text-xs text-muted-foreground">Stok saat ini ≤ 5; tidak terpengaruh rentang laporan.</p><div className="mt-4 max-w-full overflow-x-auto rounded-xl border bg-card"><table className="w-full min-w-[650px] text-sm"><thead className="bg-secondary text-left"><tr>{["Nama barang", "Sisa stok", "Modal satuan", "Nilai modal"].map((label) => <th key={label} className="p-3">{label}</th>)}</tr></thead><tbody>{critical.map((product) => <tr key={product.id} className="border-t"><td className="p-3">{product.name}</td><td className={`p-3 ${product.stock === 0 ? "text-destructive" : ""}`}>{product.stock}</td><td className="p-3 whitespace-nowrap">{amount(product.unit_cost)}</td><td className="p-3 whitespace-nowrap">{amount(product.unit_cost === null ? null : product.unit_cost * product.stock)}</td></tr>)}{critical.length === 0 && <tr><td colSpan={4} className="p-6 text-center text-muted-foreground">Semua stok aman.</td></tr>}</tbody></table></div></section>
    <ChartPanel title="Metode & status pembayaran" subtitle="Jumlah transaksi per metode. Pembayaran diverifikasi Admin; status pengiriman tidak otomatis berarti dibayar.">
      <ResponsiveContainer width="100%" height="100%"><BarChart data={payments}><CartesianGrid stroke="var(--border)" strokeDasharray="3 3" /><XAxis dataKey="method" fontSize={10} interval={0} /><YAxis allowDecimals={false} width={30} fontSize={11} /><Tooltip /><Legend /><Bar dataKey="paid" name="Dibayar" fill="var(--chart-3)" /><Bar dataKey="pending" name="Belum dibayar" fill="var(--chart-4)" /><Bar dataKey="unknown" name="Belum diverifikasi" fill="var(--chart-2)" /><Bar dataKey="refunded" name="Dikembalikan / batal" fill="var(--chart-5)" /></BarChart></ResponsiveContainer>
    </ChartPanel>
    <FinanceEditor data={data} />
  </div>;
}