import { useState } from "react";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpRight, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ReviewForm } from "@/components/bakery/review-form";
import { RouteError, RouteNotFound } from "@/components/bakery/route-feedback";
import { StoreShell } from "@/components/bakery/store-shell";
import { categoriesQuery, productBySlugQuery, productsQuery, publicMediaQuery, storefrontSettingsQuery } from "@/lib/store-data";
import { buildOrderMessage, createWhatsAppUrl, formatPrice } from "@/lib/bakery";

export const Route = createFileRoute("/products/$slug")({
  loader: async ({ context, params }) => {
    const product = await context.queryClient.ensureQueryData(productBySlugQuery(params.slug));
    if (!product) throw notFound();
    await Promise.all([
      context.queryClient.ensureQueryData(storefrontSettingsQuery),
      context.queryClient.ensureQueryData(categoriesQuery),
      context.queryClient.ensureQueryData(productsQuery),
    ]);
    return product;
  },
  head: ({ loaderData }) => {
    const title = loaderData?.name ? `${loaderData.name} | Batool Bakes Studio` : "Bakery product | Batool Bakes Studio";
    const description = loaderData?.description || "Explore product details and ordering options from Batool Bakes Studio.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: ProductPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function ProductPage() {
  const { slug } = Route.useParams();
  const { data: product } = useSuspenseQuery(productBySlugQuery(slug));
  const { data: settings } = useSuspenseQuery(storefrontSettingsQuery);
  const { data: categories } = useSuspenseQuery(categoriesQuery);
  const { data: allProducts } = useSuspenseQuery(productsQuery);
  const [quantity, setQuantity] = useState(1);
  const [size, setSize] = useState("");
  const [flavour, setFlavour] = useState("");
  const [customization, setCustomization] = useState("");
  const [activeImage, setActiveImage] = useState(0);

  if (!product) return <RouteNotFound />;
  const { data: images } = useSuspenseQuery(publicMediaQuery("product-images", product.image_paths));
  const imageUrls = product.image_paths.flatMap((path) => images[path] ? [images[path]] : []);
  const selectedImage = imageUrls[activeImage] ?? imageUrls[0];
  const category = categories.find((item) => item.id === product.category_id);
  const relatedProducts = allProducts.filter((item) => item.id !== product.id && item.category_id === product.category_id).slice(0, 3);
  const orderMessage = buildOrderMessage(product.name, { size, flavour, customization, quantity, unitPrice: product.price });
  const orderUrl = product.is_available ? createWhatsAppUrl(settings?.whatsapp_number, orderMessage) : null;

  return (
    <StoreShell settings={settings}>
      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        <Link className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground" to="/products" search={{ q: undefined, category: undefined, sort: undefined }}>
          <ArrowLeft className="size-4" aria-hidden="true" /> Back to the bakery
        </Link>
        <div className="mt-7 grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
          <div>
            <div className="overflow-hidden rounded-md bg-secondary/40">
              {selectedImage ? (
                <img className="aspect-[4/5] max-h-[720px] w-full object-cover" src={selectedImage} alt={product.name} />
              ) : (
                <div className="grid aspect-[4/5] place-items-center text-center text-sm text-muted-foreground">A photo will be added when available.</div>
              )}
            </div>
            {imageUrls.length > 1 && (
              <div className="mt-3 flex gap-3 overflow-x-auto">
                {imageUrls.map((url, index) => (
                  <Button key={url} type="button" size="icon" variant="outline" className={index === activeImage ? "ring-2 ring-primary" : ""} aria-label={`View photo ${index + 1}`} onClick={() => setActiveImage(index)}>
                    <img className="size-9 rounded-sm object-cover" src={url} alt="" />
                  </Button>
                ))}
              </div>
            )}
          </div>

          <div className="pt-1 lg:pt-8">
            <p className="eyebrow">{category?.name || product.category_name || "From the bakery"}</p>
            <h1 className="mt-3 font-display text-4xl leading-tight sm:text-5xl">{product.name}</h1>
            <p className="mt-4 text-xl font-medium">{formatPrice(product.price)}</p>
            <p className="mt-5 whitespace-pre-line text-sm leading-7 text-muted-foreground">{product.description || "Details for this item will be added soon."}</p>
            <div className="mt-5 flex flex-wrap gap-2 text-xs">
              <span className="rounded-sm bg-secondary px-3 py-1.5">{product.is_available ? "Available to order" : "Currently unavailable"}</span>
              {product.is_bestseller && <span className="rounded-sm bg-accent px-3 py-1.5">Bestseller</span>}
              {product.is_new_arrival && <span className="rounded-sm bg-accent px-3 py-1.5">New arrival</span>}
            </div>

            <div className="mt-8 space-y-5 border-y border-border py-6">
              {product.available_sizes.length > 0 && (
                <div className="space-y-2">
                  <Label htmlFor="product-size">Size</Label>
                  <select id="product-size" className="form-select" value={size || product.available_sizes[0] || ""} onChange={(event) => setSize(event.target.value)}>
                    {product.available_sizes.map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                </div>
              )}
              {product.flavours.length > 0 && (
                <div className="space-y-2">
                  <Label htmlFor="product-flavour">Flavour</Label>
                  <select id="product-flavour" className="form-select" value={flavour || product.flavours[0] || ""} onChange={(event) => setFlavour(event.target.value)}>
                    {product.flavours.map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                </div>
              )}
              {Array.isArray(product.customization_options) && product.customization_options.length > 0 && (
                <div className="space-y-2">
                  <Label htmlFor="product-customization">Personalization or notes</Label>
                  <Input id="product-customization" value={customization} onChange={(event) => setCustomization(event.target.value)} maxLength={240} placeholder="Optional request" />
                </div>
              )}
              <div className="flex items-center justify-between gap-4">
                <Label htmlFor="product-quantity">Quantity</Label>
                <div className="flex items-center gap-2">
                  <Button type="button" size="icon" variant="outline" aria-label="Decrease quantity" onClick={() => setQuantity((value) => Math.max(1, value - 1))}><Minus aria-hidden="true" /></Button>
                  <Input id="product-quantity" type="number" min="1" className="w-20 text-center" value={quantity} onChange={(event) => setQuantity(Math.max(1, Number(event.target.value) || 1))} />
                  <Button type="button" size="icon" variant="outline" aria-label="Increase quantity" onClick={() => setQuantity((value) => value + 1)}><Plus aria-hidden="true" /></Button>
                </div>
              </div>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {orderUrl ? (
                <Button asChild size="lg"><a href={orderUrl} target="_blank" rel="noreferrer">Order on WhatsApp <ArrowUpRight aria-hidden="true" /></a></Button>
              ) : (
                <Button asChild size="lg" variant="outline"><Link to="/contact">Ask about this item</Link></Button>
              )}
              {!product.is_available && <p className="sm:col-span-2 text-xs text-muted-foreground">This item is currently unavailable. Contact the studio for details.</p>}
            </div>
          </div>
        </div>

        {relatedProducts.length > 0 && (
          <section className="mt-20 border-t border-border pt-10">
            <p className="eyebrow">Keep browsing</p>
            <h2 className="section-title mt-2">From the same collection</h2>
            <div className="mt-7 grid grid-cols-2 gap-5 md:grid-cols-3">
              {relatedProducts.map((related) => <RelatedItem key={related.id} product={related} />)}
            </div>
          </section>
        )}

        <section className="mt-20 grid gap-10 border-t border-border pt-10 md:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="eyebrow">Share your experience</p>
            <h2 className="section-title mt-2">Write a review</h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">Reviews are checked by the studio before they appear publicly.</p>
          </div>
          <ReviewForm productId={product.id} productName={product.name} />
        </section>
      </div>
    </StoreShell>
  );
}

function RelatedItem({ product }: { product: import("@/lib/store-data").Product }) {
  return (
    <Link to="/products/$slug" params={{ slug: product.slug }} className="border-t border-border pt-4 hover:text-primary">
      <p className="text-xs text-muted-foreground">{product.category_name}</p>
      <p className="mt-1 font-display text-2xl">{product.name}</p>
      <p className="mt-2 text-sm font-medium">{formatPrice(product.price)}</p>
    </Link>
  );
}