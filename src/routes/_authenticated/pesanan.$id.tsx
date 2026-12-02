import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, Printer } from "lucide-react";
import { toast } from "sonner";

import { StatusBadge } from "@/components/shop/StatusBadge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { orderQuery } from "@/lib/queries";
import { ORDER_STATUSES, courierLabel, errorMessage, formatDate, formatRupiah, paymentLabel } from "@/lib/shop";

export const Route = createFileRoute("/_authenticated/pesanan/$id")({
  loader: async ({ context, params }) => {
    const order = await context.queryClient.ensureQueryData(orderQuery(params.id));
    if (order === null) {
      throw notFound();
    }
  },
  head: () => ({ meta: [
    { title: "Detail Pesanan — CINTA COMPUTER" },
    { name: "description", content: "Rincian invoice, pengiriman, dan status pesanan CINTA COMPUTER." },
    { property: "og:title", content: "Detail Pesanan — CINTA COMPUTER" },
    { property: "og:description", content: "Rincian invoice, pengiriman, dan status pesanan CINTA COMPUTER." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  notFoundComponent: () => (
    <div className="p-10 text-center">
      <p>Pesanan tidak ditemukan.</p>
      <Link to="/pesanan" className="text-accent underline">
        Kembali ke riwayat
      </Link>
    </div>
  ),
  errorComponent: () => <p className="p-10 text-center">Pesanan gagal dimuat.</p>,
  component: OrderDetail,
});

const steps = ORDER_STATUSES.filter((s) => s.value !== "dibatalkan");

function OrderDetail() {
  const { id } = Route.useParams();
  const queryClient = useQueryClient();
  const { data: order } = useSuspenseQuery(orderQuery(id));

  const cancel = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("cancel_my_order", { _order_id: id });
      if (error !== null) {
        throw new Error(error.message);
      }
    },
    onSuccess: async () => {
      toast.success("Pesanan dibatalkan");
      await queryClient.invalidateQueries();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  if (order === null) {
    return null;
  }
  const stepIndex = steps.findIndex((s) => s.value === order.status);
  const hint = order.payment_method === "cod"
    ? "Siapkan pembayaran saat barang diterima."
    : "Instruksi pembayaran belum disiapkan toko. Jangan mengirim pembayaran sebelum instruksi resmi tersedia.";

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <Link to="/pesanan" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground print:hidden">
        <ArrowLeft className="h-4 w-4" /> Riwayat pesanan
      </Link>
      <div className="mt-4 rounded-2xl border bg-card p-5 sm:p-8">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">Invoice</p>
            <h1 className="truncate font-mono text-xl font-bold">{order.invoice_number}</h1>
            <p className="text-sm text-muted-foreground">{formatDate(order.created_at)}</p>
          </div>
          <StatusBadge status={order.status} />
        </div>

        {order.status !== "dibatalkan" && (
          <ol className="mt-6 grid grid-cols-4 gap-1 text-center text-[11px] sm:text-xs">
            {steps.map((s, i) => (
              <li key={s.value}>
                <div className={`h-1.5 rounded-full ${i <= stepIndex ? "bg-accent" : "bg-muted"}`} />
                <span className={`mt-1 block ${i <= stepIndex ? "font-medium" : "text-muted-foreground"}`}>{s.label}</span>
              </li>
            ))}
          </ol>
        )}

        {order.status === "menunggu_pembayaran" && (
          <p className="mt-6 rounded-lg bg-warning/20 p-3 text-sm">
            <strong>{paymentLabel(order.payment_method)}:</strong> {hint} Total yang harus dibayar{" "}
            <strong>{formatRupiah(order.total)}</strong>.
          </p>
        )}
        {order.tracking_number !== null && order.tracking_number !== "" && (
          <p className="mt-4 text-sm">
            Nomor resi: <span className="font-mono font-semibold">{order.tracking_number}</span>
          </p>
        )}

        <table className="mt-6 w-full text-sm">
          <thead>
            <tr className="border-b text-left text-muted-foreground">
              <th className="py-2 font-medium">Produk</th>
              <th className="py-2 text-right font-medium">Qty</th>
              <th className="py-2 text-right font-medium">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {order.order_items.map((item) => (
              <tr key={item.id} className="border-b">
                <td className="py-2">
                  {item.product_name}
                  <span className="block text-xs text-muted-foreground">{formatRupiah(item.price)}</span>
                </td>
                <td className="py-2 text-right">{item.quantity}</td>
                <td className="py-2 text-right">{formatRupiah(item.price * item.quantity)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <dl className="ml-auto mt-4 max-w-xs space-y-1 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Subtotal</dt>
            <dd>{formatRupiah(order.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Ongkir ({courierLabel(order.courier)})</dt>
            <dd>{formatRupiah(order.shipping_cost)}</dd>
          </div>
          {order.discount > 0 && (
            <div className="flex justify-between text-success">
              <dt>Diskon {order.promo_code === null ? "" : `(${order.promo_code})`}</dt>
              <dd>-{formatRupiah(order.discount)}</dd>
            </div>
          )}
          <div className="flex justify-between border-t pt-2 text-base font-bold">
            <dt>Total</dt>
            <dd>{formatRupiah(order.total)}</dd>
          </div>
        </dl>

        <div className="mt-6 grid gap-1 rounded-lg bg-secondary p-4 text-sm">
          <p className="font-medium">{order.recipient_name} · {order.phone}</p>
          <p className="text-muted-foreground">{order.address}</p>
          {order.notes !== "" && <p className="text-muted-foreground">Catatan: {order.notes}</p>}
          <p className="text-muted-foreground">Pembayaran: {paymentLabel(order.payment_method)}</p>
        </div>

        <div className="mt-6 flex flex-wrap gap-2 print:hidden">
          <Button
            variant="outline"
            onClick={() => {
              window.print();
            }}
          >
            <Printer className="h-4 w-4" /> Cetak Struk
          </Button>
          {order.status === "menunggu_pembayaran" && (
            <Button
              variant="destructive"
              disabled={cancel.isPending}
              onClick={() => {
                if (window.confirm("Batalkan pesanan ini?")) {
                  cancel.mutate();
                }
              }}
            >
              Batalkan Pesanan
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
