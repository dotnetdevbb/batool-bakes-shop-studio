import { Link, useRouter } from "@tanstack/react-router";
import type { ErrorComponentProps } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export function RouteError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <section className="mx-auto max-w-3xl px-5 py-20 text-center" role="alert">
      <p className="eyebrow">A small pause</p>
      <h1 className="mt-3 font-display text-4xl">This page could not load</h1>
      <p className="mt-3 text-sm text-muted-foreground">
        {error instanceof Error ? error.message : "Please try again in a moment."}
      </p>
      <Button className="mt-6" onClick={() => { router.invalidate(); reset(); }}>Try again</Button>
    </section>
  );
}

export function RouteNotFound() {
  return (
    <section className="mx-auto max-w-3xl px-5 py-20 text-center">
      <p className="eyebrow">Not on the menu</p>
      <h1 className="mt-3 font-display text-4xl">We couldn't find that page</h1>
      <p className="mt-3 text-sm text-muted-foreground">The page may have moved or is not available yet.</p>
      <Button asChild className="mt-6"><Link to="/">Return home</Link></Button>
    </section>
  );
}
