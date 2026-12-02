import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { UseMutationResult } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";

import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { cartQuery } from "@/lib/queries";
import type { Product } from "@/lib/queries";
import { errorMessage } from "@/lib/shop";

export function useCartCount(): number {
  const { user } = useAuth();
  const { data } = useQuery({ ...cartQuery(user?.id ?? ""), enabled: user !== null });
  return (data ?? []).reduce((sum, line) => sum + line.quantity, 0);
}

export function useAddToCart(): UseMutationResult<void, Error, { product: Product; quantity: number }> {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: async ({ product, quantity }) => {
      if (user === null) {
        toast.info("Silakan masuk dulu untuk berbelanja");
        await navigate({ to: "/auth" });
        return;
      }
      if (product.stock <= 0) {
        throw new Error("Stok produk ini sedang habis");
      }
      const { data: existing } = await supabase
        .from("cart_items")
        .select("id, quantity")
        .eq("user_id", user.id)
        .eq("product_id", product.id)
        .maybeSingle();
      const next = (existing?.quantity ?? 0) + quantity;
      if (next > product.stock) {
        throw new Error(`Jumlah melebihi stok (tersisa ${product.stock})`);
      }
      const { error } =
        existing === null
          ? await supabase.from("cart_items").insert({ user_id: user.id, product_id: product.id, quantity })
          : await supabase.from("cart_items").update({ quantity: next }).eq("id", existing.id);
      if (error !== null) {
        throw new Error(error.message);
      }
      toast.success(`${product.name} masuk keranjang`);
      await queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
    onError: (error) => {
      toast.error(errorMessage(error));
    },
  });
}
