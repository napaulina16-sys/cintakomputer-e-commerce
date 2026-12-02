import { describe, expect, it } from "vitest";

import { cartSubtotal, clampQuantity, orderTotal, shippingCost } from "@/lib/shop";

describe("store rules", () => {
  it("charges the courier's shipping cost", () => {
    expect(shippingCost("reguler")).toBe(15_000);
    expect(shippingCost("ekspres")).toBe(30_000);
    expect(shippingCost("instan")).toBe(50_000);
  });

  it("sums price times quantity for the subtotal", () => {
    expect(cartSubtotal([{ price: 100_000, quantity: 2 }, { price: 50_000, quantity: 1 }])).toBe(250_000);
  });

  it("total is subtotal plus shipping minus discount, never below zero", () => {
    expect(orderTotal(250_000, 15_000, 50_000)).toBe(215_000);
    expect(orderTotal(10_000, 0, 50_000)).toBe(0);
  });

  it("never lets quantity exceed stock or drop below one", () => {
    expect(clampQuantity(9, 5)).toBe(5);
    expect(clampQuantity(0, 5)).toBe(1);
  });
});
