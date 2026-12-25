"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useApp } from "@/context/AppContext";
import { useAuth } from "@/context/AuthContext";
import { logoutUser } from "@/lib/auth";
import ProtectedRoute from "@/components/ProtectedRoute";
import { AVATAR_LIST } from "@/lib/avatars";
import {
  ChefHat,
  Compass,
  Calendar,
  Heart,
  User,
  Mic,
  LogOut,
  Sparkles
} from "lucide-react";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { activeCookingRecipe } = useApp();
  const { user, userData } = useAuth();

  const activeAvatar = AVATAR_LIST.find(a => a.id === user?.photoURL) || AVATAR_LIST[0];

  const navLinks = [
    { href: "/home",         label: "Dapur",        icon: <ChefHat  /> },
    { href: "/discover",     label: "Jelajah",      icon: <Compass  /> },
    { href: "/meal-planner", label: "Meal Planner", icon: <Calendar /> },
    { href: "/saved",        label: "Favorit",      icon: <Heart    /> },
    { href: "/profile",      label: "Profil",       icon: <User     /> },
  ];

  return (
    <ProtectedRoute>
      <div style={{ minHeight: "100vh", display: "flex", backgroundColor: "var(--color-bg-primary)" }}>

      {/* ── DESKTOP SIDEBAR ── */}
      <aside
        className="hidden md:flex flex-col fixed h-full z-30"
        style={{
          width: "240px",
          padding: "20px 12px",
          backgroundColor: "var(--color-bg-secondary)",
          boxShadow: "1px 0 0 var(--color-separator)",
          gap: "4px"
        }}
      >
        {/* Logo area */}
        <div style={{ padding: "8px 12px 24px 12px", marginBottom: "4px" }}>
          <Link href="/home" style={{ display: "flex", alignItems: "center", gap: "10px", textDecoration: "none" }}>
            <div className="ios-nav-logo">
              <ChefHat className="w-4 h-4 text-white" />
            </div>
            <span className="ios-nav-brand-name">
              Dapur<span style={{ color: "var(--color-brand)" }}>Pintar</span>
            </span>
          </Link>
        </div>

        {/* Nav section label */}
        <p style={{
          fontSize: "11px",
          textTransform: "uppercase" as const,
          letterSpacing: "1.2px",
          color: "var(--color-label-tertiary)",
          padding: "0 12px 6px 12px",
          fontWeight: "var(--weight-semibold)"
        }}>
          Menu Utama
        </p>

        {/* Nav Links */}
        {navLinks.map((link) => {
          const isActive = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                padding: "10px 12px",
                borderRadius: "var(--radius-md)",
                minHeight: "44px",
                fontSize: "15px",
                fontWeight: isActive ? "500" : "400",
                backgroundColor: isActive ? "var(--color-brand-tint)" : "transparent",
                color: isActive ? "var(--color-brand)" : "var(--color-label-secondary)",
                textDecoration: "none",
                transition: "all 150ms var(--ease-ios)",
                cursor: "pointer"
              }}
              onMouseEnter={e => {
                if (!isActive) {
                  e.currentTarget.style.backgroundColor = "var(--color-bg-tertiary)";
                  e.currentTarget.style.color = "var(--color-label-primary)";
                }
              }}
              onMouseLeave={e => {
                if (!isActive) {
                  e.currentTarget.style.backgroundColor = "transparent";
                  e.currentTarget.style.color = "var(--color-label-secondary)";
                }
              }}
            >
              {React.cloneElement(link.icon, {
                style: {
                  width: "20px",
                  height: "20px",
                  flexShrink: 0,
                  color: "inherit"
                }
              })}
              <span>{link.label}</span>
            </Link>
          );
        })}

        {/* Active Cooking Session */}
        {activeCookingRecipe && (
          <div style={{ margin: "8px 0" }}>
            <div className="ios-card-inset flex flex-col" style={{ backgroundColor: "var(--color-accent-tint)", gap: "var(--space-2)" }}>
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 animate-pulse" style={{ color: "var(--color-accent)" }} />
                <span style={{ fontSize: "8px", fontWeight: "var(--weight-bold)", color: "var(--color-accent)", textTransform: "uppercase" as const, letterSpacing: "var(--tracking-wide)" }}>
                  Memasak Aktif
                </span>
              </div>
              <p className="line-clamp-1" style={{ fontSize: "var(--text-footnote)", fontWeight: "var(--weight-semibold)", color: "var(--color-label-primary)" }}>
                {activeCookingRecipe.title}
              </p>
              <Link
                href="/cooking"
                className="ios-btn-primary ios-btn-small flex items-center justify-center"
                style={{ backgroundColor: "var(--color-accent)", boxShadow: "none", width: "100%", gap: "var(--space-2)" }}
              >
                <Mic className="w-3.5 h-3.5" />
                <span>Masuk Mode Suara</span>
              </Link>
            </div>
          </div>
        )}

        {/* Profile + Logout — pushed to bottom */}
        <div style={{ marginTop: "auto", padding: "16px 12px 8px 12px", borderTop: "0.5px solid var(--color-separator)" }}>
          <Link
            href="/profile"
            style={{ display: "flex", alignItems: "center", gap: "var(--space-3)", textDecoration: "none", borderRadius: "var(--radius-md)", padding: "4px 0" }}
          >
            <div
              style={{ width: "32px", height: "32px", borderRadius: "50%", flexShrink: 0, overflow: "hidden" }}
              dangerouslySetInnerHTML={{ __html: activeAvatar.svg }}
            />
            <div style={{ minWidth: 0, flex: 1 }}>
              <p style={{ fontSize: "13px", fontWeight: "500", color: "var(--color-label-primary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" as const }}>
                {userData?.name || user?.displayName}
              </p>
              <p style={{ fontSize: "11px", color: "var(--color-label-tertiary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" as const }}>
                {userData?.role || "Pemula"}
              </p>
            </div>
          </Link>

          <button
            onClick={() => { logoutUser(); router.push("/auth/login"); }}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              marginTop: "8px",
              padding: "6px 0",
              fontSize: "12px",
              color: "var(--color-label-tertiary)",
              background: "none",
              border: "none",
              cursor: "pointer",
              transition: "color 150ms",
              fontFamily: "var(--font-sans)",
              width: "100%"
            }}
            onMouseEnter={e => (e.currentTarget.style.color = "var(--color-error)")}
            onMouseLeave={e => (e.currentTarget.style.color = "var(--color-label-tertiary)")}
          >
            <LogOut style={{ width: "14px", height: "14px" }} />
            <span>Keluar Akun</span>
          </button>
        </div>
      </aside>

      {/* Desktop sidebar spacer */}
      <div className="hidden md:block" style={{ width: "240px", flexShrink: 0 }} />

      {/* ── MAIN CONTENT ── */}
      <main
        style={{
          flex: 1,
          overflowY: "auto" as const,
          padding: "40px 48px",
          backgroundColor: "var(--color-bg-primary)",
          minWidth: 0,
          paddingBottom: "80px"
        }}
        className="md:pb-10"
      >
        {children}
      </main>

      {/* ── MOBILE BOTTOM NAV ── */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 flex justify-around items-center z-40"
        style={{
          padding: "8px 16px",
          backgroundColor: "rgba(242,242,247,0.92)",
          backdropFilter: "blur(20px) saturate(180%)",
          WebkitBackdropFilter: "blur(20px) saturate(180%)",
          borderTop: "0.5px solid var(--color-separator)"
        }}
      >
        {navLinks.map((link) => {
          const isActive = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              style={{
                display: "flex",
                flexDirection: "column" as const,
                alignItems: "center",
                padding: "var(--space-2)",
                borderRadius: "var(--radius-md)",
                color: isActive ? "var(--color-brand)" : "var(--color-label-secondary)",
                transform: isActive ? "scale(1.05)" : "scale(1)",
                transition: "all 150ms var(--ease-ios)",
                textDecoration: "none"
              }}
            >
              {React.cloneElement(link.icon, {
                style: { width: "20px", height: "20px", color: "inherit" }
              })}
              <span style={{ fontSize: "9px", fontWeight: isActive ? "600" : "500", marginTop: "2px" }}>
                {link.label}
              </span>
            </Link>
          );
        })}

        {activeCookingRecipe && (
          <Link
            href="/cooking"
            style={{ display: "flex", flexDirection: "column" as const, alignItems: "center", padding: "var(--space-2)", color: "var(--color-accent)", textDecoration: "none" }}
            className="animate-pulse"
          >
            <Mic style={{ width: "20px", height: "20px", color: "inherit" }} />
            <span style={{ fontSize: "9px", fontWeight: "600", marginTop: "2px" }}>Masak</span>
          </Link>
        )}
      </nav>

    </div>
    </ProtectedRoute>
  );
}
