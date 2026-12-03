import { ArrowUpRight } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { batoolBreads, batoolCakes, batoolPastries } from "@/components/bakery/photos";
import type { Category } from "@/lib/store-data";

const categorySearch = (slug: string) => ({ q: undefined, category: slug, sort: undefined });

export function categoryPhoto(slug: string) {
  if (slug.includes("bread")) return batoolBreads;
  if (slug.includes("pastr") || slug.includes("savour")) return batoolPastries;
  return batoolCakes;
}

export function CategoryCard({ category, imageUrl }: { category: Category; imageUrl?: string }) {
  const image = imageUrl || categoryPhoto(category.slug);
  return (
    <Link
      to="/products"
      search={categorySearch(category.slug)}
      className="group relative block overflow-hidden rounded-md bg-muted"
    >
      <div className="aspect-[4/5] overflow-hidden">
        <img
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
          src={image}
          alt={category.name}
          loading="lazy"
        />
      </div>
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 bg-foreground/80 px-5 py-5 text-background">
        <div>
          <p className="font-display text-2xl">{category.name}</p>
          <p className="mt-1 line-clamp-2 text-xs text-background/80">{category.description}</p>
        </div>
        <ArrowUpRight className="mb-1 size-5 shrink-0" aria-hidden="true" />
      </div>
    </Link>
  );
}
