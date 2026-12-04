import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight, Clock3, Mail, MapPin, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StoreShell } from "@/components/bakery/store-shell";
import { RouteError } from "@/components/bakery/route-feedback";
import { createWhatsAppUrl, safeExternalUrl } from "@/lib/bakery";
import { storefrontSettingsQuery } from "@/lib/store-data";

export const Route = createFileRoute("/contact")({
  loader: ({ context }) => context.queryClient.ensureQueryData(storefrontSettingsQuery),
  head: () => ({
    meta: [
      { title: "Contact | Batool Bakes Studio" },
      { name: "description", content: "Contact Batool Bakes Studio about bakery products, availability, and orders." },
      { property: "og:title", content: "Contact | Batool Bakes Studio" },
      { property: "og:description", content: "Contact Batool Bakes Studio about bakery products, availability, and orders." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ContactPage,
  errorComponent: RouteError,
});

function ContactPage() {
  const { data: settings } = useSuspenseQuery(storefrontSettingsQuery);
  const whatsAppUrl = createWhatsAppUrl(settings?.whatsapp_number, "Hello Batool Bakes Studio, I'd like to enquire.");
  const instagramUrl = safeExternalUrl(settings?.instagram_url);
  const tiktokUrl = safeExternalUrl(settings?.tiktok_url);
  const hours = typeof settings?.business_hours === "object" && settings.business_hours !== null && !Array.isArray(settings.business_hours)
    ? Object.entries(settings.business_hours).filter((entry): entry is [string, string] => typeof entry[1] === "string" && Boolean(entry[1]))
    : [];

  return (
    <StoreShell settings={settings}>
      <section className="bg-secondary/25">
        <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 md:py-20">
          <p className="eyebrow">Get in touch</p>
          <h1 className="section-title mt-3">We'd love to hear from you.</h1>
          <p className="mt-4 max-w-xl text-sm leading-6 text-muted-foreground">Ask about a product, availability, or a celebration order. Contact options appear here when the studio adds them.</p>
        </div>
      </section>
      <section className="mx-auto grid max-w-7xl gap-12 px-5 py-12 sm:px-8 md:grid-cols-[0.8fr_1.2fr] md:py-16">
        <div>
          <p className="eyebrow">The studio</p>
          <h2 className="mt-2 font-display text-3xl">Contact details</h2>
          <div className="mt-6 space-y-5">
            {whatsAppUrl && <ContactLine icon={<Phone aria-hidden="true" />} title="WhatsApp" value={settings?.whatsapp_number || ""} href={whatsAppUrl} />}
            {settings?.contact_phone && <ContactLine icon={<Phone aria-hidden="true" />} title="Phone" value={settings.contact_phone} href={`tel:${settings.contact_phone}`} />}
            {settings?.contact_email && <ContactLine icon={<Mail aria-hidden="true" />} title="Email" value={settings.contact_email} href={`mailto:${settings.contact_email}`} />}
            {settings?.address && <ContactLine icon={<MapPin aria-hidden="true" />} title="Address" value={settings.address} />}
            {hours.length > 0 && (
              <div className="flex gap-3 border-t border-border pt-4">
                <Clock3 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                <div>
                  <p className="text-xs uppercase tracking-[0.12em] text-muted-foreground">Business hours</p>
                  <dl className="mt-2 space-y-1 text-sm">
                    {hours.map(([day, value]) => <div key={day} className="flex gap-3"><dt className="min-w-24 capitalize">{day}</dt><dd className="text-muted-foreground">{value}</dd></div>)}
                  </dl>
                </div>
              </div>
            )}
            {!whatsAppUrl && !settings?.contact_phone && !settings?.contact_email && !settings?.address && hours.length === 0 && (
              <p className="border-t border-border pt-4 text-sm leading-6 text-muted-foreground">Contact details have not been added yet. Please check back soon.</p>
            )}
          </div>
        </div>
        <div className="border-t border-border pt-6 md:pt-0 md:border-t-0 md:border-l md:pl-10">
          <p className="eyebrow">Follow along</p>
          <h2 className="mt-2 font-display text-3xl">Find the studio online</h2>
          <div className="mt-6 flex flex-wrap gap-3">
            {instagramUrl && <Button asChild variant="outline"><a href={instagramUrl} target="_blank" rel="noreferrer">Instagram <ArrowUpRight aria-hidden="true" /></a></Button>}
            {tiktokUrl && <Button asChild variant="outline"><a href={tiktokUrl} target="_blank" rel="noreferrer">TikTok <ArrowUpRight aria-hidden="true" /></a></Button>}
            {!instagramUrl && !tiktokUrl && <p className="text-sm text-muted-foreground">Social links will appear here when they are added.</p>}
          </div>
        </div>
      </section>
    </StoreShell>
  );
}

function ContactLine({ icon, title, value, href }: { icon: React.ReactNode; title: string; value: string; href?: string }) {
  return (
    <div className="flex gap-3 border-t border-border pt-4">
      <span className="mt-0.5 text-primary">{icon}</span>
      <div>
        <p className="text-xs uppercase tracking-[0.12em] text-muted-foreground">{title}</p>
        {href ? <a className="mt-1 inline-block text-sm hover:text-primary" href={href} target={href.startsWith("https://") ? "_blank" : undefined} rel={href.startsWith("https://") ? "noreferrer" : undefined}>{value}</a> : <p className="mt-1 text-sm">{value}</p>}
      </div>
    </div>
  );
}