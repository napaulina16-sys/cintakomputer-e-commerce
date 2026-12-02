import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import type { SyntheticEvent } from "react";
import { toast } from "sonner";

import { ProductImage } from "@/components/shop/ProductCard";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { productsQuery } from "@/lib/queries";
import type { Product } from "@/lib/queries";
import { CATEGORIES, errorMessage, formatRupiah, formText } from "@/lib/shop";

const allProducts = productsQuery({ q: "", category: "", sort: "" });

export const Route = createFileRoute("/_authenticated/admin/produk")({
  loader: ({ context }) => context.queryClient.ensureQueryData(allProducts),
  head: () => ({ meta: [
    { title: "Kelola Produk — CINTA COMPUTER" },
    { name: "description", content: "Kelola katalog, harga, dan stok produk CINTA COMPUTER." },
    { property: "og:title", content: "Kelola Produk — CINTA COMPUTER" },
    { property: "og:description", content: "Kelola katalog, harga, dan stok produk CINTA COMPUTER." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: AdminProducts,
});

interface ProductForm {
  name: string;
  description: string;
  price: number;
  stock: number;
  category: string;
  image_url: string | null;
}

function AdminProducts() {
  const queryClient = useQueryClient();
  const { data: products } = useSuspenseQuery(allProducts);
  const [editing, setEditing] = useState<Product | "new" | null>(null);
  const [formError, setFormError] = useState("");

  const refresh = async (): Promise<void> => {
    await queryClient.invalidateQueries({ queryKey: ["products"] });
    await queryClient.invalidateQueries({ queryKey: ["product"] });
  };

  const save = useMutation({
    mutationFn: async (values: ProductForm) => {
      const { error } =
        editing === "new" || editing === null
          ? await supabase.from("products").insert(values)
          : await supabase.from("products").update({ ...values, updated_at: new Date().toISOString() }).eq("id", editing.id);
      if (error !== null) {
        throw new Error(error.message);
      }
    },
    onSuccess: async () => {
      toast.success(editing === "new" ? "Produk berhasil ditambahkan" : "Produk berhasil diperbarui");
      setEditing(null);
      await refresh();
    },
    onError: (e) => {
      setFormError(errorMessage(e));
    },
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("products").delete().eq("id", id);
      if (error !== null) {
        throw new Error(error.message);
      }
    },
    onSuccess: async () => {
      toast.success("Produk dihapus");
      await refresh();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const onSubmit = (e: SyntheticEvent<HTMLFormElement>): void => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const image = formText(fd, "image_url").trim();
    const values: ProductForm = {
      name: formText(fd, "name").trim(),
      description: formText(fd, "description").trim(),
      price: Number(formText(fd, "price")),
      stock: Number(formText(fd, "stock")),
      category: formText(fd, "category"),
      image_url: image === "" ? null : image,
    };
    setFormError("");
    if (values.name.length < 3) {
      setFormError("Nama produk minimal 3 karakter.");
      return;
    }
    if (!Number.isFinite(values.price) || values.price <= 0) {
      setFormError("Harga harus berupa angka lebih dari 0.");
      return;
    }
    if (!Number.isInteger(values.stock) || values.stock < 0) {
      setFormError("Stok harus bilangan bulat 0 atau lebih.");
      return;
    }
    if (values.category === "") {
      setFormError("Pilih kategori.");
      return;
    }
    if (values.image_url !== null && !/^https:\/\/\S+$/u.test(values.image_url)) {
      setFormError("URL gambar harus diawali https://");
      return;
    }
    save.mutate(values);
  };

  const current = editing !== null && editing !== "new" ? editing : null;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Kelola Produk ({products.length})</h2>
        <Button
          onClick={() => {
            setFormError("");
            setEditing("new");
          }}
        >
          <Plus className="h-4 w-4" /> Tambah Produk
        </Button>
      </div>
      <div className="mt-4 overflow-x-auto rounded-xl border bg-card">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b text-left text-muted-foreground">
              <th className="p-3 font-medium">Produk</th>
              <th className="p-3 font-medium">Kategori</th>
              <th className="p-3 text-right font-medium">Harga</th>
              <th className="p-3 text-right font-medium">Stok</th>
              <th className="p-3 text-right font-medium">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id} className="border-b last:border-b-0">
                <td className="p-3">
                  <div className="flex items-center gap-3">
                    <ProductImage product={p} className="h-10 w-10 shrink-0 rounded-md" />
                    <span className="line-clamp-2">{p.name}</span>
                  </div>
                </td>
                <td className="p-3">{p.category}</td>
                <td className="p-3 text-right">{formatRupiah(p.price)}</td>
                <td className={`p-3 text-right ${p.stock === 0 ? "font-semibold text-destructive" : ""}`}>{p.stock}</td>
                <td className="p-3 text-right">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Ubah ${p.name}`}
                    onClick={() => {
                      setFormError("");
                      setEditing(p);
                    }}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Hapus ${p.name}`}
                    onClick={() => {
                      if (window.confirm(`Hapus "${p.name}"? Tindakan ini tidak bisa dibatalkan.`)) {
                        remove.mutate(p.id);
                      }
                    }}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) {
            setEditing(null);
          }
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{current === null ? "Tambah Produk" : "Ubah Produk"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={onSubmit} noValidate className="space-y-4" key={current?.id ?? "new"}>
            <div className="space-y-1.5">
              <Label htmlFor="p-name">Nama produk *</Label>
              <Input id="p-name" name="name" defaultValue={current?.name ?? ""} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-desc">Deskripsi</Label>
              <Textarea id="p-desc" name="description" rows={3} defaultValue={current?.description ?? ""} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="p-price">Harga (Rp) *</Label>
                <Input id="p-price" name="price" type="number" min={0} defaultValue={current?.price ?? ""} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-stock">Stok *</Label>
                <Input id="p-stock" name="stock" type="number" min={0} defaultValue={current?.stock ?? 0} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-cat">Kategori *</Label>
              <select
                id="p-cat"
                name="category"
                defaultValue={current?.category ?? ""}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="">Pilih kategori</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-img">URL gambar</Label>
              <Input id="p-img" name="image_url" placeholder="https://…" defaultValue={current?.image_url ?? ""} />
            </div>
            {formError !== "" && (
              <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {formError}
              </p>
            )}
            <Button type="submit" className="w-full" disabled={save.isPending}>
              {save.isPending ? "Menyimpan…" : "Simpan"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
