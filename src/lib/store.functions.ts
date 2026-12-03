import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";

const publicMediaInput = z.object({
  bucket: z.enum(["product-images", "review-images"]),
  paths: z.array(z.string().trim().min(1).max(500)).max(80),
});

const guestUploadInput = z.object({
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
  size: z.number().int().positive().max(5 * 1024 * 1024),
});

function safePath(path: string) {
  return !path.startsWith("/") && path.split("/").every((part) => part !== ".." && part !== ".");
}

export const getPublicMediaUrls = createServerFn({ method: "GET" })
  .inputValidator((input) => publicMediaInput.parse(input))
  .handler(async ({ data }) => {
    const requested = [...new Set(data.paths.filter(safePath))];
    if (requested.length === 0) return {} as Record<string, string>;

    const projectUrl = process.env["SUPABASE_URL"];
    const publishableKey = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!projectUrl || !publishableKey) throw new Error("Store images are temporarily unavailable.");

    const publicClient = createClient<Database>(projectUrl, publishableKey, {
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => {
          const headers = new Headers(
            typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined,
          );
          if (init?.headers) new Headers(init.headers).forEach((value, key) => headers.set(key, value));
          if (publishableKey.startsWith("sb_") && headers.get("Authorization") === `Bearer ${publishableKey}`) {
            headers.delete("Authorization");
          }
          headers.set("apikey", publishableKey);
          return fetch(input, { ...init, headers });
        },
      },
    });

    const allowed = new Set<string>();
    if (data.bucket === "product-images") {
      const [products, categories, settings] = await Promise.all([
        publicClient.from("products").select("image_paths").eq("is_active", true).limit(200),
        publicClient.from("categories").select("image_path").eq("is_active", true).limit(100),
        publicClient
          .from("storefront_settings")
          .select("logo_path,hero_image_path,about_image_path")
          .limit(1),
      ]);
      if (products.error || categories.error || settings.error) {
        throw new Error("Store images are temporarily unavailable.");
      }
      for (const product of products.data ?? []) {
        for (const path of product.image_paths ?? []) allowed.add(path);
      }
      for (const category of categories.data ?? []) {
        if (category.image_path) allowed.add(category.image_path);
      }
      const storefront = settings.data?.[0];
      for (const path of [storefront?.logo_path, storefront?.hero_image_path, storefront?.about_image_path]) {
        if (path) allowed.add(path);
      }
    } else {
      const { data: reviews, error } = await publicClient
        .from("reviews")
        .select("image_paths")
        .eq("status", "approved")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw new Error("Review photos are temporarily unavailable.");
      for (const review of reviews ?? []) {
        for (const path of review.image_paths ?? []) allowed.add(path);
      }
    }

    const authorizedPaths = requested.filter((path) => allowed.has(path));
    if (authorizedPaths.length === 0) return {} as Record<string, string>;

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: signedFiles, error } = await supabaseAdmin.storage
      .from(data.bucket)
      .createSignedUrls(authorizedPaths, 60 * 60);
    if (error || !signedFiles) throw new Error("Store images are temporarily unavailable.");

    const urls: Record<string, string> = {};
    for (const file of signedFiles) {
      if (file.path && file.signedUrl) urls[file.path] = file.signedUrl;
    }
    return urls;
  });

export const createGuestReviewUploadUrl = createServerFn({ method: "POST" })
  .inputValidator((input) => guestUploadInput.parse(input))
  .handler(async ({ data }) => {
    const extensionByType = {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
    } as const;
    const path = `pending/${crypto.randomUUID()}.${extensionByType[data.mimeType]}`;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: upload, error } = await supabaseAdmin.storage
      .from("review-images")
      .createSignedUploadUrl(path, { upsert: false });
    if (error || !upload) throw new Error("A review photo could not be prepared.");
    return { path: upload.path, token: upload.token };
  });
