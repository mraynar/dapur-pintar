"use client";

import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Loader } from "lucide-react";

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push("/auth/login");
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center" style={{ backgroundColor: "var(--color-bg-primary)" }}>
        <Loader className="w-8 h-8 animate-spin" style={{ color: "var(--color-brand)" }} />
        <p style={{ marginTop: "var(--space-4)", fontSize: "var(--text-footnote)", fontWeight: "var(--weight-medium)", color: "var(--color-label-secondary)" }}>
          Memuat sesi Anda...
        </p>
      </div>
    );
  }

  if (!user) return null;

  return <>{children}</>;
}
