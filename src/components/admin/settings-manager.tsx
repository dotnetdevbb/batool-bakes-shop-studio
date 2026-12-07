import { useState, type FormEvent } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { ImagePlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { adminImageUrlsQuery, uploadAdminImage } from "@/components/admin/admin-tools";
import { adminWorkspaceQuery, type AdminWorkspaceData } from "@/lib/admin-data";
import { storefrontSettingsQuery } from "@/lib/store-data";
import { supabase } from "@/integrations/supabase/client";
import type { Json, Tables } from "@/integrations/supabase/types";

type SettingsRow = Tables<"site_settings">;
type ImageField = "logo_path" | "hero_image_path" | "about_image_path";
type SettingsDraft = {
  business_name: string; logo_path: string | null; hero_heading: string; hero_description: string;
  hero_image_path: string | null; whatsapp_number: string; instagram_url: string; tiktok_url: string;
  contact_phone: string; contact_email: string; address: string; about_title: string; about_content: string;
  about_image_path: string | null; footer_text: string; business_hours: Record<string, string>;
};

const days = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

function readHours(value: Json) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return {} as Record<string, string>;
  return Object.fromEntries(Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === "string"));
}

function fromSettings(settings: SettingsRow): SettingsDraft {
  return {
    business_name: settings.business_name,
    logo_path: settings.logo_path,
    hero_heading: settings.hero_heading,
    hero_description: settings.hero_description,
    hero_image_path: settings.hero_image_path,
    whatsapp_number: settings.whatsapp_number,
    instagram_url: settings.instagram_url,
    tiktok_url: settings.tiktok_url,
    contact_phone: settings.contact_phone,
    contact_email: settings.contact_email,
    address: settings.address,
    about_title: settings.about_title,
    about_content: settings.about_content,
    about_image_path: settings.about_image_path,
    footer_text: settings.footer_text,
    business_hours: readHours(settings.business_hours),
  };
}

function SettingsImage({ label, path, url, onChange }: { label: string; path: string | null; url?: string; onChange: (file: File | null) => void }) {
  const id = `settings-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => onChange(event.currentTarget.files?.item(0) ?? null)} />
      <div className="flex items-center gap-3">
        {url ? <img className="size-14 rounded-sm object-cover" src={url} alt={`${label} preview`} /> : <ImagePlus className="size-5 text-muted-foreground" aria-hidden="true" />}
        <p className="text-xs text-muted-foreground">{path ? "Current private image" : "No image selected"}</p>
      </div>
    </div>
  );
}

export function SettingsManager({ data }: { data: AdminWorkspaceData }) {
  const settings = data.settings;
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<SettingsDraft | null>(() => settings ? fromSettings(settings) : null);
  const [saving, setSaving] = useState(false);
  const paths = [draft?.logo_path, draft?.hero_image_path, draft?.about_image_path].filter((path): path is string => Boolean(path));
  const { data: images } = useSuspenseQuery(adminImageUrlsQuery("product-images", paths));

  if (!settings || !draft) return <div className="empty-band">The studio settings are not available.</div>;

  function patch<K extends keyof SettingsDraft>(key: K, value: SettingsDraft[K]) {
    setDraft((current) => current ? { ...current, [key]: value } : current);
  }

  async function uploadImage(field: ImageField, file: File | null) {
    if (!file) return;
    try {
      const path = await uploadAdminImage(file, "site");
      patch(field, path);
      toast.success("Image uploaded. Save the settings to publish it.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The image could not be uploaded.");
    }
  }

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    const update = {
      business_name: draft.business_name.trim() || "Batool Bakes Studio",
      logo_path: draft.logo_path,
      hero_heading: draft.hero_heading.trim(),
      hero_description: draft.hero_description.trim(),
      hero_image_path: draft.hero_image_path,
      whatsapp_number: draft.whatsapp_number.trim(),
      instagram_url: draft.instagram_url.trim(),
      tiktok_url: draft.tiktok_url.trim(),
      contact_phone: draft.contact_phone.trim(),
      contact_email: draft.contact_email.trim(),
      address: draft.address.trim(),
      business_hours: draft.business_hours as Json,
      about_title: draft.about_title.trim(),
      about_content: draft.about_content.trim(),
      about_image_path: draft.about_image_path,
      footer_text: draft.footer_text.trim(),
      updated_at: new Date().toISOString(),
    };
    const { error } = await supabase.from("site_settings").update(update).eq("id", 1);
    setSaving(false);
    if (error) return toast.error("The studio settings could not be saved.");
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: adminWorkspaceQuery.queryKey }),
      queryClient.invalidateQueries({ queryKey: storefrontSettingsQuery.queryKey }),
    ]);
    toast.success("Studio settings saved.");
  }

  return (
    <div className="space-y-8">
      <div><p className="eyebrow">The public face of the bakery</p><h2 className="mt-2 font-display text-3xl">Website settings</h2></div>
      <form className="admin-form space-y-8" onSubmit={saveSettings}>
        <section>
          <h3 className="font-display text-2xl">Brand and home page</h3>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div className="space-y-2"><Label htmlFor="settings-business-name">Business name</Label><Input id="settings-business-name" value={draft.business_name} onChange={(event) => patch("business_name", event.target.value)} maxLength={120} /></div>
            <div className="space-y-2"><Label htmlFor="settings-hero-heading">Main heading</Label><Input id="settings-hero-heading" value={draft.hero_heading} onChange={(event) => patch("hero_heading", event.target.value)} maxLength={160} /></div>
            <div className="space-y-2 md:col-span-2"><Label htmlFor="settings-hero-description">Introduction</Label><Textarea id="settings-hero-description" value={draft.hero_description} onChange={(event) => patch("hero_description", event.target.value)} rows={3} maxLength={1000} /></div>
          </div>
          <div className="mt-5 grid gap-5 md:grid-cols-3">
            <SettingsImage label="Logo" path={draft.logo_path} url={draft.logo_path ? images[draft.logo_path] : undefined} onChange={(file) => void uploadImage("logo_path", file)} />
            <SettingsImage label="Hero image" path={draft.hero_image_path} url={draft.hero_image_path ? images[draft.hero_image_path] : undefined} onChange={(file) => void uploadImage("hero_image_path", file)} />
            <SettingsImage label="About image" path={draft.about_image_path} url={draft.about_image_path ? images[draft.about_image_path] : undefined} onChange={(file) => void uploadImage("about_image_path", file)} />
          </div>
        </section>

        <section className="border-t border-border pt-7">
          <h3 className="font-display text-2xl">Contact and social links</h3>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div className="space-y-2"><Label htmlFor="settings-whatsapp">WhatsApp number</Label><Input id="settings-whatsapp" value={draft.whatsapp_number} onChange={(event) => patch("whatsapp_number", event.target.value)} placeholder="Include country code" maxLength={40} /></div>
            <div className="space-y-2"><Label htmlFor="settings-phone">Contact phone</Label><Input id="settings-phone" value={draft.contact_phone} onChange={(event) => patch("contact_phone", event.target.value)} maxLength={40} /></div>
            <div className="space-y-2"><Label htmlFor="settings-email">Contact email</Label><Input id="settings-email" type="email" value={draft.contact_email} onChange={(event) => patch("contact_email", event.target.value)} maxLength={254} /></div>
            <div className="space-y-2"><Label htmlFor="settings-address">Address or service area</Label><Input id="settings-address" value={draft.address} onChange={(event) => patch("address", event.target.value)} maxLength={300} /></div>
            <div className="space-y-2"><Label htmlFor="settings-instagram">Instagram URL</Label><Input id="settings-instagram" type="url" value={draft.instagram_url} onChange={(event) => patch("instagram_url", event.target.value)} placeholder="https://…" /></div>
            <div className="space-y-2"><Label htmlFor="settings-tiktok">TikTok URL</Label><Input id="settings-tiktok" type="url" value={draft.tiktok_url} onChange={(event) => patch("tiktok_url", event.target.value)} placeholder="https://…" /></div>
          </div>
        </section>

        <section className="border-t border-border pt-7">
          <h3 className="font-display text-2xl">About and footer</h3>
          <div className="mt-5 grid gap-4">
            <div className="space-y-2"><Label htmlFor="settings-about-title">About heading</Label><Input id="settings-about-title" value={draft.about_title} onChange={(event) => patch("about_title", event.target.value)} maxLength={160} /></div>
            <div className="space-y-2"><Label htmlFor="settings-about-content">About content</Label><Textarea id="settings-about-content" value={draft.about_content} onChange={(event) => patch("about_content", event.target.value)} rows={5} maxLength={3000} /></div>
            <div className="space-y-2"><Label htmlFor="settings-footer">Footer text</Label><Textarea id="settings-footer" value={draft.footer_text} onChange={(event) => patch("footer_text", event.target.value)} rows={2} maxLength={500} /></div>
          </div>
        </section>

        <section className="border-t border-border pt-7">
          <h3 className="font-display text-2xl">Business hours</h3>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {days.map((day) => <div key={day} className="space-y-2"><Label htmlFor={`hours-${day}`} className="capitalize">{day}</Label><Input id={`hours-${day}`} value={draft.business_hours[day] ?? ""} onChange={(event) => patch("business_hours", { ...draft.business_hours, [day]: event.target.value })} placeholder="e.g. 10 am – 6 pm" maxLength={80} /></div>)}
          </div>
        </section>
        <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save website settings"}</Button>
      </form>
    </div>
  );
}
