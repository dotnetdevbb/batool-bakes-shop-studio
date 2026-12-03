import { useState, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, Menu, Wheat, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppAuth } from "@/lib/auth-context";
import { safeExternalUrl, createWhatsAppUrl } from "@/lib/bakery";
import { supabase } from "@/integrations/supabase/client";
import type { StorefrontSettings } from "@/lib/store-data";

type StoreShellProps = {
  children: ReactNode;
  settings?: StorefrontSettings | null;
};

const navigation = [
  { to: "/products" as const, label: "The bakery" },
  { to: "/about" as const, label: "Our story" },
  { to: "/reviews" as const, label: "Reviews" },
  { to: "/contact" as const, label: "Contact" },
];

function productsSearch() {
  return { q: undefined, category: undefined, sort: undefined };
}

export function StoreShell({ children, settings }: StoreShellProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, initialized } = useAppAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const orderUrl = createWhatsAppUrl(settings?.whatsapp_number, "Hello Batool Bakes Studio, I'd like to ask about ordering.");
  const instagramUrl = safeExternalUrl(settings?.instagram_url);
  const tiktokUrl = safeExternalUrl(settings?.tiktok_url);

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/admin/login", replace: true });
  }

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="relative z-30 border-b border-border/70 bg-background">
        <div className="mx-auto flex min-h-20 max-w-7xl items-center justify-between gap-5 px-5 sm:px-8">
          <Link to="/" className="group flex items-center gap-3" aria-label="Batool Bakes Studio home">
            <span className="grid size-10 place-items-center rounded-full border border-primary/20 bg-accent/70 text-primary">
              <Wheat className="size-5" aria-hidden="true" />
            </span>
            <span className="flex flex-col leading-none">
              <span className="font-display text-xl">{settings?.business_name || "Batool Bakes Studio"}</span>
              <span className="mt-1 text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Baked with care</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-7 md:flex" aria-label="Main navigation">
            <Link to="/" className="nav-link">Home</Link>
            <Link to="/products" search={productsSearch()} className="nav-link">The bakery</Link>
            <Link to="/about" className="nav-link">Our story</Link>
            <Link to="/reviews" className="nav-link">Reviews</Link>
            <Link to="/contact" className="nav-link">Contact</Link>
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            {orderUrl ? (
              <Button asChild size="sm">
                <a href={orderUrl} target="_blank" rel="noreferrer">
                  Order on WhatsApp <ArrowUpRight aria-hidden="true" />
                </a>
              </Button>
            ) : (
              <Button asChild size="sm" variant="outline">
                <Link to="/contact">Get in touch</Link>
              </Button>
            )}
            {initialized && (user ? (
              <div className="flex items-center gap-1">
                <Button asChild size="icon" variant="ghost" aria-label="Open studio dashboard" title="Studio dashboard">
                  <Link to="/admin"><Wheat aria-hidden="true" /></Link>
                </Button>
                <Button type="button" size="sm" variant="ghost" onClick={signOut}>Sign out</Button>
              </div>
            ) : (
              <Button asChild size="icon" variant="ghost" aria-label="Studio sign in" title="Studio sign in">
                <Link to="/admin/login"><Wheat aria-hidden="true" /></Link>
              </Button>
            ))}
          </div>

          <Button
            className="md:hidden"
            size="icon"
            variant="outline"
            type="button"
            aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </Button>
        </div>

        {menuOpen && (
          <div className="border-t border-border bg-background px-5 py-5 md:hidden">
            <nav className="mx-auto flex max-w-7xl flex-col gap-1" aria-label="Mobile navigation">
              <Link to="/" className="mobile-nav-link" onClick={closeMenu}>Home</Link>
              <Link to="/products" search={productsSearch()} className="mobile-nav-link" onClick={closeMenu}>The bakery</Link>
              <Link to="/about" className="mobile-nav-link" onClick={closeMenu}>Our story</Link>
              <Link to="/reviews" className="mobile-nav-link" onClick={closeMenu}>Reviews</Link>
              <Link to="/contact" className="mobile-nav-link" onClick={closeMenu}>Contact</Link>
              {initialized && (user ? (
                <div className="flex flex-wrap gap-2 pt-3">
                  <Button asChild variant="outline"><Link to="/admin" onClick={closeMenu}>Studio dashboard</Link></Button>
                  <Button type="button" variant="ghost" onClick={() => { closeMenu(); void signOut(); }}>Sign out</Button>
                </div>
              ) : (
                <Button asChild variant="outline" className="mt-3 w-fit"><Link to="/admin/login" onClick={closeMenu}>Studio sign in</Link></Button>
              ))}
            </nav>
          </div>
        )}
      </header>

      <main>{children}</main>

      <footer className="mt-20 border-t border-border bg-secondary/35">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <p className="font-display text-2xl">{settings?.business_name || "Batool Bakes Studio"}</p>
            <p className="mt-3 max-w-sm text-sm leading-6 text-muted-foreground">
              {settings?.footer_text || "Cakes, pastries, savouries, breads, and desserts for everyday moments and celebrations."}
            </p>
          </div>
          <div>
            <p className="eyebrow">Explore</p>
            <div className="mt-4 flex flex-col gap-2 text-sm">
              <Link className="footer-link" to="/products" search={productsSearch()}>The bakery</Link>
              <Link className="footer-link" to="/about">Our story</Link>
              <Link className="footer-link" to="/reviews">Customer reviews</Link>
              <Link className="footer-link" to="/contact">Contact</Link>
              <Link className="footer-link" to="/admin/login">Studio sign in</Link>
            </div>
          </div>
          <div>
            <p className="eyebrow">Say hello</p>
            <div className="mt-4 flex flex-col gap-2 text-sm text-muted-foreground">
              {settings?.contact_phone && <a className="footer-link" href={`tel:${settings.contact_phone}`}>{settings.contact_phone}</a>}
              {settings?.contact_email && <a className="footer-link" href={`mailto:${settings.contact_email}`}>{settings.contact_email}</a>}
              {settings?.address && <p>{settings.address}</p>}
              <div className="flex gap-4 pt-1">
                {instagramUrl && <a className="footer-link" href={instagramUrl} target="_blank" rel="noreferrer">Instagram</a>}
                {tiktokUrl && <a className="footer-link" href={tiktokUrl} target="_blank" rel="noreferrer">TikTok</a>}
              </div>
              {!settings?.contact_phone && !settings?.contact_email && !settings?.address && !instagramUrl && !tiktokUrl && (
                <p>Contact details will appear here when they are added.</p>
              )}
            </div>
          </div>
        </div>
        <div className="border-t border-border/70 px-5 py-4 text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} {settings?.business_name || "Batool Bakes Studio"}
        </div>
      </footer>
    </div>
  );
}
