import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  BadgePercent,
  Check,
  Cpu,
  HardDrive,
  Laptop,
  Monitor,
  Mouse,
  Package,
  ShieldCheck,
  Sparkles,
  Truck,
  Wifi,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { ProductCard } from "@/components/shop/ProductCard";
import { Button } from "@/components/ui/button";
import { productsQuery } from "@/lib/queries";
import { CATEGORIES } from "@/lib/shop";
import computerPhoto from "@/assets/computer-5.jpg.asset.json";

const featured = productsQuery({ q: "", category: "", sort: "" });

function categoryIcon(category: string): LucideIcon {
  switch (category) {
    case "Laptop": return Laptop;
    case "PC Rakitan": return Monitor;
    case "Komponen": return Cpu;
    case "Monitor": return Monitor;
    case "Aksesoris": return Mouse;
    case "Jaringan": return Wifi;
    default: return Package;
  }
}

function categoryDescription(category: string): string {
  switch (category) {
    case "Laptop": return "Kerja & belajar";
    case "PC Rakitan": return "Rakit sesuai gaya";
    case "Komponen": return "Upgrade performa";
    case "Monitor": return "Visual lebih hidup";
    case "Aksesoris": return "Lengkapi setup";
    case "Jaringan": return "Koneksi ngebut";
    default: return "Lihat pilihan produk";
  }
}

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
      <section className="bg-hero relative isolate overflow-hidden text-primary-foreground">
        <div className="bg-dots absolute inset-0 -z-10 opacity-45" />
        <div className="absolute -left-20 bottom-0 -z-10 h-56 w-56 rounded-full bg-highlight/15 blur-3xl" />
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[1.05fr_0.95fr] lg:py-20">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-primary-foreground/20 bg-primary-foreground/10 px-4 py-2 text-xs font-bold tracking-wide">
              <Sparkles className="h-4 w-4 text-accent" /> Belanja teknologi makin seru
            </p>
            <h1 className="mt-6 text-4xl font-bold leading-[1.08] sm:text-5xl lg:text-6xl">
              Gear baru.
              <span className="mt-1 block text-accent">Semangat baru.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-primary-foreground/80 sm:text-lg">
              Laptop, PC rakitan, komponen, dan aksesoris pilihan untuk kerja, gaming, serta kreasi. Pilih yang kamu suka, kami siap kirim.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="h-12 rounded-full bg-accent px-6 font-extrabold text-accent-foreground shadow-lift hover:bg-accent/90">
                <Link to="/produk">
                  Jelajahi Produk <ArrowRight className="h-5 w-5" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-12 rounded-full border-primary-foreground/30 bg-primary-foreground/5 px-6 font-bold text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground"
              >
                <Link to="/auth">Buat Akun</Link>
              </Button>
            </div>
            <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-primary-foreground/80">
              <span className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-accent" /> Produk original</span>
              <span className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-accent" /> Stok real-time</span>
              <span className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-accent" /> Harga transparan</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-lg lg:mx-0">
            <div className="absolute -right-4 -top-4 h-32 w-32 rounded-[2rem] bg-highlight" />
            <div className="absolute -bottom-5 -left-4 h-28 w-28 rounded-full border-[14px] border-accent/70" />
            <div className="relative overflow-hidden rounded-[2rem] border-4 border-primary-foreground/15 bg-card p-2 shadow-lift">
              <img
                src={computerPhoto.url}
                alt="Komputer gaming dengan pencahayaan RGB"
                fetchPriority="high"
                className="aspect-[4/3] w-full rounded-[1.5rem] object-cover"
              />
              <div className="absolute left-5 top-5 rounded-2xl bg-card/95 px-4 py-3 text-card-foreground shadow-soft backdrop-blur">
                <p className="text-xs font-semibold text-muted-foreground">Pilihan di toko</p>
                <p className="font-display text-xl font-bold text-primary">{products.length} produk</p>
              </div>
              <div className="absolute bottom-5 right-5 flex items-center gap-3 rounded-2xl bg-accent px-4 py-3 text-accent-foreground shadow-soft">
                <ShieldCheck className="h-6 w-6" />
                <div>
                  <p className="text-xs font-medium">Belanja tenang</p>
                  <p className="text-sm font-extrabold">Garansi resmi</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="relative z-10 mx-auto -mt-6 max-w-7xl px-4 sm:px-6" aria-label="Keunggulan toko">
        <div className="grid gap-3 rounded-3xl border bg-card p-3 shadow-soft sm:grid-cols-3">
          {[
            { icon: ShieldCheck, title: "Original & bergaransi", text: "Produk resmi, belanja lebih tenang.", color: "bg-secondary text-primary" },
            { icon: Truck, title: "Pilih kecepatan kirim", text: "Reguler, Ekspres, atau Instan.", color: "bg-accent/20 text-accent-foreground" },
            { icon: BadgePercent, title: "Promo makin hemat", text: "Gunakan kode promo saat checkout.", color: "bg-highlight/35 text-highlight-foreground" },
          ].map((item) => (
            <div key={item.title} className="flex items-center gap-3 rounded-2xl p-3">
              <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${item.color}`}>
                <item.icon className="h-6 w-6" />
              </span>
              <div>
                <p className="font-bold">{item.title}</p>
                <p className="mt-0.5 text-xs leading-5 text-muted-foreground sm:text-sm">{item.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-primary">Pilih kategorimu</p>
            <h2 className="mt-2 text-2xl font-bold sm:text-3xl">Apa yang kamu cari hari ini?</h2>
          </div>
          <p className="text-sm text-muted-foreground">Enam kategori, banyak kemungkinan.</p>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {CATEGORIES.map((category) => {
            const Icon = categoryIcon(category);
            return (
              <Link
                key={category}
                to="/produk"
                search={{ category }}
                className="group rounded-3xl border bg-card p-4 shadow-soft transition duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lift"
              >
                <div className="flex items-start justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-secondary text-primary transition group-hover:bg-primary group-hover:text-primary-foreground">
                    <Icon className="h-5 w-5" />
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-muted-foreground transition group-hover:text-primary" />
                </div>
                <p className="mt-4 font-bold">{category}</p>
                <p className="mt-1 text-xs text-muted-foreground">{categoryDescription(category)}</p>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="rounded-[2rem] bg-secondary/65 p-4 sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.18em] text-primary">
                <HardDrive className="h-4 w-4" /> Baru di toko
              </p>
              <h2 className="mt-2 text-2xl font-bold sm:text-3xl">Pilihan terbaru untuk setup-mu</h2>
            </div>
            <Button asChild variant="outline" className="rounded-full border-primary/20 font-bold text-primary hover:bg-primary hover:text-primary-foreground">
              <Link to="/produk">Lihat semua <ArrowRight className="h-4 w-4" /></Link>
            </Button>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {products.slice(0, 8).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6">
        <div className="relative isolate overflow-hidden rounded-[2rem] bg-accent p-6 text-accent-foreground shadow-soft sm:p-10">
          <div className="bg-dots absolute inset-0 -z-10 opacity-35" />
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 rounded-full bg-card/70 px-3 py-1.5 text-xs font-extrabold">
                <BadgePercent className="h-4 w-4" /> Promo spesial
              </p>
              <h2 className="mt-4 text-2xl font-bold sm:text-3xl">Setup naik level, belanja tetap hemat.</h2>
              <p className="mt-2 text-sm font-medium sm:text-base">Coba kode HEMAT10 atau GRATISONGKIR saat checkout.</p>
            </div>
            <Button asChild size="lg" className="h-12 shrink-0 rounded-full px-6 font-extrabold shadow-lift">
              <Link to="/produk">Belanja Sekarang <ArrowRight className="h-5 w-5" /></Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
