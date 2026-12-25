"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/context/AppContext";
import type { Recipe } from "@/types/recipe";
import {
  Calendar,
  ShoppingBag,
  Plus,
  Trash2,
  Check,
  ChevronRight,
  Clock,
  Heart,
  Flame,
  X
} from "lucide-react";

export default function MealPlannerPage() {
  const router = useRouter();
  const { savedRecipes, mealPlans, updateMealPlan } = useApp();
  const [selectedDay, setSelectedDay] = useState("Senin");
  const [selectedMealType, setSelectedMealType] = useState("breakfast");
  const [showAddModal, setShowAddModal] = useState(false);

  const days = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
  const mealTypes = [
    { id: "breakfast", name: "Sarapan" },
    { id: "lunch",     name: "Makan Siang" },
    { id: "dinner",    name: "Makan Malam" }
  ];

  const openSelectModal = (day: string, type: string) => {
    setSelectedDay(day); setSelectedMealType(type); setShowAddModal(true);
  };

  const handleSelectRecipe = (recipe: Recipe) => {
    updateMealPlan(selectedDay, selectedMealType, recipe); setShowAddModal(false);
  };

  const handleRemoveRecipe = (day: string, type: string) => {
    updateMealPlan(day, type, null);
  };

  const generateShoppingList = () => {
    const list: string[] = [];
    days.forEach(day => {
      if (mealPlans[day]) {
        mealTypes.forEach(type => {
          const recipe = mealPlans[day][type.id];
          if (recipe && recipe.ingredientsNeeded) {
            recipe.ingredientsNeeded.forEach((ing: string) => {
              const cleanIng = ing.trim();
              if (cleanIng && !list.includes(cleanIng)) list.push(cleanIng);
            });
          }
        });
      }
    });
    return list;
  };

  const shoppingList = generateShoppingList();
  const [checkedItems, setCheckedItems] = useState<string[]>([]);

  const toggleCheckedItem = (item: string) => {
    setCheckedItems(checkedItems.includes(item) ? checkedItems.filter(i => i !== item) : [...checkedItems, item]);
  };

  return (
    <div className="flex flex-col" style={{ gap: "var(--space-8)" }}>

      {/* Header */}
      <div>
        <h1 style={{ fontSize: "var(--text-title-1)", fontWeight: "var(--weight-bold)", color: "var(--color-label-primary)", letterSpacing: "var(--tracking-snug)" }}>
          Rencana Makan Mingguan
        </h1>
        <p style={{ fontSize: "var(--text-subhead)", color: "var(--color-label-secondary)", marginTop: "var(--space-1)" }}>
          Rancang makanan sehat dan kelola bahan masakan lebih efisien.
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 360px", gap: "24px", alignItems: "start" }}>

        {/* LEFT: Weekly Calendar */}
        <div className="flex flex-col" style={{ gap: "24px" }}>
          <div className="ios-card-standard flex flex-col" style={{ gap: "var(--space-5)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "24px" }}>
              <Calendar style={{ width: "18px", height: "18px", color: "var(--color-brand)", flexShrink: 0 }} />
              <h2 style={{ fontSize: "17px", fontWeight: "600", color: "var(--color-label-primary)" }}>Jadwal Masak</h2>
            </div>

            <div className="flex flex-col" style={{ gap: "var(--space-5)" }}>
              {days.map((day, dayIdx) => (
                <div
                  key={day}
                  style={{
                    marginBottom: dayIdx < days.length - 1 ? "20px" : "0",
                    paddingBottom: dayIdx < days.length - 1 ? "20px" : "0",
                    borderBottom: dayIdx < days.length - 1 ? "0.5px solid var(--color-separator)" : "none"
                  }}
                >
                  <h3 style={{ fontSize: "15px", fontWeight: "600", color: "var(--color-label-primary)", marginBottom: "10px", display: "flex", alignItems: "center", gap: "8px" }}>
                    <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "var(--color-brand)", flexShrink: 0, display: "inline-block" }} />
                    <span>{day}</span>
                  </h3>

                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "10px" }}>
                    {mealTypes.map((type) => {
                      const recipe = mealPlans[day]?.[type.id];
                      return (
                        <div
                          key={type.id}
                          style={{
                            padding: "14px",
                            borderRadius: "var(--radius-lg)",
                            minHeight: "80px",
                            display: "flex",
                            flexDirection: "column",
                            justifyContent: "space-between",
                            border: "none",
                            cursor: "pointer",
                            backgroundColor: recipe ? "var(--color-brand-tint)" : "var(--color-bg-tertiary)",
                            boxShadow: recipe ? "var(--shadow-xs)" : "none",
                            transition: "all 150ms var(--ease-ios)"
                          }}
                          onMouseEnter={e => {
                            if (!recipe) {
                              e.currentTarget.style.backgroundColor = "var(--color-brand-tint)";
                              e.currentTarget.style.boxShadow = "var(--shadow-xs)";
                            }
                          }}
                          onMouseLeave={e => {
                            if (!recipe) {
                              e.currentTarget.style.backgroundColor = "var(--color-bg-tertiary)";
                              e.currentTarget.style.boxShadow = "none";
                            }
                          }}
                        >
                          <div className="flex justify-between items-center" style={{ marginBottom: "var(--space-2)" }}>
                            <span style={{ fontSize: "10px", fontWeight: "600", textTransform: "uppercase", letterSpacing: "1px", color: "var(--color-label-tertiary)", marginBottom: "8px", display: "block" }}>
                              {type.name}
                            </span>
                            {recipe && (
                              <button
                                onClick={() => handleRemoveRecipe(day, type.id)}
                                style={{
                                  color: "var(--color-error)",
                                  border: "none",
                                  background: "transparent",
                                  borderRadius: "var(--radius-sm)",
                                  cursor: "pointer",
                                  padding: "4px"
                                }}
                                title="Hapus menu"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>

                          {recipe ? (
                            <div className="flex flex-col" style={{ gap: "6px" }}>
                              <h4 className="line-clamp-1" style={{ fontSize: "var(--text-footnote)", fontWeight: "var(--weight-bold)", color: "var(--color-label-primary)" }}>{recipe.title}</h4>
                              <div className="flex items-center" style={{ gap: "var(--space-3)", fontSize: "10px", color: "var(--color-label-secondary)" }}>
                                <span className="flex items-center" style={{ gap: "2px" }}>
                                  <Clock className="w-3 h-3" />
                                  <span>{recipe.cookTime || "20m"}</span>
                                </span>
                                <span className="flex items-center" style={{ gap: "2px" }}>
                                  <Flame className="w-3 h-3" />
                                  <span>{recipe.calories} kkal</span>
                                </span>
                              </div>
                            </div>
                          ) : (
                            <button
                              onClick={(e) => { e.stopPropagation(); openSelectModal(day, type.id); }}
                              style={{ background: "none", border: "none", color: "var(--color-brand)", fontSize: "13px", fontWeight: "500", cursor: "pointer", display: "flex", alignItems: "center", gap: "4px", padding: "0", fontFamily: "var(--font-sans)" }}
                            >
                              <Plus className="w-3.5 h-3.5" style={{ marginRight: "2px" }} />
                              <span>Tambah Menu</span>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT: Shopping List */}
        <div style={{ position: "sticky", top: "24px" }}>
          <div className="ios-card-standard flex flex-col" style={{ gap: "var(--space-5)" }}>
            <div className="flex items-center" style={{ gap: "var(--space-2)" }}>
              <ShoppingBag className="w-4 h-4" style={{ color: "var(--color-brand)" }} />
              <h2 style={{ fontSize: "var(--text-headline)", fontWeight: "var(--weight-semibold)", color: "var(--color-label-primary)" }}>Belanjaan Otomatis</h2>
            </div>

            <p style={{ fontSize: "var(--text-footnote)", color: "var(--color-label-secondary)", lineHeight: "var(--leading-normal)" }}>
              Daftar bahan belanjaan disusun otomatis berdasarkan menu resep yang telah Anda jadwalkan.
            </p>

            {shoppingList.length === 0 ? (
              <div className="ios-card-inset ios-empty-state" style={{ padding: "var(--space-6) var(--space-4)", gap: "var(--space-2)" }}>
                <ShoppingBag className="w-8 h-8" style={{ color: "var(--color-label-tertiary)" }} />
                <h3 style={{ fontSize: "var(--text-footnote)", fontWeight: "var(--weight-bold)", color: "var(--color-label-primary)" }}>Keranjang Kosong</h3>
                <p style={{ fontSize: "10px", color: "var(--color-label-secondary)", textAlign: "center" }}>Jadwalkan menu di jadwal masak untuk menyusun daftar belanjaan otomatis.</p>
              </div>
            ) : (
              <div className="flex flex-col" style={{ gap: "var(--space-2)", maxHeight: "350px", overflowY: "auto", paddingRight: "4px" }}>
                {shoppingList.map((item, index) => {
                  const isChecked = checkedItems.includes(item);
                  return (
                    <div
                      key={index}
                      onClick={() => toggleCheckedItem(item)}
                      className="flex items-center justify-between transition-colors cursor-pointer"
                      style={{
                        padding: "var(--space-3)",
                        borderRadius: "var(--radius-md)",
                        /* Shadow only — no CSS border property on list items */
                        backgroundColor: isChecked ? "var(--color-bg-primary)" : "var(--color-bg-tertiary)",
                        boxShadow: isChecked ? "none" : "var(--shadow-xs)",
                        opacity: isChecked ? 0.55 : 1,
                        gap: "var(--space-3)"
                      }}
                    >
                      <span
                        className="flex-1"
                        style={{ fontSize: "var(--text-footnote)", fontWeight: "var(--weight-medium)", color: "var(--color-label-primary)", textDecoration: isChecked ? "line-through" : "none" }}
                      >
                        {item}
                      </span>
                      <div
                        className="w-5 h-5 rounded-full flex items-center justify-center transition-all duration-200"
                        style={{
                          boxShadow: isChecked ? "none" : "inset 0 0 0 1px var(--color-label-quaternary)",
                          backgroundColor: isChecked ? "var(--color-brand)" : "transparent",
                          color: "white"
                        }}
                      >
                        {isChecked && <Check className="w-3.5 h-3.5" />}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

      </div>

      {/* SELECT RECIPE MODAL */}
      {showAddModal && (
        <div className="ios-modal-backdrop" onClick={() => setShowAddModal(false)}>
          <div
            className="ios-modal-container flex flex-col"
            style={{ maxHeight: "80vh", gap: "var(--space-4)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowAddModal(false)}
              className="absolute"
              style={{ top: "16px", right: "16px", background: "transparent", border: "none", borderRadius: "var(--radius-sm)", cursor: "pointer", padding: "4px" }}
            >
              <X className="w-4 h-4" style={{ color: "var(--color-label-tertiary)" }} />
            </button>

            <div className="flex flex-col" style={{ gap: "var(--space-1)" }}>
              <h3 style={{ fontSize: "var(--text-headline)", fontWeight: "var(--weight-bold)", color: "var(--color-label-primary)" }}>Pilih Menu Masakan</h3>
              <p style={{ fontSize: "10px", fontWeight: "var(--weight-bold)", color: "var(--color-brand)", textTransform: "uppercase", letterSpacing: "var(--tracking-wide)" }}>
                {selectedDay} &bull; {selectedMealType === "breakfast" ? "Sarapan" : selectedMealType === "lunch" ? "Makan Siang" : "Makan Malam"}
              </p>
            </div>

            <div className="overflow-y-auto flex flex-col" style={{ gap: "var(--space-2)", flex: 1, minHeight: "180px", paddingRight: "4px" }}>
              {savedRecipes.length === 0 ? (
                <div className="ios-card-inset ios-empty-state" style={{ gap: "var(--space-2)" }}>
                  <Heart className="w-8 h-8" style={{ color: "var(--color-label-tertiary)" }} />
                  <h3 style={{ fontSize: "var(--text-footnote)", fontWeight: "var(--weight-bold)", color: "var(--color-label-primary)" }}>Belum Ada Resep Favorit</h3>
                  <p style={{ fontSize: "10px", color: "var(--color-label-secondary)", maxWidth: "240px", textAlign: "center" }}>
                    Simpan beberapa resep dari halaman Dapur terlebih dahulu.
                  </p>
                </div>
              ) : (
                savedRecipes.map((recipe) => (
                  <div
                    key={recipe.id}
                    onClick={() => handleSelectRecipe(recipe)}
                    className="ios-card-inset flex items-center justify-between cursor-pointer"
                    style={{ padding: "var(--space-3)", transition: "background var(--duration-fast) var(--ease-ios)" }}
                    onMouseEnter={e => (e.currentTarget.style.backgroundColor = "var(--color-separator-opaque)")}
                    onMouseLeave={e => (e.currentTarget.style.backgroundColor = "var(--color-bg-tertiary)")}
                  >
                    <div className="text-left">
                      <h4 style={{ fontSize: "var(--text-footnote)", fontWeight: "var(--weight-bold)", color: "var(--color-label-primary)" }}>{recipe.title}</h4>
                      <p style={{ fontSize: "10px", color: "var(--color-label-secondary)", marginTop: "2px" }}>{recipe.calories} kkal &bull; {recipe.difficulty}</p>
                    </div>
                    <ChevronRight className="w-4 h-4" style={{ color: "var(--color-label-tertiary)" }} />
                  </div>
                ))
              )}
            </div>

            <div style={{ paddingTop: "var(--space-4)", borderTop: "0.5px solid var(--color-separator)", textAlign: "center" }}>
              <button
                onClick={() => { setShowAddModal(false); router.push("/home"); }}
                className="ios-btn-ghost"
                style={{ color: "var(--color-brand)", fontSize: "var(--text-caption)", fontWeight: "var(--weight-bold)", height: "32px", padding: "0" }}
              >
                Cari Resep Baru di Dapur &rarr;
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
