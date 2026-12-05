import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type ImageBucket = "product-images" | "review-images";

export async function uploadAdminImage(file: File, folder: string, bucket: ImageBucket = "product-images") {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
    throw new Error("Choose a JPG, PNG, or WebP image up to 5 MB.");
  }
  const extension = file.type === "image/jpeg" ? "jpg" : file.type === "image/png" ? "png" : "webp";
  const path = `${folder}/${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    cacheControl: "3600",
    contentType: file.type,
    upsert: false,
  });
  if (error) throw new Error("The image could not be uploaded. Please try again.");
  return path;
}

export const adminImageUrlsQuery = (bucket: ImageBucket, paths: string[]) => {
  const uniquePaths = [...new Set(paths.filter(Boolean))].sort();
  return queryOptions({
    queryKey: ["admin", "image-urls", bucket, uniquePaths],
    queryFn: async () => {
      if (uniquePaths.length === 0) return {} as Record<string, string>;
      const { data, error } = await supabase.storage.from(bucket).createSignedUrls(uniquePaths, 60 * 60);
      if (error) throw new Error("Private images could not be loaded.");
      const result: Record<string, string> = {};
      for (const file of data ?? []) {
        if (file.path && file.signedUrl) result[file.path] = file.signedUrl;
      }
      return result;
    },
    staleTime: 45 * 60 * 1000,
  });
};
