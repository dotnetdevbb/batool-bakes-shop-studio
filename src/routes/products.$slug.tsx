import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/products/$slug")({ component: ProductPage });

function ProductPage() {
  return <main className="min-h-screen bg-background" />;
}