import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BadgePercent, ShieldCheck, Truck } from "lucide-react";

import { ProductCard } from "@/components/shop/ProductCard";
import { Button } from "@/components/ui/button";
import { productsQuery } from "@/lib/queries";
import { CATEGORIES } from "@/lib/shop";

const featured = productsQuery({ q: "", category: "", sort: "" });

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CINTA COMPUTER — Toko Laptop & Komputer" },
      { name: "description", content: "Laptop, PC rakitan, komponen, monitor, dan aksesoris original dengan harga jujur." },
      { property: "og:title", content: "CINTA COMPUTER — Toko Laptop & Komputer" },
      { property: "og:description", content: "Laptop, PC rakitan, komponen, monitor, dan aksesoris original." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(featured),
  component: Index,
});

function Index() {
  const { data: products } = useSuspenseQuery(featured);

  return (
    <>
      <section className="bg-hero text-primary-foreground">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 md:grid-cols-[1.2fr_1fr] md:py-24">
          <div>
            <p className="inline-flex rounded-full border border-primary-foreground/20 px-3 py-1 text-xs uppercase tracking-widest text-primary-foreground/80">
              Toko komputer terpercaya
            </p>
            <h1 className="mt-5 text-4xl font-bold leading-tight sm:text-5xl md:text-6xl">
              Rakit mimpi digitalmu, <span className="text-accent">mulai hari ini.</span>
            </h1>
            <p className="mt-5 max-w-lg text-primary-foreground/75">
              Laptop, PC rakitan, komponen, hingga aksesoris — stok real-time, harga jelas, dan pengiriman cepat ke
              seluruh Indonesia.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="bg-accent text-accent-foreground hover:bg-accent/90">
                <Link to="/produk">
                  Belanja Sekarang <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary-foreground/10"
              >
                <Link to="/auth">Buat Akun</Link>
              </Button>
            </div>
          </div>
          <div className="hidden overflow-hidden rounded-2xl border border-primary-foreground/10 md:block">
            <img
              src="https://images.unsplash.com/photo-1587202372775-e229f172b9d7?w=1000&q=80"
              alt="PC gaming dengan lampu RGB"
              fetchPriority="high"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-4 px-4 py-10 sm:grid-cols-3 sm:px-6">
        {[
          { icon: ShieldCheck, title: "Garansi resmi", text: "Semua produk original dan bergaransi." },
          { icon: Truck, title: "Kirim hari ini", text: "Kurir Reguler, Ekspres, atau Instan." },
          { icon: BadgePercent, title: "Promo tiap minggu", text: "Pakai kode HEMAT10 atau GRATISONGKIR." },
        ].map((item) => (
          <div key={item.title} className="flex gap-3 rounded-xl border bg-card p-4">
            <item.icon className="h-6 w-6 shrink-0 text-accent" />
            <div>
              <p className="font-medium">{item.title}</p>
              <p className="text-sm text-muted-foreground">{item.text}</p>
            </div>
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <h2 className="text-2xl font-bold">Kategori</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {CATEGORIES.map((category) => (
            <Link
              key={category}
              to="/produk"
              search={{ category }}
              className="rounded-full border bg-card px-4 py-2 text-sm font-medium transition hover:border-accent hover:text-accent"
            >
              {category}
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-2xl font-bold">Produk terbaru</h2>
          <Link to="/produk" className="text-sm font-medium text-accent hover:underline">
            Lihat semua
          </Link>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {products.slice(0, 8).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
    </>
  );
}
