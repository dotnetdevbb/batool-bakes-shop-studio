# Finish Batool Bakes Studio

## Customer experience
- Replace the blank home page with a polished bakery storefront using the supplied photographs and real database content.
- Add product browsing and details, category search and filters, WhatsApp ordering, About, Contact, and customer reviews.
- Keep empty inventory and review states honest; do not invent products, testimonials, prices, or contact details.

## Admin experience
- Add email/password admin sign-in and protected pages for the dashboard, products, categories, reviews, orders, and business settings.
- Keep every privileged read and change verified by the existing admin role and database access rules.
- Support private product and review photo uploads, including a validated guest-review photo path.

## Technical approach
- Use the existing TanStack Start routes, React Query patterns, Lovable Cloud tables, and generated client.
- Preserve private storage: expose only selected public business settings, issue short-lived links for active product and approved review photos, and validate guest uploads before creating one-time upload links.
- Add only the database access objects and constraints needed for those flows, then verify routes, interactions, mobile layouts, metadata, and the security scan.