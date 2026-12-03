import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/reviews")({ component: ReviewsPage });

function ReviewsPage() {
  return <main className="min-h-screen bg-background" />;
}