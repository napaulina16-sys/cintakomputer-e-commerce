import { z } from "zod";

const nullableMoney = z.number().nullable();
const itemSchema = z.object({ id: z.string(), product_id: z.string().nullable(), name: z.string(), quantity: z.number(), price: z.number(), unit_cost: nullableMoney, category: z.string() });
const orderSchema = z.object({ id: z.string(), invoice: z.string(), day: z.string(), status: z.string(), payment_method: z.string(), subtotal: z.number(), total: z.number(), payment_status: z.string(), actual_shipping: nullableMoney, other_costs: nullableMoney, items: z.array(itemSchema) });
export const analyticsSchema = z.object({
  today: z.string(),
  products: z.array(z.object({ id: z.string(), name: z.string(), category: z.string(), stock: z.number(), unit_cost: nullableMoney })),
  orders: z.array(orderSchema),
  visits: z.array(z.object({ day: z.string(), total: z.number(), unique_visitors: z.number(), logged_in: z.number() })),
});
export type AnalyticsData = z.infer<typeof analyticsSchema>;
export type FinanceOrder = z.infer<typeof orderSchema>;

export function moneyInput(value: string): number | null {
  if (value.trim() === "") {
    return null;
  }
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0) {
    throw new Error("Nilai biaya harus 0 atau lebih.");
  }
  return amount;
}

export function realized(order: FinanceOrder): boolean {
  return order.payment_status === "paid" && order.status !== "dibatalkan";
}

export function orderCost(order: FinanceOrder): number | null {
  if (order.items.some((item) => item.unit_cost === null)) {
    return null;
  }
  return order.items.reduce((sum, item) => sum + (item.unit_cost ?? 0) * item.quantity, 0);
}

export function netProfit(order: FinanceOrder): number | null {
  const cost = orderCost(order);
  if (cost === null || order.actual_shipping === null || order.other_costs === null) {
    return null;
  }
  return order.total - cost - order.actual_shipping - order.other_costs;
}

export interface ProfitRow {
  name: string;
  category: string;
  quantity: number;
  cost: number | null;
  revenue: number;
  profit: number | null;
  margin: number | null;
}

function sumKnown(a: number | null, b: number | null): number | null {
  return a === null || b === null ? null : a + b;
}

export function profitRows(orders: Array<FinanceOrder>, group: "product" | "category"): Array<ProfitRow> {
  const result = new Map<string, ProfitRow>();
  for (const order of orders.filter((entry) => realized(entry))) {
    for (const item of order.items) {
      const key = group === "category" ? item.category : `${item.product_id ?? item.name}|${item.category}`;
      const row = result.get(key) ?? { name: group === "category" ? item.category : item.name, category: item.category, quantity: 0, cost: 0, revenue: 0, profit: 0, margin: null };
      const ratio = order.subtotal === 0 ? 0 : item.price * item.quantity / order.subtotal;
      const revenue = order.total * ratio;
      const cost = item.unit_cost === null ? null : item.unit_cost * item.quantity;
      const profit = cost === null || order.actual_shipping === null || order.other_costs === null ? null : revenue - cost - (order.actual_shipping + order.other_costs) * ratio;
      row.quantity += item.quantity;
      row.cost = sumKnown(row.cost, cost);
      row.revenue += revenue;
      row.profit = sumKnown(row.profit, profit);
      row.margin = row.profit === null || row.revenue === 0 ? null : row.profit / row.revenue * 100;
      result.set(key, row);
    }
  }
  return [...result.values()].toSorted((a, b) => b.revenue - a.revenue);
}

export function dayRange(today: string, days: number): Array<string> {
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(`${today}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() - days + 1 + index);
    return date.toISOString().slice(0, 10);
  });
}

export function financialSeries(data: AnalyticsData, days: number, period: "day" | "month"): Array<{ period: string; capital: number | null; revenue: number; profit: number | null; incoming: number; completed: number; transaction: number }> {
  const keys = [...new Set(dayRange(data.today, days).map((day) => period === "day" ? day : day.slice(0, 7)))];
  return keys.map((key) => {
    const orders = data.orders.filter((order) => order.day.startsWith(key));
    const paid = orders.filter((entry) => realized(entry));
    return {
      period: key,
      capital: paid.reduce<number | null>((sum, order) => sumKnown(sum, orderCost(order)), 0),
      revenue: paid.reduce((sum, order) => sum + order.total, 0),
      profit: paid.reduce<number | null>((sum, order) => sumKnown(sum, netProfit(order)), 0),
      incoming: orders.length,
      completed: orders.filter((order) => order.status === "selesai").length,
      transaction: orders.filter((order) => order.status !== "dibatalkan").reduce((sum, order) => sum + order.total, 0),
    };
  });
}