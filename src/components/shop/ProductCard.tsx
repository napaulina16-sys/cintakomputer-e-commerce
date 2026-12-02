import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Package, ShoppingCart } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { useAddToCart } from "@/hooks/use-cart";
import type { Product } from "@/lib/queries";
import { formatRupiah } from "@/lib/shop";

export function ProductImage({ product, className }: { product: Product; className?: string }): ReactNode {
  if (product.image_url === null || product.image_url === "") {
    return (
      <div className={`flex items-center justify-center bg-secondary text-muted-foreground ${className ?? ""}`}>
        <Package className="h-10 w-10" aria-hidden="true" />
      </div>
    );
  }
  return <img src={product.image_url} alt={product.name} loading="lazy" className={`object-cover ${className ?? ""}`} />;
}

export function ProductCard({ product }: { product: Product }): ReactNode {
  const addToCart = useAddToCart();
  const soldOut = product.stock <= 0;

  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl border bg-card shadow-soft transition duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lift">
      <Link
        to="/produk/$id"
        params={{ id: product.id }}
        className="relative block aspect-square overflow-hidden bg-secondary/60"
        aria-label={`Lihat ${product.name}`}
      >
        <ProductImage product={product} className="h-full w-full transition duration-500 group-hover:scale-105" />
        <span className="absolute left-3 top-3 rounded-full bg-card/95 px-3 py-1 text-[11px] font-bold text-primary shadow-sm">
          {product.category}
        </span>
        <span className="absolute bottom-3 right-3 flex h-8 w-8 translate-y-2 items-center justify-center rounded-full bg-primary text-primary-foreground opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          <ArrowUpRight className="h-4 w-4" />
        </span>
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4">
        <Link
          to="/produk/$id"
          params={{ id: product.id }}
          className="line-clamp-2 min-h-10 text-sm font-bold leading-5 transition hover:text-primary sm:min-h-12 sm:text-base sm:leading-6"
        >
          {product.name}
        </Link>
        <p className="font-display text-base font-bold tracking-tight text-primary sm:text-xl">{formatRupiah(product.price)}</p>
        <p className={`flex items-center gap-1.5 text-xs font-medium ${soldOut ? "text-destructive" : "text-muted-foreground"}`}>
          <span className={`h-2 w-2 rounded-full ${soldOut ? "bg-destructive" : "bg-success"}`} />
          {soldOut ? "Stok habis" : `Stok tersedia: ${product.stock}`}
        </p>
        <Button
          className="mt-auto w-full rounded-xl font-bold"
          disabled={soldOut || addToCart.isPending}
          onClick={() => {
            addToCart.mutate({ product, quantity: 1 });
          }}
        >
          <ShoppingCart className="h-4 w-4" />
          {soldOut ? "Habis" : "Tambah"}
        </Button>
      </div>
    </article>
  );
}
