import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { StoreShell } from "@/components/bakery/store-shell";
import { RouteError } from "@/components/bakery/route-feedback";
import { batoolPastries } from "@/components/bakery/photos";
import { publicMediaQuery, storefrontSettingsQuery } from "@/lib/store-data";

export const Route = createFileRoute("/about")({
  loader: ({ context }) => context.queryClient.ensureQueryData(storefrontSettingsQuery),
  head: () => ({
    meta: [
      { title: "About the Studio | Batool Bakes Studio" },
      { name: "description", content: "Learn about Batool Bakes Studio and the bakery collections available from the studio." },
      { property: "og:title", content: "About the Studio | Batool Bakes Studio" },
      { property: "og:description", content: "Learn about Batool Bakes Studio and the bakery collections available from the studio." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AboutPage,
  errorComponent: RouteError,
});

function AboutPage() {
  const { data: settings } = useSuspenseQuery(storefrontSettingsQuery);
  const imagePaths = [settings?.about_image_path, settings?.hero_image_path].filter((path): path is string => Boolean(path));
  const { data: images } = useSuspenseQuery(publicMediaQuery("product-images", imagePaths));
  const story = settings?.about_content?.trim();

  return (
    <StoreShell settings={settings}>
      <section className="mx-auto grid max-w-7xl gap-10 px-5 py-12 sm:px-8 md:grid-cols-[0.95fr_1fr] md:items-center md:py-20">
        <div className="order-2 max-w-xl md:order-1">
          <p className="eyebrow">About the studio</p>
          <h1 className="section-title mt-3">{settings?.about_title || "A little about our studio"}</h1>
          <div className="mt-6 whitespace-pre-line text-base leading-8 text-muted-foreground">
            {story || "Batool Bakes Studio brings together cakes, pastries, savouries, breads, and desserts for everyday moments and celebrations. Studio details will be added here as they are shared."}
          </div>
          <Button asChild className="mt-7" variant="outline"><a href="#bakery-range">Explore the bakery</a></Button>
        </div>
        <div className="order-1 overflow-hidden rounded-md bg-muted md:order-2">
          <img
            className="aspect-[4/5] max-h-[680px] w-full object-cover"
            src={(settings?.about_image_path && images[settings.about_image_path]) || (settings?.hero_image_path && images[settings.hero_image_path]) || batoolPastries}
            alt="Pastries and croissants from the bakery collection"
            fetchPriority="high"
          />
        </div>
      </section>
      <section id="bakery-range" className="border-y border-border bg-secondary/25">
        <div className="mx-auto grid max-w-7xl gap-5 px-5 py-10 sm:px-8 md:grid-cols-3 md:py-14">
          {[
            ["Cakes", "Celebration cakes, bento cakes, chocolate cakes, and custom designs."],
            ["Pastries & savouries", "Cream, fruit, chocolate, flaky pastries, patties, rolls, and savoury bites."],
            ["Breads & desserts", "Fresh bread, buns, croissants, biscuits, rusks, cookies, and desserts."],
          ].map(([title, description]) => (
            <div key={title} className="border-t border-border pt-5">
              <h2 className="font-display text-2xl">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
            </div>
          ))}
        </div>
      </section>
    </StoreShell>
  );
}