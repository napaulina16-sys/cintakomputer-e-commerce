import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { LayoutDashboard, LogOut, Menu, Package, ShoppingCart, User, X, Laptop } from "lucide-react";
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

  const linkClass = "rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition hover:text-foreground";
  const activeClass = "bg-secondary text-foreground";

  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
        <Link to="/" className="flex shrink-0 items-center gap-2 font-display font-bold">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Laptop className="h-5 w-5" />
          </span>
          <span className="text-lg tracking-tight">
            CINTA <span className="text-accent">COMPUTER</span>
          </span>
        </Link>

        <nav className="ml-4 hidden items-center gap-1 md:flex">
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

        <div className="ml-auto flex items-center gap-1">
          <Link
            to="/keranjang"
            aria-label="Keranjang"
            className="relative rounded-lg p-2 text-muted-foreground transition hover:bg-secondary hover:text-foreground"
          >
            <ShoppingCart className="h-5 w-5" />
            {cartCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-accent-foreground">
                {cartCount}
              </span>
            )}
          </Link>

          {user === null ? (
            <Button asChild size="sm" className="ml-1">
              <Link to="/auth">Masuk</Link>
            </Button>
          ) : (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Menu akun">
                  <User className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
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
            className="md:hidden"
            aria-label="Buka menu"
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
          className="flex flex-col gap-1 border-t px-4 py-3 md:hidden"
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
    <footer className="mt-16 border-t bg-primary text-primary-foreground">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 sm:grid-cols-3 sm:px-6">
        <div>
          <p className="font-display text-lg font-bold">
            CINTA <span className="text-accent">COMPUTER</span>
          </p>
          <p className="mt-2 text-sm text-primary-foreground/70">
            Laptop, PC rakitan, komponen, dan aksesoris original dengan garansi resmi.
          </p>
        </div>
        <div className="text-sm text-primary-foreground/70">
          <p className="font-medium text-primary-foreground">Belanja</p>
          <p className="mt-2">Pengiriman Reguler, Ekspres, Instan</p>
          <p>Transfer Bank, E-Wallet/QRIS, COD</p>
        </div>
        <p className="text-sm text-primary-foreground/70 sm:text-right">© {new Date().getFullYear()} CINTA COMPUTER</p>
      </div>
    </footer>
  );
}
