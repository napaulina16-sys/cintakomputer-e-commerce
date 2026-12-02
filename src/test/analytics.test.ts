import { describe, expect, it } from "vitest";

import { dayRange, moneyInput, netProfit, profitRows, realized } from "@/lib/analytics";
import type { FinanceOrder } from "@/lib/analytics";

const order: FinanceOrder = {
  id: "order", invoice: "INV", day: "2026-12-02", status: "selesai", payment_method: "cod", subtotal: 200_000, total: 195_000, payment_status: "paid", actual_shipping: 15_000, other_costs: 5000,
  items: [{ id: "item", product_id: "product", name: "SSD", category: "Komponen", quantity: 2, price: 100_000, unit_cost: 60_000 }],
};
describe("admin financial analytics", () => {
  it("net profit subtracts quantity times capital and all related costs from paid revenue", () => {
    expect(netProfit(order)).toBe(55_000);
  });
  it("does not invent capital or costs for missing records", () => {
    expect(netProfit({ ...order, actual_shipping: null })).toBeNull();
    expect(netProfit({ ...order, items: [{ id: "item", product_id: "product", name: "SSD", category: "Komponen", quantity: 2, price: 100_000, unit_cost: null }] })).toBeNull();
  });
  it("unpaid, refunded and canceled orders do not contribute realized profit", () => {
    expect(realized({ ...order, payment_status: "pending" })).toBe(false);
    expect(realized({ ...order, payment_status: "refunded" })).toBe(false);
    expect(realized({ ...order, status: "dibatalkan" })).toBe(false);
    expect(profitRows([{ ...order, payment_status: "pending" }], "product")).toEqual([]);
  });
  it("product and category margins reconcile to net profit", () => {
    const row = profitRows([order], "category").at(0);
    expect(row?.quantity).toBe(2);
    expect(row?.cost).toBe(120_000);
    expect(row?.profit).toBe(55_000);
    expect(row?.margin).toBeCloseTo(55_000 / 195_000 * 100);
  });
  it("preserves negative profit instead of clamping losses to zero", () => {
    expect(netProfit({ ...order, total: 100_000 })).toBe(-40_000);
  });
  it("accepts explicit zero and keeps blank costs unknown", () => {
    expect(moneyInput("0")).toBe(0);
    expect(moneyInput("")).toBeNull();
    expect(() => moneyInput("-1")).toThrow();
  });
  it("includes precisely 7 days ending at the report date", () => {
    expect(dayRange("2026-12-02", 7)).toEqual(["2026-11-26", "2026-11-27", "2026-11-28", "2026-11-29", "2026-11-30", "2026-12-01", "2026-12-02"]);
  });
});