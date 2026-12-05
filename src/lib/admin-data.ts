import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type AdminWorkspaceData = {
  products: Tables<"products">[];
  categories: Tables<"categories">[];
  reviews: Tables<"reviews">[];
  orders: Tables<"orders">[];
  settings: Tables<"site_settings"> | null;
};

export const adminWorkspaceQuery = queryOptions({
  queryKey: ["admin", "workspace"],
  queryFn: async (): Promise<AdminWorkspaceData> => {
    const [products, categories, reviews, orders, settings] = await Promise.all([
      supabase.from("products").select("*").order("created_at", { ascending: false }).limit(200),
      supabase.from("categories").select("*").order("display_order", { ascending: true }).limit(100),
      supabase.from("reviews").select("*").order("created_at", { ascending: false }).limit(200),
      supabase.from("orders").select("*").order("created_at", { ascending: false }).limit(200),
      supabase.from("site_settings").select("*").eq("id", 1).maybeSingle(),
    ]);
    if (products.error || categories.error || reviews.error || orders.error || settings.error) {
      throw new Error("Studio information could not be loaded. Please try again.");
    }
    return {
      products: products.data ?? [],
      categories: categories.data ?? [],
      reviews: reviews.data ?? [],
      orders: orders.data ?? [],
      settings: settings.data,
    };
  },
  staleTime: 30 * 1000,
});
