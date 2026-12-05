import { useState, type FormEvent } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { ImagePlus, Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { adminImageUrlsQuery, uploadAdminImage } from "@/components/admin/admin-tools";
import { adminWorkspaceQuery, type AdminWorkspaceData } from "@/lib/admin-data";
import { parseCommaSeparatedValues, slugify, formatPrice } from "@/lib/bakery";
import { supabase } from "@/integrations/supabase/client";
import type { Product } from "@/lib/store-data";

type ProductDraft = {
  name: string;
  slug: string;
  description: string;
  categoryId: string;
  price: string;
  compareAtPrice: string;
  sizes: string;
  flavours: string;
  customizations: string;
  imagePaths: string[];
  available: boolean;
  active: boolean;
  featured: boolean;
  bestseller: boolean;
  newArrival: boolean;
};

const emptyDraft = (): ProductDraft => ({
  name: "", slug: "", description: "", categoryId: "", price: "", compareAtPrice: "",
  sizes: "", flavours: "", customizations: "", imagePaths: [], available: true,
  active: false, featured: false, bestseller: false, newArrival: false,
});

function fromProduct(product: Product): ProductDraft {
  return {
    name: product.name,
    slug: product.slug,
    description: product.description,
    categoryId: product.category_id ?? "",
    price: product.price == null ? "" : String(product.price),
    compareAtPrice: product.compare_at_price == null ? "" : String(product.compare_at_price),
    sizes: product.available_sizes.join(", "),
    flavours: product.flavours.join(", "),
    customizations: product.customization_options.filter((value): value is string => typeof value === "string").join(", "),
    imagePaths: product.image_paths,
    available: product.is_available,
    active: product.is_active,
    featured: product.is_featured,
    bestseller: product.is_bestseller,
    newArrival: product.is_new_arrival,
  };
}

function Flag({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  const id = `product-flag-${slugify(label)}`;
  return <label className="flex items-center gap-2 text-sm"><Checkbox id={id} checked={checked} onCheckedChange={(value) => onChange(value === true)} /><span>{label}</span></label>;
}

export function ProductManager({ data }: { data: AdminWorkspaceData }) {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<ProductDraft>(emptyDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const imagePaths = data.products.flatMap((product) => product.image_paths);
  const { data: imageUrls } = useSuspenseQuery(adminImageUrlsQuery("product-images", imagePaths));

  function patchDraft(patch: Partial<ProductDraft>) {
    setDraft((current) => ({ ...current, ...patch }));
  }

  function beginEdit(product: Product) {
    setEditingId(product.id);
    setDraft(fromProduct(product));
    setSelectedFiles([]);
  }

  function clearDraft() {
    setEditingId(null);
    setDraft(emptyDraft());
    setSelectedFiles([]);
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = draft.name.trim();
    const slug = slugify(draft.slug || name);
    const price = draft.price.trim() ? Number(draft.price) : null;
    const compareAtPrice = draft.compareAtPrice.trim() ? Number(draft.compareAtPrice) : null;
    if (name.length < 2 || !slug) return toast.error("Add a product name and a valid web address name.");
    if ((price != null && (!Number.isFinite(price) || price < 0)) || (compareAtPrice != null && (!Number.isFinite(compareAtPrice) || compareAtPrice < 0))) {
      return toast.error("Prices must be zero or more.");
    }
    if (selectedFiles.length + draft.imagePaths.length > 10) return toast.error("Choose no more than 10 product photos.");

    setSaving(true);
    try {
      const uploadedPaths = await Promise.all(selectedFiles.map((file) => uploadAdminImage(file, "products")));
      const category = data.categories.find((item) => item.id === draft.categoryId);
      const payload = {
        name,
        slug,
        description: draft.description.trim(),
        category_id: category?.id ?? null,
        category_name: category?.name ?? "",
        price,
        compare_at_price: compareAtPrice,
        image_paths: [...draft.imagePaths, ...uploadedPaths],
        variants: [],
        customization_options: parseCommaSeparatedValues(draft.customizations),
        available_sizes: parseCommaSeparatedValues(draft.sizes),
        flavours: parseCommaSeparatedValues(draft.flavours),
        is_available: draft.available,
        is_active: draft.active,
        is_featured: draft.featured,
        is_bestseller: draft.bestseller,
        is_new_arrival: draft.newArrival,
      };
      const response = editingId
        ? await supabase.from("products").update(payload).eq("id", editingId)
        : await supabase.from("products").insert(payload);
      if (response.error) throw new Error(response.error.code === "23505" ? "That product name is already in use." : "The product could not be saved.");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: adminWorkspaceQuery.queryKey }),
        queryClient.invalidateQueries({ queryKey: ["storefront", "products"] }),
      ]);
      clearDraft();
      toast.success(editingId ? "Product updated." : "Product added.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The product could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  async function removeProduct(product: Product) {
    if (!window.confirm(`Remove ${product.name} from the product list?`)) return;
    const { error } = await supabase.from("products").delete().eq("id", product.id);
    if (error) return toast.error("The product could not be removed.");
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: adminWorkspaceQuery.queryKey }),
      queryClient.invalidateQueries({ queryKey: ["storefront", "products"] }),
    ]);
    toast.success("Product removed.");
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="eyebrow">Catalogue</p><h2 className="mt-2 font-display text-3xl">Products</h2></div>
        <p className="text-sm text-muted-foreground">{data.products.length} listed</p>
      </div>

      <form className="admin-form" onSubmit={saveProduct}>
        <div className="flex items-center justify-between gap-4">
          <div><h3 className="font-display text-2xl">{editingId ? "Edit product" : "Add a product"}</h3><p className="mt-1 text-xs text-muted-foreground">Only active products appear to visitors.</p></div>
          {editingId && <Button type="button" size="icon" variant="ghost" aria-label="Cancel editing" onClick={clearDraft}><X aria-hidden="true" /></Button>}
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="space-y-2"><Label htmlFor="product-name">Name</Label><Input id="product-name" value={draft.name} onChange={(event) => patchDraft({ name: event.target.value, ...(editingId ? {} : { slug: slugify(event.target.value) }) })} required minLength={2} maxLength={120} /></div>
          <div className="space-y-2"><Label htmlFor="product-slug">Web address name</Label><Input id="product-slug" value={draft.slug} onChange={(event) => patchDraft({ slug: event.target.value })} required maxLength={140} /></div>
          <div className="space-y-2"><Label htmlFor="product-category">Collection</Label><Select value={draft.categoryId || "none"} onValueChange={(value) => patchDraft({ categoryId: value === "none" ? "" : value })}><SelectTrigger id="product-category"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">No collection</SelectItem>{data.categories.map((category) => <SelectItem key={category.id} value={category.id}>{category.name}</SelectItem>)}</SelectContent></Select></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2"><Label htmlFor="product-price">Price (PKR)</Label><Input id="product-price" type="number" min="0" step="1" value={draft.price} onChange={(event) => patchDraft({ price: event.target.value })} placeholder="Optional" /></div>
            <div className="space-y-2"><Label htmlFor="product-compare">Was (PKR)</Label><Input id="product-compare" type="number" min="0" step="1" value={draft.compareAtPrice} onChange={(event) => patchDraft({ compareAtPrice: event.target.value })} placeholder="Optional" /></div>
          </div>
          <div className="space-y-2 md:col-span-2"><Label htmlFor="product-description">Description</Label><Textarea id="product-description" rows={3} value={draft.description} onChange={(event) => patchDraft({ description: event.target.value })} maxLength={2000} /></div>
          <div className="space-y-2"><Label htmlFor="product-sizes">Sizes</Label><Input id="product-sizes" value={draft.sizes} onChange={(event) => patchDraft({ sizes: event.target.value })} placeholder="Small, Medium, Large" /></div>
          <div className="space-y-2"><Label htmlFor="product-flavours">Flavours</Label><Input id="product-flavours" value={draft.flavours} onChange={(event) => patchDraft({ flavours: event.target.value })} placeholder="Chocolate, Vanilla" /></div>
          <div className="space-y-2 md:col-span-2"><Label htmlFor="product-customizations">Customization options</Label><Input id="product-customizations" value={draft.customizations} onChange={(event) => patchDraft({ customizations: event.target.value })} placeholder="Message on cake, colour choice" /></div>
        </div>
        <div className="mt-5 space-y-3">
          <Label htmlFor="product-images">Product photos</Label>
          <Input id="product-images" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(event) => setSelectedFiles(Array.from(event.currentTarget.files ?? []))} />
          <p className="flex items-center gap-2 text-xs text-muted-foreground"><ImagePlus className="size-3.5" aria-hidden="true" /> JPG, PNG, or WebP, up to 5 MB each.</p>
          {draft.imagePaths.length > 0 && <div className="flex flex-wrap gap-2">{draft.imagePaths.map((path) => imageUrls[path] ? <img key={path} className="size-14 rounded-sm object-cover" src={imageUrls[path]} alt="Current product" /> : <Badge key={path} variant="outline">{path.split("/").at(-1) ?? path}</Badge>)}</div>}
          {selectedFiles.length > 0 && <p className="text-xs text-muted-foreground">{selectedFiles.length} new photo{selectedFiles.length === 1 ? "" : "s"} selected.</p>}
        </div>
        <div className="mt-5 flex flex-wrap gap-x-6 gap-y-3">
          <Flag label="Available" checked={draft.available} onChange={(available) => patchDraft({ available })} />
          <Flag label="Visible on site" checked={draft.active} onChange={(active) => patchDraft({ active })} />
          <Flag label="Featured" checked={draft.featured} onChange={(featured) => patchDraft({ featured })} />
          <Flag label="Bestseller" checked={draft.bestseller} onChange={(bestseller) => patchDraft({ bestseller })} />
          <Flag label="New arrival" checked={draft.newArrival} onChange={(newArrival) => patchDraft({ newArrival })} />
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button type="submit" disabled={saving}><Plus aria-hidden="true" /> {saving ? "Saving…" : editingId ? "Save changes" : "Add product"}</Button>
          {editingId && <Button type="button" variant="outline" onClick={clearDraft}>Cancel</Button>}
        </div>
      </form>

      {data.products.length > 0 ? (
        <div className="divide-y divide-border border-y border-border">
          {data.products.map((product) => {
            const path = product.image_paths.at(0);
            return (
              <article key={product.id} className="flex flex-wrap items-center gap-4 py-4">
                {path && imageUrls[path] ? <img className="size-16 rounded-sm object-cover" src={imageUrls[path]} alt="" /> : <div className="grid size-16 place-items-center rounded-sm bg-secondary text-secondary-foreground"><ImagePlus className="size-5" aria-hidden="true" /></div>}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><h3 className="font-medium">{product.name}</h3><Badge variant={product.is_active ? "secondary" : "outline"}>{product.is_active ? "Visible" : "Hidden"}</Badge>{!product.is_available && <Badge variant="outline">Unavailable</Badge>}</div>
                  <p className="mt-1 text-xs text-muted-foreground">{product.category_name || "No collection"} · {formatPrice(product.price)} · {product.image_paths.length} photo{product.image_paths.length === 1 ? "" : "s"}</p>
                </div>
                <div className="flex gap-1">
                  <Button type="button" size="icon" variant="ghost" aria-label={`Edit ${product.name}`} onClick={() => beginEdit(product)}><Pencil aria-hidden="true" /></Button>
                  <Button type="button" size="icon" variant="ghost" aria-label={`Remove ${product.name}`} onClick={() => void removeProduct(product)}><Trash2 aria-hidden="true" /></Button>
                </div>
              </article>
            );
          })}
        </div>
      ) : <div className="empty-band">No products have been added. Create the first listing above.</div>}
    </div>
  );
}
