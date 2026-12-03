import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/products")({ component: ProductsPage });

function ProductsPage() {
  return <main className="min-h-screen bg-background" />;
}