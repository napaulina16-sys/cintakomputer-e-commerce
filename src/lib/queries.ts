import { queryOptions } from "@tanstack/react-query";
import type { DataTag, QueryFunction, QueryKey } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { analyticsSchema } from "@/lib/analytics";
import type { AnalyticsData } from "@/lib/analytics";

export type Product = Tables<"products">;
export type Order = Tables<"orders">;
export type OrderItem = Tables<"order_items">;
export type Profile = Tables<"profiles">;
export type CartLine = Tables<"cart_items"> & { products: Product | null };
export type OrderWithItems = Order & { order_items: Array<OrderItem> };

export interface QueryDef<T, K extends QueryKey = Array<string>> {
  queryKey: DataTag<K, T, Error>;
  queryFn?: QueryFunction<T, K>;
}

export interface ProductFilters {
  q: string;
  category: string;
  sort: string;
}

export function productsQuery(filters: ProductFilters): QueryDef<Array<Product>, Array<string | ProductFilters>> {
  return queryOptions({
    queryKey: ["products", filters],
    queryFn: async (): Promise<Array<Product>> => {
      let query = supabase.from("products").select("*");
      const q = filters.q.trim().replaceAll(/[%,()]/gu, " ");
      if (q !== "") {
        query = query.or(`name.ilike.%${q}%,description.ilike.%${q}%`);
      }
      if (filters.category !== "") {
        query = query.eq("category", filters.category);
      }
      if (filters.sort === "harga-naik") {
        query = query.order("price", { ascending: true });
      } else if (filters.sort === "harga-turun") {
        query = query.order("price", { ascending: false });
      } else {
        query = query.order("created_at", { ascending: false });
      }
      const { data, error } = await query;
      if (error !== null) {
        throw new Error(error.message);
      }
      return data;
    },
  });
}

export function productQuery(id: string): QueryDef<Product | null> {
  return queryOptions({
    queryKey: ["product", id],
    queryFn: async (): Promise<Product | null> => {
      const { data, error } = await supabase.from("products").select("*").eq("id", id).maybeSingle();
      if (error !== null) {
        throw new Error(error.message);
      }
      return data;
    },
  });
}

export function cartQuery(userId: string): QueryDef<Array<CartLine>> {
  return queryOptions({
    queryKey: ["cart", userId],
    queryFn: async (): Promise<Array<CartLine>> => {
      const { data, error } = await supabase
        .from("cart_items")
        .select("*, products(*)")
        .eq("user_id", userId)
        .order("created_at");
      if (error !== null) {
        throw new Error(error.message);
      }
      return data;
    },
  });
}

export function myOrdersQuery(userId: string): QueryDef<Array<OrderWithItems>> {
  return queryOptions({
    queryKey: ["orders", "mine", userId],
    queryFn: async (): Promise<Array<OrderWithItems>> => {
      const { data, error } = await supabase
        .from("orders")
        .select("*, order_items(*)")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      if (error !== null) {
        throw new Error(error.message);
      }
      return data;
    },
  });
}

export function orderQuery(id: string): QueryDef<OrderWithItems | null> {
  return queryOptions({
    queryKey: ["order", id],
    queryFn: async (): Promise<OrderWithItems | null> => {
      const { data, error } = await supabase.from("orders").select("*, order_items(*)").eq("id", id).maybeSingle();
      if (error !== null) {
        throw new Error(error.message);
      }
      return data;
    },
  });
}

export function allOrdersQuery(): QueryDef<Array<OrderWithItems>> {
  return queryOptions({
    queryKey: ["orders", "all"],
    queryFn: async (): Promise<Array<OrderWithItems>> => {
      const { data, error } = await supabase
        .from("orders")
        .select("*, order_items(*)")
        .order("created_at", { ascending: false });
      if (error !== null) {
        throw new Error(error.message);
      }
      return data;
    },
  });
}

export function profileQuery(userId: string): QueryDef<(Profile & { avatar_url: string | null }) | null> {
  return queryOptions({
    queryKey: ["profile", userId],
    queryFn: async (): Promise<(Profile & { avatar_url: string | null }) | null> => {
      const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
      if (error !== null) {
        throw new Error(error.message);
      }
      if (data === null) {
        return null;
      }
      if (data.avatar_path === null) {
        return { ...data, avatar_url: null };
      }
      const photo = await supabase.storage.from("profile-photos").createSignedUrl(data.avatar_path, 3600);
      if (photo.error !== null) {
        throw new Error(photo.error.message);
      }
      return { ...data, avatar_url: photo.data.signedUrl };
    },
  });
}

export function profilesQuery(): QueryDef<Array<Profile>> {
  return queryOptions({
    queryKey: ["profiles"],
    queryFn: async (): Promise<Array<Profile>> => {
      const { data, error } = await supabase.from("profiles").select("*");
      if (error !== null) {
        throw new Error(error.message);
      }
      return data;
    },
  });
}

export function adminAnalyticsQuery(days: number): QueryDef<AnalyticsData, Array<string | number>> {
  return queryOptions({
    queryKey: ["admin-analytics", days],
    queryFn: async (): Promise<AnalyticsData> => {
      const { data, error } = await supabase.rpc("admin_analytics", { _days: days });
      if (error !== null) {
        throw new Error(error.message);
      }
      return analyticsSchema.parse(data);
    },
    staleTime: 30_000,
  });
}
