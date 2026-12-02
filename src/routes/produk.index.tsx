import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { z } from "zod";

import { ProductCard } from "@/components/shop/ProductCard";
import { Input } from "@/components/ui/input";
import { productsQuery } from "@/lib/queries";
import { CATEGORIES } from "@/lib/shop";

const searchSchema = z.object({
  q: z.coerce.string().optional(),
  category: z.coerce.string().optional(),
  sort: z.coerce.string().optional(),
});

function chipClass(active: boolean): string {
  return `rounded-full border px-4 py-1.5 text-sm font-medium transition ${
    active ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-accent"
  }`;
}

export const Route = createFileRoute("/produk/")({
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({ q: search.q ?? "", category: search.category ?? "", sort: search.sort ?? "" }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(productsQuery(deps)),
  head: () => ({
    meta: [
      { title: "Katalog Produk — CINTA COMPUTER" },
      { name: "description", content: "Cari dan filter laptop, PC, komponen, monitor, dan aksesoris." },
      { property: "og:title", content: "Katalog Produk — CINTA COMPUTER" },
      { property: "og:description", content: "Cari dan filter laptop, PC, komponen, monitor, dan aksesoris." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Catalog,
});

function Catalog() {
  const raw = Route.useSearch();
  const search = { q: raw.q ?? "", category: raw.category ?? "", sort: raw.sort ?? "" };
  const navigate = useNavigate({ from: "/produk/" });
  const { data: products } = useSuspenseQuery(productsQuery(search));
  const [text, setText] = useState(search.q);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (text !== search.q) {
        void navigate({ search: (prev) => ({ ...prev, q: text === "" ? undefined : text }), replace: true });
      }
    }, 350);
    return () => {
      clearTimeout(timer);
    };
  }, [text, search.q, navigate]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-bold">Katalog Produk</h1>
      <div className="mt-6 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
        <label className="relative">
          <span className="sr-only">Cari produk</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={text}
            onChange={(e) => {
              setText(e.target.value);
            }}
            placeholder="Cari laptop, SSD, keyboard…"
            className="h-11 pl-9"
          />
        </label>
        <select
          aria-label="Urutkan"
          value={search.sort}
          onChange={(e) => {
            void navigate({ search: (prev) => ({ ...prev, sort: e.target.value === "" ? undefined : e.target.value }) });
          }}
          className="h-11 rounded-md border border-input bg-card px-3 text-sm"
        >
          <option value="">Terbaru</option>
          <option value="harga-naik">Harga terendah</option>
          <option value="harga-turun">Harga tertinggi</option>
        </select>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          className={chipClass(search.category === "")}
          onClick={() => {
            void navigate({ search: (prev) => ({ ...prev, category: undefined }) });
          }}
        >
          Semua
        </button>
        {CATEGORIES.map((category) => (
          <button
            key={category}
            type="button"
            className={chipClass(search.category === category)}
            onClick={() => {
              void navigate({ search: (prev) => ({ ...prev, category }) });
            }}
          >
            {category}
          </button>
        ))}
      </div>
      <p className="mt-6 text-sm text-muted-foreground">{products.length} produk ditemukan</p>
      {products.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed p-12 text-center text-muted-foreground">
          Tidak ada produk yang cocok. Coba kata kunci atau kategori lain.
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
