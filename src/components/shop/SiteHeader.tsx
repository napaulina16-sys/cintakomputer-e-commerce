import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { LayoutDashboard, LogOut, Menu, Package, ShoppingCart, Sparkles, User, X, Laptop } from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/hooks/use-auth";
import { useCartCount } from "@/hooks/use-cart";
import { supabase } from "@/integrations/supabase/client";

export function SiteHeader(): ReactNode {
  const { user, isAdmin } = useAuth();
  const cartCount = useCartCount();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const signOut = async (): Promise<void> => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  };

  const linkClass = "rounded-full px-4 py-2 text-sm font-semibold text-muted-foreground transition hover:bg-secondary hover:text-primary";
  const activeClass = "bg-secondary text-primary";

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur-xl">
      <div className="bg-primary px-4 py-2 text-center text-[11px] font-bold tracking-wide text-primary-foreground sm:text-xs">
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-accent" /> Produk original, garansi resmi, dan pengiriman ke seluruh Indonesia
        </span>
      </div>
      <div className="mx-auto flex h-[72px] max-w-7xl items-center gap-3 px-4 sm:px-6">
        <Link to="/" className="flex shrink-0 items-center gap-2.5 font-display font-bold" aria-label="CINTA COMPUTER - Beranda">
          <span className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-soft">
            <Laptop className="h-5 w-5" />
            <span className="absolute -right-1 -top-1 h-3.5 w-3.5 rounded-full border-2 border-background bg-accent" />
          </span>
          <span className="hidden text-lg tracking-tight min-[400px]:block">
            CINTA <span className="text-primary">COMPUTER</span>
          </span>
        </Link>

        <nav className="ml-4 hidden items-center gap-1 md:flex" aria-label="Navigasi utama">
          <Link to="/" className={linkClass} activeProps={{ className: activeClass }} activeOptions={{ exact: true }}>
            Beranda
          </Link>
          <Link to="/produk" className={linkClass} activeProps={{ className: activeClass }}>
            Katalog
          </Link>
          {user !== null && (
            <Link to="/pesanan" className={linkClass} activeProps={{ className: activeClass }}>
              Pesanan Saya
            </Link>
          )}
          {isAdmin && (
            <Link to="/admin" className={linkClass} activeProps={{ className: activeClass }}>
              Dashboard Admin
            </Link>
          )}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Link
            to="/keranjang"
            aria-label="Keranjang"
            className="relative flex h-10 w-10 items-center justify-center rounded-full border bg-card text-foreground shadow-sm transition hover:border-primary/40 hover:text-primary"
          >
            <ShoppingCart className="h-5 w-5" />
            {cartCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-background bg-accent px-1 text-[10px] font-extrabold text-accent-foreground">
                {cartCount}
              </span>
            )}
          </Link>

          {user === null ? (
            <Button asChild size="sm" className="h-10 rounded-full px-5 font-bold">
              <Link to="/auth">Masuk</Link>
            </Button>
          ) : (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" aria-label="Menu akun" className="h-10 w-10 rounded-full">
                  <User className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 rounded-2xl p-2">
                <DropdownMenuLabel className="truncate font-normal text-muted-foreground">{user.email}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/profil">
                    <User className="h-4 w-4" /> Akun Profil
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/pesanan">
                    <Package className="h-4 w-4" /> Pesanan Saya
                  </Link>
                </DropdownMenuItem>
                {isAdmin && (
                  <DropdownMenuItem asChild>
                    <Link to="/admin">
                      <LayoutDashboard className="h-4 w-4" /> Dashboard Admin
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() => {
                    void signOut();
                  }}
                >
                  <LogOut className="h-4 w-4" /> Keluar
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          <Button
            variant="ghost"
            size="icon"
            className="h-10 w-10 rounded-full md:hidden"
            aria-label={open ? "Tutup menu" : "Buka menu"}
            aria-expanded={open}
            onClick={() => {
              setOpen(!open);
            }}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>
      {open && (
        <nav
          className="mx-4 mb-3 flex flex-col gap-1 rounded-2xl border bg-card p-3 shadow-soft md:hidden"
          aria-label="Navigasi seluler"
          onClick={() => {
            setOpen(false);
          }}
        >
          <Link to="/" className={linkClass}>
            Beranda
          </Link>
          <Link to="/produk" className={linkClass}>
            Katalog
          </Link>
          {user !== null && (
            <>
              <Link to="/pesanan" className={linkClass}>
                Pesanan Saya
              </Link>
              <Link to="/profil" className={linkClass}>
                Akun Profil
              </Link>
            </>
          )}
          {isAdmin && (
            <Link to="/admin" className={linkClass}>
              Dashboard Admin
            </Link>
          )}
        </nav>
      )}
    </header>
  );
}

export function SiteFooter(): ReactNode {
  return (
    <footer className="mt-16 bg-primary text-primary-foreground">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div className="sm:col-span-2">
          <Link to="/" className="inline-flex items-center gap-2.5 font-display text-lg font-bold">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
              <Laptop className="h-5 w-5" />
            </span>
            CINTA <span className="text-accent">COMPUTER</span>
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-6 text-primary-foreground/75">
            Perangkat komputer original untuk kerja, gaming, dan kreasi. Harga jelas, stok terbarui, garansi resmi.
          </p>
        </div>
        <div>
          <p className="font-display font-bold text-accent">Jelajahi</p>
          <div className="mt-3 flex flex-col items-start gap-2 text-sm text-primary-foreground/75">
            <Link to="/produk" className="transition hover:text-accent">Semua produk</Link>
            <Link to="/produk" search={{ category: "Laptop" }} className="transition hover:text-accent">Laptop</Link>
            <Link to="/produk" search={{ category: "Komponen" }} className="transition hover:text-accent">Komponen</Link>
            <Link to="/produk" search={{ category: "Aksesoris" }} className="transition hover:text-accent">Aksesoris</Link>
          </div>
        </div>
        <div className="text-sm text-primary-foreground/75">
          <p className="font-display font-bold text-accent">Belanja nyaman</p>
          <p className="mt-3">Pengiriman Reguler, Ekspres, dan Instan</p>
          <p className="mt-1">Transfer Bank, E-Wallet/QRIS, dan COD</p>
          <Link to="/auth" className="mt-4 inline-flex font-semibold text-primary-foreground transition hover:text-accent">
            Masuk atau buat akun
          </Link>
        </div>
      </div>
      <div className="border-t border-primary-foreground/15">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-5 text-xs text-primary-foreground/65 sm:px-6">
          <p>© {new Date().getFullYear()} CINTA COMPUTER</p>
          <p>Teknologi untuk setiap langkahmu.</p>
        </div>
      </div>
    </footer>
  );
}
