import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldAlert } from "lucide-react";

import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/akses-ditolak")({
  head: () => ({
    meta: [
      { title: "Akses Ditolak — CINTA COMPUTER" },
      { name: "description", content: "Halaman ini khusus admin." },
      { property: "og:title", content: "Akses Ditolak — CINTA COMPUTER" },
      { property: "og:description", content: "Halaman ini khusus admin." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Denied,
});

function Denied() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-20 text-center">
      <ShieldAlert className="h-12 w-12 text-destructive" />
      <h1 className="mt-4 text-2xl font-bold">Akses ditolak</h1>
      <p className="mt-2 text-muted-foreground">Halaman ini hanya untuk admin. Akun Anda tidak memiliki izin.</p>
      <Button asChild className="mt-6">
        <Link to="/produk">Kembali belanja</Link>
      </Button>
    </div>
  );
}
