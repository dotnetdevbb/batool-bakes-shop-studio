import { ArrowUpRight, CakeSlice, Sparkles } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Badge } from "@/components/ui/badge";
import type { Product } from "@/lib/store-data";
import { formatPrice } from "@/lib/bakery";

export function ProductCard({ product, imageUrls }: { product: Product; imageUrls: Record<string, string> }) {
  const path = product.image_paths.at(0);
  const imageUrl = path ? imageUrls[path] : undefined;
  return (
    <article className="group min-w-0">
      <Link to="/products/$slug" params={{ slug: product.slug }} className="block overflow-hidden rounded-md bg-secondary/40">
        <div className="relative aspect-[4/5]">
          {imageUrl ? (
            <img className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" src={imageUrl} alt={product.name} loading="lazy" />
          ) : (
            <div className="grid h-full place-items-center text-secondary-foreground">
              <div className="flex flex-col items-center gap-3 text-center">
                <CakeSlice className="size-9" aria-hidden="true" />
                <span className="text-xs">Photo coming soon</span>
              </div>
            </div>
          )}
          {(product.is_bestseller || product.is_new_arrival) && (
            <Badge className="absolute left-3 top-3 border-0 bg-background/90 text-foreground">
              {product.is_new_arrival ? "New" : "Bestseller"}
            </Badge>
          )}
          {!product.is_available && (
            <span className="absolute bottom-3 left-3 rounded-sm bg-background/90 px-2.5 py-1 text-xs text-muted-foreground">Currently unavailable</span>
          )}
        </div>
      </Link>
      <div className="flex items-start justify-between gap-4 pt-3">
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-[0.12em] text-muted-foreground">{product.category_name || "Bakery"}</p>
          <Link to="/products/$slug" params={{ slug: product.slug }} className="mt-1 block font-display text-xl leading-tight hover:text-primary">
            {product.name}
          </Link>
          <p className="mt-1 text-sm font-medium">{formatPrice(product.price)}</p>
        </div>
        <Link
          to="/products/$slug"
          params={{ slug: product.slug }}
          className="grid size-9 shrink-0 place-items-center rounded-full border border-border transition-colors hover:border-primary hover:text-primary"
          aria-label={`View ${product.name}`}
        >
          {product.is_featured ? <Sparkles className="size-4" aria-hidden="true" /> : <ArrowUpRight className="size-4" aria-hidden="true" />}
        </Link>
      </div>
    </article>
  );
}
