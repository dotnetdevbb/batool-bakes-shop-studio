import { useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ImagePlus, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { createGuestReviewUploadUrl } from "@/lib/store.functions";
import { isAllowedReviewImage, toPendingReviewInsert } from "@/lib/bakery";

type ReviewFormProps = { productId?: string; productName?: string };

export function ReviewForm({ productId, productName }: ReviewFormProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const requestUploadUrl = useServerFn(createGuestReviewUploadUrl);

  async function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const customerName = String(formData.get("customerName") ?? "").trim();
    const comment = String(formData.get("comment") ?? "").trim();
    const rating = Number(formData.get("rating"));

    if (customerName.length < 2 || customerName.length > 100) {
      toast.error("Please enter a name between 2 and 100 characters.");
      return;
    }
    if (comment.length < 10 || comment.length > 2000) {
      toast.error("Reviews must be between 10 and 2,000 characters.");
      return;
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      toast.error("Choose a rating from 1 to 5 stars.");
      return;
    }
    if (files.length > 3 || files.some((file) => !isAllowedReviewImage(file))) {
      toast.error("Choose up to 3 JPG, PNG, or WebP photos, each no larger than 5 MB.");
      return;
    }

    setSubmitting(true);
    try {
      const imagePaths: string[] = [];
      for (const file of files) {
        const mimeType = file.type;
        if (mimeType !== "image/jpeg" && mimeType !== "image/png" && mimeType !== "image/webp") {
          throw new Error("This photo type is not supported.");
        }
        const signedUpload = await requestUploadUrl({ data: { mimeType, size: file.size } });
        const { error: uploadError } = await supabase.storage
          .from("review-images")
          .uploadToSignedUrl(signedUpload.path, signedUpload.token, file, { contentType: mimeType });
        if (uploadError) throw new Error("A photo could not be uploaded. Please try again.");
        imagePaths.push(signedUpload.path);
      }

      const { error } = await supabase.from("reviews").insert(
        toPendingReviewInsert({ customerName, rating, comment, productId, productName, imagePaths }),
      );
      if (error?.code === "23505") {
        toast.error("A similar review has already been submitted.");
        return;
      }
      if (error) throw new Error("Your review could not be sent. Please try again.");

      form.reset();
      setFiles([]);
      toast.success("Thank you. Your review is waiting for approval.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Your review could not be sent.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="space-y-5" onSubmit={submitReview}>
      {productName && <p className="rounded-md bg-secondary/55 px-4 py-3 text-sm">Reviewing <strong>{productName}</strong></p>}
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="review-name">Your name</Label>
          <Input id="review-name" name="customerName" required minLength={2} maxLength={100} autoComplete="name" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="review-rating">Rating</Label>
          <Select name="rating" defaultValue="5">
            <SelectTrigger id="review-rating"><SelectValue /></SelectTrigger>
            <SelectContent>
              {[5, 4, 3, 2, 1].map((rating) => <SelectItem key={rating} value={String(rating)}>{rating} {rating === 1 ? "star" : "stars"}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="review-comment">Your review</Label>
        <Textarea id="review-comment" name="comment" required minLength={10} maxLength={2000} rows={5} placeholder="Share what you enjoyed…" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="review-photos">Photos (optional)</Label>
        <Input
          id="review-photos"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={(event) => setFiles(Array.from(event.currentTarget.files ?? []))}
        />
        <p className="flex items-center gap-2 text-xs text-muted-foreground"><ImagePlus className="size-3.5" aria-hidden="true" /> Up to 3 images; JPG, PNG, or WebP; 5 MB each.</p>
        {files.length > 0 && <p className="text-xs text-muted-foreground">{files.length} photo{files.length === 1 ? "" : "s"} selected.</p>}
      </div>
      <Button type="submit" disabled={submitting}>
        <Send aria-hidden="true" /> {submitting ? "Sending…" : "Send for review"}
      </Button>
    </form>
  );
}
