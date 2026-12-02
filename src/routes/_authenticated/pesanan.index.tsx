import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";

import { StatusBadge } from "@/components/shop/StatusBadge";
import { Button } from "@/components/ui/button";
import { myOrdersQuery } from "@/lib/queries";
import { formatDate, formatRupiah } from "@/lib/shop";

export const Route = createFileRoute("/_authenticated/pesanan/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(myOrdersQuery(context.userId)),
  head: () => ({ meta: [
    { title: "Pesanan Saya — CINTA COMPUTER" },
    { name: "description", content: "Lihat riwayat dan status pesanan Anda di CINTA COMPUTER." },
    { property: "og:title", content: "Pesanan Saya — CINTA COMPUTER" },
    { property: "og:description", content: "Lihat riwayat dan status pesanan Anda di CINTA COMPUTER." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: MyOrders,
});

function MyOrders() {
  const { userId } = Route.useRouteContext();
  const { data: orders } = useSuspenseQuery(myOrdersQuery(userId));

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-bold">Riwayat Pesanan</h1>
      {orders.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed p-12 text-center">
          <p className="text-muted-foreground">Belum ada pesanan.</p>
          <Button asChild className="mt-4">
            <Link to="/produk">Mulai Belanja</Link>
          </Button>
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {orders.map((order) => (
            <li key={order.id}>
              <Link
                to="/pesanan/$id"
                params={{ id: order.id }}
                className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 rounded-xl border bg-card p-4 transition hover:border-accent"
              >
                <div className="min-w-0">
                  <p className="truncate font-mono text-sm font-semibold">{order.invoice_number}</p>
                  <p className="text-sm text-muted-foreground">
                    {formatDate(order.created_at)} · {order.order_items.length} produk
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <StatusBadge status={order.status} />
                  <span className="font-semibold">{formatRupiah(order.total)}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
