import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/admin/login")({ component: AdminLoginPage });

function AdminLoginPage() {
  return <main className="min-h-screen bg-background" />;
}