import { useMemo, useState } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Check, Star, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { adminImageUrlsQuery } from "@/components/admin/admin-tools";
import { adminWorkspaceQuery, type AdminWorkspaceData } from "@/lib/admin-data";
import { approvedReviewsQuery } from "@/lib/store-data";
import { supabase } from "@/integrations/supabase/client";
import type { Review } from "@/lib/store-data";

type ReviewStatus = Review["status"];

export function ReviewManager({ data }: { data: AdminWorkspaceData }) {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<ReviewStatus | "all">("pending");
  const imagePaths = data.reviews.flatMap((review) => review.image_paths);
  const { data: images } = useSuspenseQuery(adminImageUrlsQuery("review-images", imagePaths));
  const filteredReviews = useMemo(() => filter === "all" ? data.reviews : data.reviews.filter((review) => review.status === filter), [data.reviews, filter]);

  async function setStatus(review: Review, status: ReviewStatus) {
    const { error } = await supabase.from("reviews").update({ status, updated_at: new Date().toISOString() }).eq("id", review.id);
    if (error) return toast.error("The review could not be updated.");
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: adminWorkspaceQuery.queryKey }),
      queryClient.invalidateQueries({ queryKey: approvedReviewsQuery.queryKey }),
    ]);
    toast.success(status === "approved" ? "Review approved." : status === "rejected" ? "Review declined." : "Review returned to pending.");
  }

  async function removeReview(review: Review) {
    if (!window.confirm(`Delete the review from ${review.customer_name}?`)) return;
    const { error } = await supabase.from("reviews").delete().eq("id", review.id);
    if (error) return toast.error("The review could not be deleted.");
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: adminWorkspaceQuery.queryKey }),
      queryClient.invalidateQueries({ queryKey: approvedReviewsQuery.queryKey }),
    ]);
    toast.success("Review deleted.");
  }

  const pendingCount = data.reviews.filter((review) => review.status === "pending").length;
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow">Customer voices</p><h2 className="mt-2 font-display text-3xl">Reviews</h2></div><p className="text-sm text-muted-foreground">{pendingCount} awaiting review</p></div>
      <div className="flex flex-wrap gap-2 border-b border-border pb-3" role="tablist" aria-label="Review status">
        {(["pending", "approved", "rejected", "all"] as const).map((status) => (
          <Button key={status} role="tab" aria-selected={filter === status} type="button" size="sm" variant={filter === status ? "secondary" : "ghost"} onClick={() => setFilter(status)}>
            {status === "all" ? "All" : status[0]?.toUpperCase() + status.slice(1)} ({status === "all" ? data.reviews.length : data.reviews.filter((review) => review.status === status).length})
          </Button>
        ))}
      </div>
      {filteredReviews.length > 0 ? (
        <div className="divide-y divide-border border-y border-border">
          {filteredReviews.map((review) => (
            <article key={review.id} className="grid gap-4 py-5 md:grid-cols-[1fr_auto]">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="font-medium">{review.customer_name}</h3>
                  <Badge variant={review.status === "approved" ? "secondary" : review.status === "rejected" ? "destructive" : "outline"}>{review.status}</Badge>
                  <span className="flex items-center gap-1 text-xs text-primary">{Array.from({ length: review.rating }, (_, index) => <Star key={index} className="size-3 fill-current" aria-hidden="true" />)}</span>
                  <time className="text-xs text-muted-foreground" dateTime={review.created_at}>{new Date(review.created_at).toLocaleDateString("en-PK", { dateStyle: "medium", timeZone: "UTC" })}</time>
                </div>
                <p className="mt-3 whitespace-pre-line text-sm leading-6">{review.comment}</p>
                {review.product_name && <p className="mt-2 text-xs text-muted-foreground">Product: {review.product_name}</p>}
                {review.image_paths.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{review.image_paths.map((path) => images[path] && <a key={path} href={images[path]} target="_blank" rel="noreferrer" aria-label="Open customer photo"><img className="size-20 rounded-sm object-cover" src={images[path]} alt="Customer review" /></a>)}</div>}
              </div>
              <div className="flex items-start gap-1">
                {review.status !== "approved" && <Button type="button" size="sm" variant="secondary" onClick={() => void setStatus(review, "approved")}><Check aria-hidden="true" /> Approve</Button>}
                {review.status !== "rejected" && <Button type="button" size="sm" variant="outline" onClick={() => void setStatus(review, "rejected")}><X aria-hidden="true" /> Decline</Button>}
                <Button type="button" size="icon" variant="ghost" aria-label={`Delete review from ${review.customer_name}`} onClick={() => void removeReview(review)}><Trash2 aria-hidden="true" /></Button>
              </div>
            </article>
          ))}
        </div>
      ) : <div className="empty-band">There are no {filter === "all" ? "reviews" : `${filter} reviews`} yet.</div>}
    </div>
  );
}
