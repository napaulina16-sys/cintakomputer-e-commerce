import type { ReactNode } from "react";

import { ORDER_STATUSES, statusLabel } from "@/lib/shop";
import type { OrderStatus } from "@/lib/shop";

const styles = {
  menunggu_pembayaran: "bg-warning/25 text-warning-foreground",
  diproses: "bg-chart-5/15 text-chart-5",
  dikirim: "bg-accent/15 text-accent",
  selesai: "bg-success/15 text-success",
  dibatalkan: "bg-destructive/10 text-destructive",
} satisfies Record<OrderStatus, string>;

function styleFor(status: string): string {
  const known = ORDER_STATUSES.find((s) => s.value === status);
  return known === undefined ? "bg-muted" : styles[known.value];
}

export function StatusBadge({ status }: { status: string }): ReactNode {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${styleFor(status)}`}>
      {statusLabel(status)}
    </span>
  );
}
