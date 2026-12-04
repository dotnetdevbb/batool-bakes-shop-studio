import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Search, SlidersHorizontal } from "lucide-react";
import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ProductCard } from "@/components/bakery/product-card";
import { StoreShell } from "@/components/bakery/store-shell";
import { RouteError } from "@/components/bakery/route-feedback";
import { categoriesQuery, productsQuery, publicMediaQuery, storefrontSettingsQuery } from "@/lib/store-data";

type SortOrder = "recent" | "price-low" | "price-high";

export const Route = createFileRoute("/products")({
  validateSearch: (search: Record<string, unknown>) => ({
    q: typeof search["q"] === "string" ? search["q"] : undefined,
    category: typeof search["category"] === "string" ? search["category"] : undefined,
    sort: search["sort"] === "price-low" || search["sort"] === "price-high" ? search["sort"] : "recent",
  }),
  loader: ({ context }) => Promise.all([
    context.queryClient.ensureQueryData(storefrontSettingsQuery),
    context.queryClient.ensureQueryData(categoriesQuery),
    context.queryClient.ensureQueryData(productsQuery),
  ]),
  head: () => ({
    meta: [
      { title: "The Bakery | Batool Bakes Studio" },
      { name: "description", content: "Browse the cakes, pastries, savouries, breads, and desserts listed by Batool Bakes Studio." },
      { property: "og:title", content: "The Bakery | Batool Bakes Studio" },
      { property: "og:description", content: "Browse the cakes, pastries, savouries, breads, and desserts listed by Batool Bakes Studio." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProductsPage,
  errorComponent: RouteError,
});

function ProductsPage() {
  const { data: settings } = useSuspenseQuery(storefrontSettingsQuery);
  const { data: categories } = useSuspenseQuery(categoriesQuery);
  const { data: products } = useSuspenseQuery(productsQuery);
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/products" });
  const imagePaths = products.flatMap((product) => product.image_paths);
  const { data: images } = useSuspenseQuery(publicMediaQuery("product-images", imagePaths));
  const visibleProducts = useMemo(() => {
    const query = (search.q ?? "").trim().toLowerCase();
    const filtered = products.filter((product) => {
      const matchesText = !query || `${product.name} ${product.description} ${product.category_name}`.toLowerCase().includes(query);
      const matchesCategory = !search.category || product.category_id === categories.find((category) => category.slug === search.category)?.id;
      return matchesText && matchesCategory;
    });
    return filtered.sort((left, right) => {
      if (search.sort === "price-low") return (left.price ?? Number.POSITIVE_INFINITY) - (right.price ?? Number.POSITIVE_INFINITY);
      if (search.sort === "price-high") return (right.price ?? -1) - (left.price ?? -1);
      return new Date(right.created_at).getTime() - new Date(left.created_at).getTime();
    });
  }, [categories, products, search.category, search.q, search.sort]);

  function updateSearch(next: Partial<typeof search>) {
    void navigate({ search: (previous) => ({ ...previous, ...next }), replace: true });
  }

  return (
    <StoreShell settings={settings}>
      <section className="border-b border-border bg-secondary/25">
        <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 md:py-20">
          <p className="eyebrow">The bakery counter</p>
          <h1 className="section-title mt-3">Made for the moment.</h1>
          <p className="mt-4 max-w-2xl text-sm leading-6 text-muted-foreground">Browse the products currently listed by the studio. Availability and options vary by item.</p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8 md:py-14">
        <div className="grid gap-4 border-b border-border pb-6 md:grid-cols-[minmax(0,1fr)_240px_210px] md:items-end">
          <div className="space-y-2">
            <label htmlFor="product-search" className="text-xs font-medium uppercase tracking-[0.13em] text-muted-foreground">Search the bakery</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input id="product-search" className="pl-9" value={search.q ?? ""} onChange={(event) => updateSearch({ q: event.target.value || undefined })} placeholder="Cakes, pastries, bread…" />
            </div>
          </div>
          <div className="space-y-2">
            <label htmlFor="category-filter" className="text-xs font-medium uppercase tracking-[0.13em] text-muted-foreground">Collection</label>
            <Select value={search.category ?? "all"} onValueChange={(value) => updateSearch({ category: value === "all" ? undefined : value })}>
              <SelectTrigger id="category-filter"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All collections</SelectItem>
                {categories.map((category) => <SelectItem key={category.id} value={category.slug}>{category.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <label htmlFor="sort-products" className="text-xs font-medium uppercase tracking-[0.13em] text-muted-foreground">Sort by</label>
            <Select value={search.sort ?? "recent"} onValueChange={(value) => updateSearch({ sort: value as SortOrder })}>
              <SelectTrigger id="sort-products"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="recent">Recently added</SelectItem>
                <SelectItem value="price-low">Price: low to high</SelectItem>
                <SelectItem value="price-high">Price: high to low</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex items-center justify-between py-5 text-sm text-muted-foreground">
          <span>{visibleProducts.length} {visibleProducts.length === 1 ? "item" : "items"}</span>
          <span className="hidden items-center gap-2 sm:flex"><SlidersHorizontal className="size-4" aria-hidden="true" /> Updated as the menu changes</span>
        </div>

        {visibleProducts.length > 0 ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
            {visibleProducts.map((product) => <ProductCard key={product.id} product={product} imageUrls={images} />)}
          </div>
        ) : products.length > 0 ? (
          <div className="empty-band">
            <h2 className="font-display text-2xl">Nothing matches those filters.</h2>
            <Button className="mt-4" variant="outline" onClick={() => updateSearch({ q: undefined, category: undefined, sort: "recent" })}>Clear filters</Button>
          </div>
        ) : (
          <div className="empty-band">
            <h2 className="font-display text-3xl">The menu is still being prepared.</h2>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-muted-foreground">There are no products listed just yet. Check back soon or contact the studio to ask about availability.</p>
          </div>
        )}
      </section>
    </StoreShell>
  );
}