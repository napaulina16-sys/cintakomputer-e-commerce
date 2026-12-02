import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import type { SyntheticEvent } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { ProductImage } from "@/components/shop/ProductCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { cartQuery, profileQuery } from "@/lib/queries";
import { COURIERS, PAYMENT_METHODS, cartSubtotal, clampQuantity, errorMessage, formatRupiah, orderTotal, shippingCost, formText } from "@/lib/shop";
import type { Courier, PaymentMethod } from "@/lib/shop";

export const Route = createFileRoute("/_authenticated/keranjang")({
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(cartQuery(context.userId)),
      context.queryClient.ensureQueryData(profileQuery(context.userId)),
    ]);
  },
  head: () => ({ meta: [
    { title: "Keranjang — CINTA COMPUTER" },
    { name: "description", content: "Periksa keranjang dan buat pesanan di CINTA COMPUTER." },
    { property: "og:title", content: "Keranjang — CINTA COMPUTER" },
    { property: "og:description", content: "Periksa keranjang dan buat pesanan di CINTA COMPUTER." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: CartPage,
});

const promoResultSchema = z.object({
  valid: z.boolean(),
  message: z.string(),
  code: z.string().optional(),
  discount: z.coerce.number().optional(),
  description: z.string().optional(),
});

const orderResultSchema = z.object({ order_id: z.string() });

interface AppliedPromo {
  code: string;
  discount: number;
  description: string;
}

function CartPage() {
  const { userId } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { data: lines } = useSuspenseQuery(cartQuery(userId));
  const { data: profile } = useSuspenseQuery(profileQuery(userId));
  const [courier, setCourier] = useState<Courier>("reguler");
  const [payment, setPayment] = useState<PaymentMethod>("transfer_bank");
  const [promoInput, setPromoInput] = useState("");
  const [promo, setPromo] = useState<AppliedPromo | null>(null);
  const [promoMsg, setPromoMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [formError, setFormError] = useState("");

  const items = lines.flatMap((line) => (line.products === null ? [] : [{ ...line, product: line.products }]));
  const subtotal = cartSubtotal(items.map((i) => ({ price: i.product.price, quantity: i.quantity })));
  const ship = shippingCost(courier);
  const total = orderTotal(subtotal, ship, promo?.discount ?? 0);

  const refreshCart = async (): Promise<void> => {
    await queryClient.invalidateQueries({ queryKey: ["cart"] });
  };

  const updateQty = useMutation({
    mutationFn: async ({ id, quantity }: { id: string; quantity: number }) => {
      const { error } = await supabase.from("cart_items").update({ quantity }).eq("id", id);
      if (error !== null) {
        throw new Error(error.message);
      }
      setPromo(null);
      await refreshCart();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const removeItem = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("cart_items").delete().eq("id", id);
      if (error !== null) {
        throw new Error(error.message);
      }
      setPromo(null);
      await refreshCart();
      toast.success("Item dihapus dari keranjang");
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const applyPromo = async (codeArg?: string, courierArg?: Courier): Promise<void> => {
    const code = (codeArg ?? promoInput).trim();
    if (code === "") {
      setPromoMsg({ ok: false, text: "Masukkan kode promo terlebih dahulu." });
      return;
    }
    const { data, error } = await supabase.rpc("check_promo", {
      _code: code,
      _subtotal: subtotal,
      _courier: courierArg ?? courier,
    });
    const parsed = promoResultSchema.safeParse(data);
    if (error !== null || !parsed.success) {
      setPromoMsg({ ok: false, text: "Gagal memeriksa kode promo." });
      return;
    }
    const result = parsed.data;
    if (result.valid) {
      setPromo({ code: result.code ?? code, discount: result.discount ?? 0, description: result.description ?? "" });
      setPromoMsg({ ok: true, text: result.message });
    } else {
      setPromo(null);
      setPromoMsg({ ok: false, text: result.message });
    }
  };

  const checkout = useMutation({
    mutationFn: async (form: { name: string; phone: string; address: string; notes: string }) => {
      const { data, error } = await supabase.rpc("place_order", {
        _recipient_name: form.name,
        _phone: form.phone,
        _address: form.address,
        _notes: form.notes,
        _courier: courier,
        _payment_method: payment,
        _promo_code: promo?.code ?? "",
      });
      if (error !== null) {
        throw new Error(error.message);
      }
      return data;
    },
    onSuccess: async (data) => {
      await queryClient.invalidateQueries();
      const parsed = orderResultSchema.safeParse(data);
      toast.success("Pesanan berhasil dibuat!");
      await (parsed.success
        ? navigate({ to: "/pesanan/$id", params: { id: parsed.data.order_id } })
        : navigate({ to: "/pesanan" }));
    },
    onError: (e) => {
      setFormError(errorMessage(e));
    },
  });

  const onSubmit = (e: SyntheticEvent<HTMLFormElement>): void => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const form = {
      name: formText(fd, "name").trim(),
      phone: formText(fd, "phone").trim(),
      address: formText(fd, "address").trim(),
      notes: formText(fd, "notes").trim(),
    };
    setFormError("");
    if (form.name === "") {
      setFormError("Nama penerima wajib diisi.");
      return;
    }
    if (!/^[0-9+ -]{8,16}$/u.test(form.phone)) {
      setFormError("Nomor HP tidak valid (8–16 digit).");
      return;
    }
    if (form.address.length < 10) {
      setFormError("Alamat lengkap wajib diisi (min. 10 karakter).");
      return;
    }
    const over = items.find((i) => i.quantity > i.product.stock);
    if (over !== undefined) {
      setFormError(`Jumlah "${over.product.name}" melebihi stok (tersisa ${over.product.stock}).`);
      return;
    }
    checkout.mutate(form);
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="text-2xl font-bold">Keranjang masih kosong</h1>
        <p className="mt-2 text-muted-foreground">Yuk, cari produk favoritmu dulu.</p>
        <Button asChild className="mt-6">
          <Link to="/produk">Mulai Belanja</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-bold">Keranjang & Checkout</h1>
      <form onSubmit={onSubmit} noValidate className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          <section className="rounded-xl border bg-card">
            {items.map((item) => (
              <div key={item.id} className="grid grid-cols-[64px_minmax(0,1fr)] gap-3 border-b p-4 last:border-b-0 sm:grid-cols-[80px_minmax(0,1fr)_auto]">
                <ProductImage product={item.product} className="h-16 w-16 rounded-lg sm:h-20 sm:w-20" />
                <div className="min-w-0">
                  <p className="truncate font-medium">{item.product.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {formatRupiah(item.product.price)} · stok {item.product.stock}
                  </p>
                  {item.quantity > item.product.stock && (
                    <p className="text-xs text-destructive">Melebihi stok tersedia</p>
                  )}
                </div>
                <div className="col-span-2 flex items-center justify-between gap-3 sm:col-span-1 sm:flex-col sm:items-end">
                  <div className="flex items-center rounded-lg border">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Kurangi"
                      disabled={item.quantity <= 1 || updateQty.isPending}
                      onClick={() => {
                        updateQty.mutate({ id: item.id, quantity: clampQuantity(item.quantity - 1, item.product.stock) });
                      }}
                    >
                      <Minus className="h-4 w-4" />
                    </Button>
                    <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Tambah"
                      disabled={item.quantity >= item.product.stock || updateQty.isPending}
                      onClick={() => {
                        updateQty.mutate({ id: item.id, quantity: clampQuantity(item.quantity + 1, item.product.stock) });
                      }}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{formatRupiah(item.product.price * item.quantity)}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Hapus ${item.product.name}`}
                      onClick={() => {
                        removeItem.mutate(item.id);
                      }}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </section>

          <section className="space-y-4 rounded-xl border bg-card p-5">
            <h2 className="text-lg font-semibold">Data Pengiriman</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="name">Nama penerima *</Label>
                <Input id="name" name="name" defaultValue={profile?.full_name ?? ""} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="phone">Nomor HP *</Label>
                <Input id="phone" name="phone" inputMode="tel" defaultValue={profile?.phone ?? ""} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="address">Alamat lengkap *</Label>
              <Textarea id="address" name="address" rows={3} defaultValue={profile?.address ?? ""} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="notes">Catatan (opsional)</Label>
              <Input id="notes" name="notes" placeholder="Contoh: titip di pos satpam" />
            </div>
            <fieldset>
              <legend className="text-sm font-medium">Layanan kurir *</legend>
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                {COURIERS.map((c) => (
                  <label
                    key={c.value}
                    className={`cursor-pointer rounded-lg border p-3 text-sm ${courier === c.value ? "border-accent ring-2 ring-accent/30" : ""}`}
                  >
                    <input
                      type="radio"
                      name="courier"
                      className="sr-only"
                      checked={courier === c.value}
                      onChange={() => {
                        setCourier(c.value);
                        if (promo !== null) {
                          void applyPromo(promo.code, c.value);
                        }
                      }}
                    />
                    <span className="block font-medium">{c.label}</span>
                    <span className="block text-muted-foreground">
                      {formatRupiah(c.cost)} · {c.eta}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="text-sm font-medium">Metode pembayaran *</legend>
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                {PAYMENT_METHODS.map((m) => (
                  <label
                    key={m.value}
                    className={`cursor-pointer rounded-lg border p-3 text-sm ${payment === m.value ? "border-accent ring-2 ring-accent/30" : ""}`}
                  >
                    <input
                      type="radio"
                      name="payment"
                      className="sr-only"
                      checked={payment === m.value}
                      onChange={() => {
                        setPayment(m.value);
                      }}
                    />
                    <span className="block font-medium">{m.label}</span>
                    <span className="block text-muted-foreground">{m.hint}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </section>
        </div>

        <aside className="h-fit space-y-4 rounded-xl border bg-card p-5 lg:sticky lg:top-24">
          <h2 className="text-lg font-semibold">Ringkasan</h2>
          <div className="space-y-1.5">
            <Label htmlFor="promo">Kode promo</Label>
            <div className="flex gap-2">
              <Input
                id="promo"
                value={promoInput}
                onChange={(e) => {
                  setPromoInput(e.target.value.toUpperCase());
                }}
                placeholder="HEMAT10"
              />
              <Button type="button" variant="outline" onClick={() => void applyPromo()}>
                Pakai
              </Button>
            </div>
            {promoMsg !== null && (
              <p role="status" className={`text-sm ${promoMsg.ok ? "text-success" : "text-destructive"}`}>
                {promoMsg.text}
              </p>
            )}
          </div>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Subtotal ({items.reduce((s, i) => s + i.quantity, 0)} barang)</dt>
              <dd>{formatRupiah(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Ongkir</dt>
              <dd>{formatRupiah(ship)}</dd>
            </div>
            {promo !== null && (
              <div className="flex justify-between text-success">
                <dt>Diskon ({promo.code})</dt>
                <dd>-{formatRupiah(promo.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between border-t pt-2 text-base font-bold">
              <dt>Total bayar</dt>
              <dd>{formatRupiah(total)}</dd>
            </div>
          </dl>
          {formError !== "" && (
            <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {formError}
            </p>
          )}
          <Button type="submit" size="lg" className="w-full" disabled={checkout.isPending}>
            {checkout.isPending ? "Memproses…" : "Buat Pesanan"}
          </Button>
        </aside>
      </form>
    </div>
  );
}
