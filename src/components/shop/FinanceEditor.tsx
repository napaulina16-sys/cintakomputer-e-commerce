import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { ReactNode, SyntheticEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { moneyInput } from "@/lib/analytics";
import type { AnalyticsData } from "@/lib/analytics";
import { errorMessage, formText } from "@/lib/shop";

export function FinanceEditor({ data }: { data: AnalyticsData }): ReactNode {
  const queryClient = useQueryClient();
  const [productId, setProductId] = useState(data.products.at(0)?.id ?? "");
  const [orderId, setOrderId] = useState(data.orders.at(0)?.id ?? "");
  const [error, setError] = useState("");
  const product = data.products.find((p) => p.id === productId);
  const order = data.orders.find((o) => o.id === orderId);
  const save = useMutation({
    mutationFn: async (form: { values: FormData; kind: "product" | "order" }): Promise<void> => {
      if (form.kind === "product") {
        const result = await supabase.from("product_financials").upsert({ product_id: productId, unit_cost: moneyInput(formText(form.values, "unit_cost")), updated_at: new Date().toISOString() });
        if (result.error !== null) {
          throw new Error(result.error.message);
        }
        return;
      }
      if (order === undefined) {
        throw new Error("Pilih pesanan.");
      }
      const result = await supabase.rpc("save_order_financial_record", {
          _order_id: order.id,
          _values: {
            payment_status: formText(form.values, "payment_status"),
            actual_shipping: moneyInput(formText(form.values, "actual_shipping")),
            other_costs: moneyInput(formText(form.values, "other_costs")),
            items: order.items.map((item) => ({ id: item.id, unit_cost: moneyInput(formText(form.values, item.id)) })),
          },
        });
      if (result.error !== null) {
        throw new Error(result.error.message);
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin-analytics"] });
      toast.success("Catatan keuangan disimpan");
    },
    onError: (e) => { setError(errorMessage(e)); },
  });
  const submit = (event: SyntheticEvent<HTMLFormElement>, kind: "product" | "order"): void => {
    event.preventDefault();
    setError("");
    save.mutate({ values: new FormData(event.currentTarget), kind });
  };
  const selectClass = "h-10 w-full rounded-xl border border-input bg-card px-3 text-sm";
  return (
    <details className="border-t pt-5">
      <summary className="cursor-pointer text-lg font-semibold">Catatan modal & pembayaran</summary>
      {error !== "" && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
      <div className="mt-5 grid gap-8 lg:grid-cols-2">
        <form onSubmit={(e) => { submit(e, "product"); }} className="space-y-4">
          <h3 className="font-semibold">Modal produk saat ini</h3>
          <Label htmlFor="finance-product">Produk</Label>
          <select id="finance-product" value={productId} onChange={(e) => { setProductId(e.target.value); }} className={selectClass}>
            {data.products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <div key={`${productId}-${product?.unit_cost}`} className="space-y-2">
            <Label htmlFor="finance-cost">Harga modal satuan (Rp)</Label>
            <Input id="finance-cost" name="unit_cost" type="number" min="0" step="0.01" defaultValue={product?.unit_cost ?? ""} placeholder="Belum diketahui" />
          </div>
          <Button disabled={save.isPending || product === undefined}>Simpan Modal</Button>
        </form>
        <form onSubmit={(e) => { submit(e, "order"); }} className="space-y-4">
          <h3 className="font-semibold">Keuangan pesanan</h3>
          <Label htmlFor="finance-order">Invoice</Label>
          <select id="finance-order" value={orderId} onChange={(e) => { setOrderId(e.target.value); }} className={selectClass}>
            {data.orders.map((o) => <option key={o.id} value={o.id}>{o.invoice}</option>)}
          </select>
          {order === undefined ? <p className="text-sm text-muted-foreground">Belum ada pesanan dalam rentang ini.</p> : (
            <div key={`${order.id}-${order.payment_status}-${order.actual_shipping}-${order.other_costs}`} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="finance-payment">Status pembayaran</Label>
                <select id="finance-payment" name="payment_status" defaultValue={order.payment_status} className={selectClass}>
                  <option value="unknown">Belum diverifikasi</option><option value="pending">Belum dibayar</option><option value="paid">Dibayar</option><option value="refunded">Dikembalikan</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label htmlFor="finance-shipping">Biaya kirim nyata (Rp)</Label><Input id="finance-shipping" name="actual_shipping" type="number" min="0" step="0.01" defaultValue={order.actual_shipping ?? ""} /></div>
                <div className="space-y-2"><Label htmlFor="finance-other">Biaya lain (Rp)</Label><Input id="finance-other" name="other_costs" type="number" min="0" step="0.01" defaultValue={order.other_costs ?? ""} /></div>
              </div>
              {order.items.map((item) => <div key={`${item.id}-${item.unit_cost}`} className="space-y-2"><Label htmlFor={`cost-${item.id}`}>Modal satuan · {item.name}</Label><Input id={`cost-${item.id}`} name={item.id} type="number" min="0" step="0.01" defaultValue={item.unit_cost ?? ""} /></div>)}
              <Button disabled={save.isPending}>Simpan Keuangan Pesanan</Button>
            </div>
          )}
        </form>
      </div>
    </details>
  );
}