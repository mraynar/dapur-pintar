"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/context/AppContext";
import { RecipeDetailModal } from "@/components/RecipeDetailModal";
import { RecipeImage } from "@/components/RecipeImage";
import type { Recipe } from "@/types/recipe";
import { Heart, Clock, Flame, FolderHeart } from "lucide-react";

export default function SavedRecipesPage() {
  const router = useRouter();
  const { savedRecipes, toggleSaveRecipe } = useApp();
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [activeTab, setActiveTab] = useState("all");

  const tabs = [
    { id: "all",      name: "Semua Koleksi" },
    { id: "regional", name: "Khas Daerah" },
    { id: "easy",     name: "Praktis" }
  ];

  const filteredRecipes = savedRecipes.filter(recipe => {
    if (activeTab === "regional") return recipe.isRegionalSpecialty;
    if (activeTab === "easy") return recipe.difficulty === "Mudah";
    return true;
  });

  return (
    <div className="flex flex-col" style={{ gap: "var(--space-8)" }}>

      {/* Header */}
      <div>
        <h1 style={{ fontSize: "var(--text-title-1)", fontWeight: "var(--weight-bold)", color: "var(--color-label-primary)", letterSpacing: "var(--tracking-snug)" }}>
          Koleksi Tersimpan
        </h1>
        <p style={{ fontSize: "var(--text-subhead)", color: "var(--color-label-secondary)", marginTop: "var(--space-1)" }}>
          Daftar masakan Indonesia pilihan yang siap Anda kreasikan kapan saja.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex" style={{ gap: "var(--space-2)", borderBottom: "0.5px solid var(--color-separator)", paddingBottom: "2px" }}>
        {tabs.map(tab => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`saved-tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: "var(--space-3) var(--space-4)",
                fontSize: "var(--text-footnote)",
                fontWeight: "var(--weight-bold)",
                backgroundColor: "transparent",
                border: "none",
                borderBottom: isActive ? "2px solid var(--color-brand)" : "2px solid transparent",
                color: isActive ? "var(--color-brand)" : "var(--color-label-secondary)",
                cursor: "pointer",
                outline: "none",
                transition: "all var(--duration-fast) var(--ease-ios)",
                fontFamily: "var(--font-sans)"
              }}
            >
              {tab.name}
            </button>
          );
        })}
      </div>

      {/* Empty State */}
      {filteredRecipes.length === 0 ? (
        <div className="ios-card-standard ios-empty-state" style={{ gap: "var(--space-4)" }}>
          <FolderHeart className="w-12 h-12" style={{ color: "var(--color-label-tertiary)" }} />
          <h3 className="ios-empty-title">Koleksi Masih Kosong</h3>
          <p className="ios-empty-body">
            Jelajahi masakan Nusantara menarik di halaman Dapur Pintar dan ketuk ikon hati untuk menyimpannya di sini.
          </p>
          <div className="ios-empty-cta">
            <button onClick={() => router.push("/home")} className="ios-btn-primary">
              Cari Resep Sekarang
            </button>
          </div>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3" style={{ gap: "var(--space-6)" }}>
          {filteredRecipes.map((recipe) => (
            <div
              key={recipe.id}
              onClick={() => setSelectedRecipe(recipe)}
              className="ios-card-standard ios-card-clickable flex flex-col justify-between group"
              style={{ padding: "0", overflow: "hidden" }}
            >
              {/* Image area */}
              <div
                className="h-44 relative overflow-hidden"
                style={{ backgroundColor: "var(--color-brand-tint)" }}
              >
                <RecipeImage
                  title={recipe.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{ background: "linear-gradient(to top, rgba(0,0,0,0.22) 0%, transparent 50%)" }}
                />
                <button
                  onClick={(e) => { e.stopPropagation(); toggleSaveRecipe(recipe); }}
                  className="absolute flex items-center justify-center"
                  style={{
                    top: "10px",
                    right: "10px",
                    width: "32px",
                    height: "32px",
                    borderRadius: "var(--radius-sm)",
                    backgroundColor: "rgba(255,255,255,0.92)",
                    boxShadow: "var(--shadow-xs)",
                    border: "none",
                    cursor: "pointer"
                  }}
                  title="Hapus dari Favorit"
                >
                  <Heart className="w-4 h-4" style={{ color: "var(--color-error)", fill: "var(--color-error)" }} />
                </button>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between" style={{ gap: "var(--space-3)" }}>
                <div className="flex flex-col" style={{ gap: "6px" }}>
                  <h3
                    className="group-hover:text-[var(--color-brand)] transition-colors line-clamp-1"
                    style={{ fontSize: "var(--text-subhead)", fontWeight: "var(--weight-bold)", color: "var(--color-label-primary)" }}
                  >
                    {recipe.title}
                  </h3>
                  <p className="line-clamp-2 min-h-[38px]" style={{ fontSize: "var(--text-footnote)", color: "var(--color-label-secondary)", lineHeight: "var(--leading-normal)" }}>
                    {recipe.description}
                  </p>
                </div>

                <div className="flex justify-between items-center" style={{ paddingTop: "var(--space-3)", borderTop: "0.5px solid var(--color-separator)" }}>
                  <span className="flex items-center" style={{ gap: "var(--space-1)", fontSize: "10px", fontWeight: "var(--weight-bold)", color: "var(--color-label-secondary)" }}>
                    <Clock className="w-3.5 h-3.5" />
                    <span>{recipe.cookTime || recipe.prepTime}</span>
                  </span>
                  <span className="flex items-center" style={{ gap: "var(--space-1)", fontSize: "10px", fontWeight: "var(--weight-bold)", color: "var(--color-label-secondary)" }}>
                    <Flame className="w-3.5 h-3.5" />
                    <span>{recipe.calories} kkal</span>
                  </span>
                  <span className="ios-tag-brand" style={{ fontSize: "9px", padding: "2px 8px" }}>
                    {recipe.difficulty}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedRecipe && (
        <RecipeDetailModal recipe={selectedRecipe} onClose={() => setSelectedRecipe(null)} />
      )}
    </div>
  );
}
