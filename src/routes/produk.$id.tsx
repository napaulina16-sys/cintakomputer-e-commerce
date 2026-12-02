import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, Minus, Plus, ShoppingCart } from "lucide-react";
import { useState } from "react";

import { ProductImage } from "@/components/shop/ProductCard";
import { Button } from "@/components/ui/button";
import { useAddToCart } from "@/hooks/use-cart";
import { productQuery } from "@/lib/queries";
import { clampQuantity, formatRupiah } from "@/lib/shop";

export const Route = createFileRoute("/produk/$id")({
  loader: async ({ context, params }) => {
    const product = await context.queryClient.ensureQueryData(productQuery(params.id));
    if (product === null) {
      throw notFound();
    }
    return { name: product.name, description: product.description };
  },
  head: ({ loaderData }) => ({
    meta:
      loaderData === undefined
        ? [{ title: "Produk — CINTA COMPUTER" }, { name: "robots", content: "noindex" }]
        : [
            { title: `${loaderData.name} — CINTA COMPUTER` },
            { name: "description", content: loaderData.description.slice(0, 150) },
            { property: "og:title", content: loaderData.name },
            { property: "og:description", content: loaderData.description.slice(0, 150) },
            { property: "og:type", content: "product" },
            { name: "twitter:card", content: "summary_large_image" },
          ],
  }),
  errorComponent: () => <p className="p-10 text-center">Produk gagal dimuat. Muat ulang halaman.</p>,
  notFoundComponent: () => (
    <div className="p-10 text-center">
      <p>Produk tidak ditemukan.</p>
      <Link to="/produk" className="text-accent underline">
        Kembali ke katalog
      </Link>
    </div>
  ),
  component: ProductDetail,
});

function ProductDetail() {
  const { id } = Route.useParams();
  const { data } = useSuspenseQuery(productQuery(id));
  const addToCart = useAddToCart();
  const [qty, setQty] = useState(1);

  if (data === null) {
    return null;
  }
  const product = data;
  const soldOut = product.stock <= 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Link to="/produk" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Katalog
      </Link>
      <div className="mt-4 grid gap-8 md:grid-cols-2">
        <div className="overflow-hidden rounded-2xl border bg-card">
          <ProductImage product={product} className="aspect-square h-full w-full" />
        </div>
        <div>
          <p className="text-sm font-medium text-accent">{product.category}</p>
          <h1 className="mt-1 text-3xl font-bold">{product.name}</h1>
          <p className="mt-4 font-display text-3xl font-bold">{formatRupiah(product.price)}</p>
          <p className={`mt-2 text-sm ${soldOut ? "text-destructive" : "text-success"}`}>
            {soldOut ? "Stok habis" : `Tersedia — stok ${product.stock}`}
          </p>
          <p className="mt-6 whitespace-pre-line leading-relaxed text-muted-foreground">{product.description}</p>
          {!soldOut && (
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <div className="flex items-center rounded-lg border">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Kurangi"
                  onClick={() => {
                    setQty(clampQuantity(qty - 1, product.stock));
                  }}
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <span className="w-10 text-center font-medium" aria-label="Jumlah">
                  {qty}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Tambah"
                  onClick={() => {
                    setQty(clampQuantity(qty + 1, product.stock));
                  }}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <Button
                size="lg"
                disabled={addToCart.isPending}
                onClick={() => {
                  addToCart.mutate({ product, quantity: qty });
                }}
              >
                <ShoppingCart className="h-4 w-4" /> Tambah ke Keranjang
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
