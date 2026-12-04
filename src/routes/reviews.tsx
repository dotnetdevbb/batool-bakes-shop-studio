import { useMemo } from "react";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ReviewForm } from "@/components/bakery/review-form";
import { RouteError } from "@/components/bakery/route-feedback";
import { StoreShell } from "@/components/bakery/store-shell";
import { approvedReviewsQuery, publicMediaQuery, storefrontSettingsQuery } from "@/lib/store-data";

export const Route = createFileRoute("/reviews")({
  loader: ({ context }) => Promise.all([
    context.queryClient.ensureQueryData(storefrontSettingsQuery),
    context.queryClient.ensureQueryData(approvedReviewsQuery),
  ]),
  head: () => ({
    meta: [
      { title: "Customer Reviews | Batool Bakes Studio" },
      { name: "description", content: "Read customer reviews approved by Batool Bakes Studio or share your own experience." },
      { property: "og:title", content: "Customer Reviews | Batool Bakes Studio" },
      { property: "og:description", content: "Read customer reviews approved by Batool Bakes Studio or share your own experience." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ReviewsPage,
  errorComponent: RouteError,
});

function ReviewsPage() {
  const { data: settings } = useSuspenseQuery(storefrontSettingsQuery);
  const { data: reviews } = useSuspenseQuery(approvedReviewsQuery);
  const paths = reviews.flatMap((review) => review.image_paths);
  const { data: photos } = useSuspenseQuery(publicMediaQuery("review-images", paths));
  const average = useMemo(() => reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : null, [reviews]);
  const distribution = [5, 4, 3, 2, 1].map((rating) => ({ rating, count: reviews.filter((review) => review.rating === rating).length }));

  return (
    <StoreShell settings={settings}>
      <section className="bg-accent/45">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-14 sm:px-8 md:grid-cols-[1fr_auto] md:items-end md:py-20">
          <div>
            <p className="eyebrow">Customer notes</p>
            <h1 className="section-title mt-3">Reviews from the bakery table.</h1>
            <p className="mt-4 max-w-2xl text-sm leading-6 text-muted-foreground">Only reviews approved by the studio are shown here. You can share your own experience without creating an account.</p>
          </div>
          {average !== null && (
            <div className="flex items-center gap-3 border-t border-border pt-5 md:border-l md:border-t-0 md:pl-8 md:pt-0">
              <Star className="size-7 fill-primary text-primary" aria-hidden="true" />
              <div><p className="font-display text-3xl">{average.toFixed(1)} / 5</p><p className="text-xs text-muted-foreground">{reviews.length} approved reviews</p></div>
            </div>
          )}
        </div>
      </section>
      <section className="mx-auto grid max-w-7xl gap-12 px-5 py-12 sm:px-8 md:grid-cols-[0.7fr_1.3fr] md:py-16">
        <div>
          <p className="eyebrow">Share a note</p>
          <h2 className="mt-2 font-display text-3xl">Write a review</h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">Your review will be sent to the studio for approval before it appears publicly.</p>
          <div className="mt-7"><ReviewForm /></div>
        </div>
        <div className="border-t border-border pt-7 md:border-l md:border-t-0 md:pl-10 md:pt-0">
          {reviews.length > 0 ? (
            <>
              <div className="mb-7 space-y-2 border-b border-border pb-6">
                {distribution.map(({ rating, count }) => (
                  <div key={rating} className="grid grid-cols-[52px_1fr_30px] items-center gap-3 text-xs">
                    <span className="flex items-center gap-1">{rating} <Star className="size-3 fill-primary text-primary" aria-hidden="true" /></span>
                    <div className="h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${reviews.length ? (count / reviews.length) * 100 : 0}%` }} /></div>
                    <span className="text-right text-muted-foreground">{count}</span>
                  </div>
                ))}
              </div>
              <div className="space-y-8">
                {reviews.map((review) => (
                  <article key={review.id} className="border-b border-border pb-7 last:border-0">
                    <div className="flex items-center gap-1 text-primary" aria-label={`${review.rating} out of 5 stars`}>
                      {Array.from({ length: review.rating }, (_, index) => <Star key={index} className="size-4 fill-current" aria-hidden="true" />)}
                    </div>
                    <p className="mt-3 whitespace-pre-line font-display text-2xl leading-snug">“{review.comment}”</p>
                    <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <span className="font-medium text-foreground">{review.customer_name}</span>
                      <span aria-hidden="true">·</span>
                      <time dateTime={review.created_at}>{new Date(review.created_at).toLocaleDateString("en-PK", { dateStyle: "medium", timeZone: "UTC" })}</time>
                      {review.product_name && <><span aria-hidden="true">·</span><span>{review.product_name}</span></>}
                    </div>
                    {review.image_paths.length > 0 && (
                      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {review.image_paths.map((path) => photos[path] && <img key={path} className="aspect-square w-full rounded-sm object-cover" src={photos[path]} alt={`Photo shared by ${review.customer_name}`} loading="lazy" />)}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </>
          ) : (
            <div className="border-y border-border py-10 text-center">
              <Star className="mx-auto size-7 text-primary" aria-hidden="true" />
              <h2 className="mt-4 font-display text-2xl">No reviews have been published yet.</h2>
              <p className="mt-2 text-sm text-muted-foreground">Be the first to share a note for the studio.</p>
              <Button asChild className="mt-5" variant="outline"><a href="#top">Write a review</a></Button>
            </div>
          )}
        </div>
      </section>
    </StoreShell>
  );
}