import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { StatusBadge } from "@/components/shop/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { allOrdersQuery } from "@/lib/queries";
import type { OrderWithItems } from "@/lib/queries";
import { ORDER_STATUSES, courierLabel, errorMessage, formatDate, formatRupiah, paymentLabel } from "@/lib/shop";

export const Route = createFileRoute("/_authenticated/admin/pesanan")({
  loader: ({ context }) => context.queryClient.ensureQueryData(allOrdersQuery()),
  head: () => ({ meta: [
    { title: "Kelola Pesanan — CINTA COMPUTER" },
    { name: "description", content: "Kelola pesanan dan pengiriman pelanggan CINTA COMPUTER." },
    { property: "og:title", content: "Kelola Pesanan — CINTA COMPUTER" },
    { property: "og:description", content: "Kelola pesanan dan pengiriman pelanggan CINTA COMPUTER." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: AdminOrders,
});

function AdminOrders() {
  const { data: orders } = useSuspenseQuery(allOrdersQuery());
  const [filter, setFilter] = useState("");
  const shown = filter === "" ? orders : orders.filter((o) => o.status === filter);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Kelola Pesanan ({orders.length})</h2>
        <select
          aria-label="Filter status"
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value);
          }}
          className="h-10 rounded-md border border-input bg-card px-3 text-sm"
        >
          <option value="">Semua status</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>
      {shown.length === 0 ? (
        <p className="mt-6 rounded-xl border border-dashed p-10 text-center text-muted-foreground">Belum ada pesanan.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {shown.map((o) => (
            <OrderRow key={o.id} order={o} />
          ))}
        </ul>
      )}
    </div>
  );
}

function OrderRow({ order }: { order: OrderWithItems }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState(order.status);
  const [tracking, setTracking] = useState(order.tracking_number ?? "");

  const update = useMutation({
    mutationFn: async () => {
      if (status === "dikirim" && tracking.trim() === "") {
        throw new Error("Isi nomor resi sebelum menandai pesanan sebagai Dikirim.");
      }
      if (status === "dibatalkan" && !window.confirm("Batalkan pesanan ini? Stok akan dikembalikan.")) {
        return false;
      }
      const { error } = await supabase
        .from("orders")
        .update({ status, tracking_number: tracking.trim() === "" ? null : tracking.trim() })
        .eq("id", order.id);
      if (error !== null) {
        throw new Error(error.message);
      }
      return true;
    },
    onSuccess: async (done) => {
      if (done) {
        toast.success(`Pesanan ${order.invoice_number} diperbarui`);
        await queryClient.invalidateQueries();
      }
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const locked = order.status === "dibatalkan";

  return (
    <li className="rounded-xl border bg-card p-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
        <div className="min-w-0">
          <p className="truncate font-mono font-semibold">{order.invoice_number}</p>
          <p className="text-sm text-muted-foreground">
            {formatDate(order.created_at)} · {order.recipient_name} · {order.phone}
          </p>
        </div>
        <StatusBadge status={order.status} />
      </div>
      <p className="mt-2 text-sm text-muted-foreground">{order.address}</p>
      <ul className="mt-2 text-sm">
        {order.order_items.map((i) => (
          <li key={i.id}>
            {i.quantity}× {i.product_name}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-sm">
        {courierLabel(order.courier)} · {paymentLabel(order.payment_method)} ·{" "}
        <span className="font-semibold">{formatRupiah(order.total)}</span>
      </p>
      {!locked && (
        <div className="mt-3 grid gap-2 sm:grid-cols-[180px_minmax(0,1fr)_auto]">
          <select
            aria-label={`Status ${order.invoice_number}`}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
            }}
            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
          >
            {ORDER_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <Input
            aria-label={`Nomor resi ${order.invoice_number}`}
            placeholder="Nomor resi"
            value={tracking}
            onChange={(e) => {
              setTracking(e.target.value);
            }}
          />
          <Button
            disabled={update.isPending}
            onClick={() => {
              update.mutate();
            }}
          >
            Simpan
          </Button>
        </div>
      )}
    </li>
  );
}
