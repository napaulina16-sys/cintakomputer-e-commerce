import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Search, SlidersHorizontal, Sparkles } from "lucide-react";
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
  return `rounded-full border px-4 py-2 text-sm font-bold transition ${
    active
      ? "border-primary bg-primary text-primary-foreground shadow-sm"
      : "bg-card text-muted-foreground hover:border-primary/40 hover:bg-secondary hover:text-primary"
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
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <section className="bg-hero relative isolate overflow-hidden rounded-[2rem] px-6 py-8 text-primary-foreground shadow-soft sm:px-10 sm:py-10">
        <div className="bg-dots absolute inset-0 -z-10 opacity-40" />
        <div className="absolute -right-8 -top-12 -z-10 h-40 w-40 rounded-full border-[24px] border-accent/35" />
        <p className="inline-flex items-center gap-2 rounded-full bg-primary-foreground/10 px-3 py-1.5 text-xs font-bold">
          <Sparkles className="h-4 w-4 text-accent" /> Katalog Produk
        </p>
        <h1 className="mt-4 max-w-2xl text-3xl font-bold leading-tight sm:text-4xl">Temukan perangkat favoritmu.</h1>
        <p className="mt-3 max-w-xl text-sm leading-6 text-primary-foreground/75 sm:text-base">
          Dari laptop harian sampai komponen upgrade, semua bisa kamu temukan di sini.
        </p>
      </section>

      <div className="relative z-10 mx-3 -mt-5 rounded-2xl border bg-card p-3 shadow-soft sm:mx-6">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
          <label className="relative">
            <span className="sr-only">Cari produk</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-primary" />
            <Input
              value={text}
              onChange={(e) => {
                setText(e.target.value);
              }}
              placeholder="Cari laptop, SSD, keyboard…"
              className="h-12 rounded-xl border-transparent bg-secondary/60 pl-11 pr-4 font-medium shadow-none focus-visible:border-primary/30"
            />
          </label>
          <label className="relative">
            <span className="sr-only">Urutkan produk</span>
            <SlidersHorizontal className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-primary" />
            <select
              aria-label="Urutkan"
              value={search.sort}
              onChange={(e) => {
                void navigate({ search: (prev) => ({ ...prev, sort: e.target.value === "" ? undefined : e.target.value }) });
              }}
              className="h-12 w-full rounded-xl border border-transparent bg-secondary/60 pl-10 pr-9 text-sm font-bold text-foreground outline-none transition focus:border-primary/40 sm:w-auto"
            >
              <option value="">Terbaru</option>
              <option value="harga-naik">Harga terendah</option>
              <option value="harga-turun">Harga tertinggi</option>
            </select>
          </label>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-2" aria-label="Filter kategori">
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

      <div className="mt-7 flex items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold">{search.category === "" ? "Semua produk" : search.category}</h2>
          <p className="mt-1 text-sm text-muted-foreground">Pilih yang paling cocok untuk kebutuhanmu.</p>
        </div>
        <span className="shrink-0 rounded-full bg-secondary px-3 py-1.5 text-xs font-extrabold text-primary sm:text-sm">
          {products.length} produk
        </span>
      </div>
      {products.length === 0 ? (
        <div className="mt-6 rounded-3xl border border-dashed bg-card p-12 text-center shadow-soft">
          <Search className="mx-auto h-10 w-10 text-muted-foreground" />
          <p className="mt-4 font-bold">Belum menemukan yang cocok</p>
          <p className="mt-1 text-sm text-muted-foreground">Coba kata kunci atau kategori lain.</p>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
