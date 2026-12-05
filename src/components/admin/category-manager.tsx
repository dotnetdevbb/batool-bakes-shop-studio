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
import { adminImageUrlsQuery, uploadAdminImage } from "@/components/admin/admin-tools";
import { adminWorkspaceQuery, type AdminWorkspaceData } from "@/lib/admin-data";
import { slugify } from "@/lib/bakery";
import { supabase } from "@/integrations/supabase/client";
import type { Category } from "@/lib/store-data";

type CategoryDraft = { name: string; slug: string; description: string; imagePath: string | null; order: string; active: boolean };
const emptyDraft = (): CategoryDraft => ({ name: "", slug: "", description: "", imagePath: null, order: "0", active: true });

export function CategoryManager({ data }: { data: AdminWorkspaceData }) {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<CategoryDraft>(emptyDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const paths = data.categories.flatMap((category) => category.image_path ? [category.image_path] : []);
  const { data: images } = useSuspenseQuery(adminImageUrlsQuery("product-images", paths));

  function patchDraft(patch: Partial<CategoryDraft>) {
    setDraft((current) => ({ ...current, ...patch }));
  }

  function beginEdit(category: Category) {
    setEditingId(category.id);
    setDraft({ name: category.name, slug: category.slug, description: category.description, imagePath: category.image_path, order: String(category.display_order), active: category.is_active });
    setSelectedFile(null);
  }

  function reset() {
    setEditingId(null);
    setDraft(emptyDraft());
    setSelectedFile(null);
  }

  async function saveCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = draft.name.trim();
    const slug = slugify(draft.slug || name);
    const displayOrder = Number(draft.order);
    if (name.length < 2 || !slug || !Number.isInteger(displayOrder)) return toast.error("Add a category name and a whole-number display order.");
    setSaving(true);
    try {
      const imagePath = selectedFile ? await uploadAdminImage(selectedFile, "categories") : draft.imagePath;
      const payload = { name, slug, description: draft.description.trim(), image_path: imagePath, display_order: displayOrder, is_active: draft.active };
      const response = editingId
        ? await supabase.from("categories").update(payload).eq("id", editingId)
        : await supabase.from("categories").insert(payload);
      if (response.error) throw new Error(response.error.code === "23505" ? "That category address is already in use." : "The category could not be saved.");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: adminWorkspaceQuery.queryKey }),
        queryClient.invalidateQueries({ queryKey: ["storefront", "categories"] }),
      ]);
      reset();
      toast.success(editingId ? "Collection updated." : "Collection added.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The category could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  async function removeCategory(category: Category) {
    if (!window.confirm(`Remove ${category.name}? Products in this collection will remain listed.`)) return;
    const { error } = await supabase.from("categories").delete().eq("id", category.id);
    if (error) return toast.error("The collection could not be removed.");
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: adminWorkspaceQuery.queryKey }),
      queryClient.invalidateQueries({ queryKey: ["storefront", "categories"] }),
      queryClient.invalidateQueries({ queryKey: ["storefront", "products"] }),
    ]);
    toast.success("Collection removed.");
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="eyebrow">Organize the menu</p><h2 className="mt-2 font-display text-3xl">Collections</h2></div>
        <p className="text-sm text-muted-foreground">{data.categories.length} total</p>
      </div>
      <form className="admin-form" onSubmit={saveCategory}>
        <div className="flex items-center justify-between gap-4">
          <div><h3 className="font-display text-2xl">{editingId ? "Edit collection" : "Add a collection"}</h3><p className="mt-1 text-xs text-muted-foreground">Hidden collections are not shown to visitors.</p></div>
          {editingId && <Button type="button" size="icon" variant="ghost" aria-label="Cancel editing" onClick={reset}><X aria-hidden="true" /></Button>}
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="space-y-2"><Label htmlFor="category-name">Name</Label><Input id="category-name" value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value, ...(editingId ? {} : { slug: slugify(event.target.value) }) }))} required minLength={2} maxLength={100} /></div>
          <div className="space-y-2"><Label htmlFor="category-slug">Web address name</Label><Input id="category-slug" value={draft.slug} onChange={(event) => patchDraft({ slug: event.target.value })} required maxLength={120} /></div>
          <div className="space-y-2"><Label htmlFor="category-order">Display order</Label><Input id="category-order" type="number" step="1" value={draft.order} onChange={(event) => patchDraft({ order: event.target.value })} /></div>
          <div className="space-y-2"><Label htmlFor="category-image">Collection photo</Label><Input id="category-image" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setSelectedFile(event.currentTarget.files?.item(0) ?? null)} /></div>
          <div className="space-y-2 md:col-span-2"><Label htmlFor="category-description">Description</Label><Textarea id="category-description" value={draft.description} onChange={(event) => patchDraft({ description: event.target.value })} rows={3} maxLength={500} /></div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-5">
          <label className="flex items-center gap-2 text-sm"><Checkbox checked={draft.active} onCheckedChange={(value) => patchDraft({ active: value === true })} /><span>Visible on site</span></label>
          {draft.imagePath && images[draft.imagePath] && <img className="size-14 rounded-sm object-cover" src={images[draft.imagePath]} alt="Current collection" />}
          {selectedFile && <p className="flex items-center gap-2 text-xs text-muted-foreground"><ImagePlus className="size-4" aria-hidden="true" /> New photo selected</p>}
        </div>
        <div className="mt-6 flex gap-3"><Button type="submit" disabled={saving}><Plus aria-hidden="true" />{saving ? "Saving…" : editingId ? "Save changes" : "Add collection"}</Button>{editingId && <Button type="button" variant="outline" onClick={reset}>Cancel</Button>}</div>
      </form>
      <div className="divide-y divide-border border-y border-border">
        {data.categories.map((category) => (
          <article key={category.id} className="flex flex-wrap items-center gap-4 py-4">
            {category.image_path && images[category.image_path] ? <img className="size-14 rounded-sm object-cover" src={images[category.image_path]} alt="" /> : <div className="grid size-14 place-items-center rounded-sm bg-secondary text-secondary-foreground"><ImagePlus className="size-5" aria-hidden="true" /></div>}
            <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="font-medium">{category.name}</h3><Badge variant={category.is_active ? "secondary" : "outline"}>{category.is_active ? "Visible" : "Hidden"}</Badge></div><p className="mt-1 text-xs text-muted-foreground">Order {category.display_order} · {category.description || "No description"}</p></div>
            <div className="flex gap-1"><Button type="button" size="icon" variant="ghost" aria-label={`Edit ${category.name}`} onClick={() => beginEdit(category)}><Pencil aria-hidden="true" /></Button><Button type="button" size="icon" variant="ghost" aria-label={`Remove ${category.name}`} onClick={() => void removeCategory(category)}><Trash2 aria-hidden="true" /></Button></div>
          </article>
        ))}
      </div>
    </div>
  );
}
