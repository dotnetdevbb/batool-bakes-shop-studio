import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDownRight, ArrowUpRight, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CategoryCard } from "@/components/bakery/category-card";
import { ProductCard } from "@/components/bakery/product-card";
import { StoreShell } from "@/components/bakery/store-shell";
import { RouteError } from "@/components/bakery/route-feedback";
import { batoolHero, batoolPastries } from "@/components/bakery/photos";
import {
  approvedReviewsQuery,
  categoriesQuery,
  productsQuery,
  publicMediaQuery,
  storefrontSettingsQuery,
} from "@/lib/store-data";
import { createWhatsAppUrl } from "@/lib/bakery";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Batool Bakes Studio | Freshly Baked, Beautifully Made" },
      { name: "description", content: "Explore cakes, pastries, savouries, breads, and desserts from Batool Bakes Studio." },
      { property: "og:title", content: "Batool Bakes Studio | Freshly Baked, Beautifully Made" },
      { property: "og:description", content: "Explore cakes, pastries, savouries, breads, and desserts from Batool Bakes Studio." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => Promise.all([
    context.queryClient.ensureQueryData(storefrontSettingsQuery),
    context.queryClient.ensureQueryData(categoriesQuery),
    context.queryClient.ensureQueryData(productsQuery),
    context.queryClient.ensureQueryData(approvedReviewsQuery),
  ]),
  component: HomePage,
  errorComponent: RouteError,
});

function HomePage() {
  const { data: settings } = useSuspenseQuery(storefrontSettingsQuery);
  const { data: categories } = useSuspenseQuery(categoriesQuery);
  const { data: products } = useSuspenseQuery(productsQuery);
  const { data: reviews } = useSuspenseQuery(approvedReviewsQuery);
  const productPaths = products.flatMap((product) => product.image_paths);
  const categoryPaths = categories.flatMap((category) => category.image_path ? [category.image_path] : []);
  const settingsPaths = [settings?.logo_path, settings?.hero_image_path, settings?.about_image_path].filter((path): path is string => Boolean(path));
  const reviewPaths = reviews.flatMap((review) => review.image_paths);
  const { data: productMedia } = useSuspenseQuery(publicMediaQuery("product-images", [...productPaths, ...categoryPaths, ...settingsPaths]));
  const { data: reviewMedia } = useSuspenseQuery(publicMediaQuery("review-images", reviewPaths));
  const highlighted = products.filter((product) => product.is_featured || product.is_bestseller || product.is_new_arrival).slice(0, 4);
  const orderUrl = createWhatsAppUrl(settings?.whatsapp_number, "Hello Batool Bakes Studio, I'd like to ask about ordering.");
  const heroPhoto = settings?.hero_image_path ? productMedia[settings.hero_image_path] : undefined;

  return (
    <StoreShell settings={settings}>
      <section className="relative isolate flex min-h-[490px] items-center overflow-hidden md:min-h-[600px]">
        <img
          className="absolute inset-0 -z-10 h-full w-full object-cover object-[64%_center]"
          src={heroPhoto || batoolHero}
          alt="A strawberry-topped celebration cake with buttercream details"
          fetchPriority="high"
        />
        <div className="mx-auto w-full max-w-7xl px-5 py-14 sm:px-8">
          <div className="max-w-[34rem]">
            <p className="eyebrow">A bakery for every kind of moment</p>
            <h1 className="mt-4 font-display text-5xl leading-[0.98] sm:text-6xl lg:text-7xl">
              {settings?.business_name || "Batool Bakes Studio"}
            </h1>
            <p className="mt-5 font-display text-2xl text-primary sm:text-3xl">
              {settings?.hero_heading || "Freshly Baked, Beautifully Made."}
            </p>
            <p className="mt-4 max-w-md text-base leading-7 text-foreground/80">
              {settings?.hero_description || "Cakes, pastries, savouries, breads, and desserts for everyday moments and celebrations."}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link to="/products" search={{ q: undefined, category: undefined, sort: undefined }}>Explore the bakery <ArrowUpRight aria-hidden="true" /></Link>
              </Button>
              {orderUrl ? (
                <Button asChild size="lg" variant="outline">
                  <a href={orderUrl} target="_blank" rel="noreferrer">Order on WhatsApp</a>
                </Button>
              ) : (
                <Button asChild size="lg" variant="outline"><Link to="/contact">Contact the studio</Link></Button>
              )}
            </div>
          </div>
        </div>
        <a href="#collections" className="absolute bottom-5 right-6 hidden items-center gap-2 text-xs uppercase tracking-[0.15em] text-foreground/70 md:flex">
          Discover the collections <ArrowDownRight className="size-4" aria-hidden="true" />
        </a>
      </section>

      <section id="collections" className="mx-auto max-w-7xl px-5 py-16 sm:px-8 md:py-20">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="eyebrow">From the bakery</p>
            <h2 className="section-title mt-2">Find your favourite</h2>
          </div>
          <Button asChild variant="link"><Link to="/products" search={{ q: undefined, category: undefined, sort: undefined }}>See the whole bakery <ArrowUpRight aria-hidden="true" /></Link></Button>
        </div>
        {categories.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-5">
            {categories.map((category) => (
              <CategoryCard key={category.id} category={category} imageUrl={category.image_path ? productMedia[category.image_path] : undefined} />
            ))}
          </div>
        ) : (
          <div className="empty-band">Bakery collections will appear here as they are added.</div>
        )}
      </section>

      <section className="bg-secondary/30 py-16 md:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="eyebrow">On the menu</p>
              <h2 className="section-title mt-2">The bakery counter</h2>
            </div>
            <Button asChild variant="outline"><Link to="/products" search={{ q: undefined, category: undefined, sort: undefined }}>Browse all products</Link></Button>
          </div>
          {highlighted.length > 0 ? (
            <div className="grid grid-cols-2 gap-4 sm:gap-7 lg:grid-cols-4">
              {highlighted.map((product) => <ProductCard key={product.id} product={product} imageUrls={productMedia} />)}
            </div>
          ) : (
            <div className="grid gap-8 border-y border-border py-9 md:grid-cols-[1fr_auto] md:items-center">
              <div>
                <p className="font-display text-3xl">The menu is being prepared</p>
                <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">New products will appear here when the studio adds them. Browse the collections or get in touch to ask what is available.</p>
              </div>
              <Button asChild variant="outline"><Link to="/contact">Ask about availability</Link></Button>
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:px-8 md:grid-cols-[1fr_0.95fr] md:items-center md:py-20">
        <div className="overflow-hidden rounded-md bg-muted">
          <img
            className="aspect-[4/3] w-full object-cover"
            src={settings?.about_image_path ? productMedia[settings.about_image_path] || batoolPastries : batoolPastries}
            alt="Freshly baked pastries and croissants"
            loading="lazy"
          />
        </div>
        <div className="max-w-xl">
          <p className="eyebrow">A little about our studio</p>
          <h2 className="section-title mt-3">{settings?.about_title || "A little about our studio"}</h2>
          <p className="mt-5 whitespace-pre-line text-base leading-7 text-muted-foreground">
            {settings?.about_content || "Cakes, pastries, savouries, breads, and desserts — a little something for celebrations and everyday moments."}
          </p>
          <Button asChild variant="link" className="mt-4 px-0"><Link to="/about">More about Batool Bakes Studio <ArrowUpRight aria-hidden="true" /></Link></Button>
        </div>
      </section>

      <section className="bg-accent/50 py-16 md:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="eyebrow">From our customers</p>
              <h2 className="section-title mt-2">Kind words, when they arrive</h2>
            </div>
            <Button asChild variant="outline"><Link to="/reviews">Read reviews</Link></Button>
          </div>
          {reviews.length > 0 ? (
            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {reviews.slice(0, 3).map((review) => (
                <article key={review.id} className="border-t border-border pt-5">
                  <div className="flex items-center gap-1 text-primary" aria-label={`${review.rating} out of 5 stars`}>
                    {Array.from({ length: review.rating }, (_, index) => <Star key={index} className="size-4 fill-current" aria-hidden="true" />)}
                  </div>
                  <p className="mt-3 line-clamp-4 font-display text-xl">“{review.comment}”</p>
                  <p className="mt-4 text-xs uppercase tracking-[0.14em] text-muted-foreground">{review.customer_name}</p>
                  {review.image_paths[0] && reviewMedia[review.image_paths[0]] && (
                    <img className="mt-5 aspect-[4/3] w-full rounded-sm object-cover" src={reviewMedia[review.image_paths[0]]} alt={`Photo shared by ${review.customer_name}`} loading="lazy" />
                  )}
                </article>
              ))}
            </div>
          ) : (
            <div className="mt-8 border-t border-border py-7">
              <p className="font-display text-2xl">The first review is still to come.</p>
              <p className="mt-2 text-sm text-muted-foreground">If you have tried something from the bakery, you can share a note for the studio to review.</p>
              <Button asChild variant="link" className="mt-3 px-0"><Link to="/reviews">Write a review <ArrowUpRight aria-hidden="true" /></Link></Button>
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto flex max-w-7xl flex-col items-start gap-5 px-5 py-16 sm:px-8 md:flex-row md:items-center md:justify-between md:py-20">
        <div>
          <p className="eyebrow">For your next occasion</p>
          <h2 className="section-title mt-2">Something lovely is baking.</h2>
        </div>
        <Button asChild size="lg"><Link to="/contact">Get in touch <ArrowUpRight aria-hidden="true" /></Link></Button>
      </section>
    </StoreShell>
  );
}
