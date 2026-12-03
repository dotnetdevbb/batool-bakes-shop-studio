import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { getPublicMediaUrls } from "@/lib/store.functions";

export type StorefrontSettings = Tables<"storefront_settings">;
export type Product = Tables<"products">;
export type Category = Tables<"categories">;
export type Review = Tables<"reviews">;

export const storefrontSettingsQuery = queryOptions({
  queryKey: ["storefront", "settings"],
  queryFn: async () => {
    const { data, error } = await supabase.from("storefront_settings").select("*").limit(1).maybeSingle();
    if (error) throw new Error("Store information is temporarily unavailable.");
    return data;
  },
  staleTime: 5 * 60 * 1000,
});

export const categoriesQuery = queryOptions({
  queryKey: ["storefront", "categories"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .eq("is_active", true)
      .order("display_order", { ascending: true })
      .limit(60);
    if (error) throw new Error("Categories are temporarily unavailable.");
    return data ?? [];
  },
  staleTime: 5 * 60 * 1000,
});

export const productsQuery = queryOptions({
  queryKey: ["storefront", "products"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(150);
    if (error) throw new Error("Products are temporarily unavailable.");
    return data ?? [];
  },
  staleTime: 2 * 60 * 1000,
});

export const productBySlugQuery = (slug: string) =>
  queryOptions({
    queryKey: ["storefront", "product", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("slug", slug)
        .eq("is_active", true)
        .maybeSingle();
      if (error) throw new Error("This product is temporarily unavailable.");
      return data;
    },
    staleTime: 2 * 60 * 1000,
  });

export const approvedReviewsQuery = queryOptions({
  queryKey: ["storefront", "approved-reviews"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("reviews")
      .select("*")
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(60);
    if (error) throw new Error("Reviews are temporarily unavailable.");
    return data ?? [];
  },
  staleTime: 2 * 60 * 1000,
});

export const publicMediaQuery = (bucket: "product-images" | "review-images", paths: string[]) => {
  const uniquePaths = [...new Set(paths.filter(Boolean))].sort();
  return queryOptions({
    queryKey: ["storefront", "media", bucket, uniquePaths],
    queryFn: async () => {
      if (uniquePaths.length === 0) return {} as Record<string, string>;
      return getPublicMediaUrls({ data: { bucket, paths: uniquePaths } });
    },
    staleTime: 45 * 60 * 1000,
  });
};

export type JsonRecord = { [key: string]: unknown };
