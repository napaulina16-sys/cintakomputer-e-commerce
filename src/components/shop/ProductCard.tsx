import { Link } from "@tanstack/react-router";
import { Package, ShoppingCart } from "lucide-react";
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
    <article className="group flex flex-col overflow-hidden rounded-xl border bg-card transition hover:-translate-y-0.5 hover:shadow-lg">
      <Link to="/produk/$id" params={{ id: product.id }} className="relative block aspect-[4/3] overflow-hidden">
        <ProductImage product={product} className="h-full w-full transition duration-500 group-hover:scale-105" />
        <span className="absolute left-3 top-3 rounded-full bg-background/90 px-2.5 py-1 text-xs font-medium">
          {product.category}
        </span>
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <Link to="/produk/$id" params={{ id: product.id }} className="line-clamp-2 font-medium hover:text-accent">
          {product.name}
        </Link>
        <p className="font-display text-lg font-bold">{formatRupiah(product.price)}</p>
        <p className={`text-xs ${soldOut ? "text-destructive" : "text-muted-foreground"}`}>
          {soldOut ? "Stok habis" : `Stok: ${product.stock}`}
        </p>
        <Button
          className="mt-auto"
          disabled={soldOut || addToCart.isPending}
          onClick={() => {
            addToCart.mutate({ product, quantity: 1 });
          }}
        >
          <ShoppingCart className="h-4 w-4" />
          {soldOut ? "Habis" : "Tambah ke Keranjang"}
        </Button>
      </div>
    </article>
  );
}
