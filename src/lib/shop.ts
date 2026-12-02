import { z } from "zod";

// Shared store rules shown in the UI. The database functions check_promo and place_order
// enforce the same rules; keep both in sync.

export type Courier = "reguler" | "ekspres" | "instan";
export type PaymentMethod = "transfer_bank" | "ewallet" | "cod";
export type OrderStatus = "menunggu_pembayaran" | "diproses" | "dikirim" | "selesai" | "dibatalkan";

export const COURIERS: ReadonlyArray<{ value: Courier; label: string; cost: number; eta: string }> = [
  { value: "reguler", label: "Reguler", cost: 15_000, eta: "3–5 hari" },
  { value: "ekspres", label: "Ekspres", cost: 30_000, eta: "1–2 hari" },
  { value: "instan", label: "Instan", cost: 50_000, eta: "Hari ini" },
];

export const PAYMENT_METHODS: ReadonlyArray<{ value: PaymentMethod; label: string; hint: string }> = [
  { value: "transfer_bank", label: "Transfer Bank / VA", hint: "Bayar dalam 24 jam setelah pesanan dibuat." },
  { value: "ewallet", label: "E-Wallet / QRIS", hint: "Scan QRIS dalam 24 jam setelah pesanan dibuat." },
  { value: "cod", label: "Bayar di Tempat (COD)", hint: "Siapkan uang pas saat kurir tiba." },
];

export const ORDER_STATUSES: ReadonlyArray<{ value: OrderStatus; label: string }> = [
  { value: "menunggu_pembayaran", label: "Menunggu Pembayaran" },
  { value: "diproses", label: "Diproses" },
  { value: "dikirim", label: "Dikirim" },
  { value: "selesai", label: "Selesai" },
  { value: "dibatalkan", label: "Dibatalkan" },
];

export const CATEGORIES = ["Laptop", "PC Rakitan", "Komponen", "Monitor", "Aksesoris", "Jaringan"];

export function statusLabel(status: string): string {
  return ORDER_STATUSES.find((s) => s.value === status)?.label ?? status;
}

export function courierLabel(courier: string): string {
  return COURIERS.find((c) => c.value === courier)?.label ?? courier;
}

export function paymentLabel(method: string): string {
  return PAYMENT_METHODS.find((m) => m.value === method)?.label ?? method;
}

export function shippingCost(courier: Courier): number {
  return COURIERS.find((c) => c.value === courier)?.cost ?? 0;
}

export function cartSubtotal(items: ReadonlyArray<{ price: number; quantity: number }>): number {
  return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
}

export function orderTotal(subtotal: number, shipping: number, discount: number): number {
  return Math.max(subtotal + shipping - discount, 0);
}

export function clampQuantity(quantity: number, stock: number): number {
  return Math.min(Math.max(Math.floor(quantity), 1), Math.max(stock, 1));
}

const rupiah = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });

export function formatRupiah(value: number): string {
  return rupiah.format(value);
}

export function formatDate(value: string): string {
  return new Date(value).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
}

export function errorMessage(error: Error): string {
  return error.message === "" ? "Terjadi kesalahan. Coba lagi." : error.message;
}

const formTextSchema = z.string();

export function formText(form: FormData, key: string): string {
  const result = formTextSchema.safeParse(form.get(key));
  return result.success ? result.data : "";
}
