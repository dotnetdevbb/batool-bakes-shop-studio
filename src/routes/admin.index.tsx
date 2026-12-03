import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/admin/")({ component: AdminPage });

function AdminPage() {
  return <main className="min-h-screen bg-background" />;
}