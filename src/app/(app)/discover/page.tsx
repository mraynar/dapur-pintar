"use client";

import React, { useState } from "react";
import { useApp } from "@/context/AppContext";
import { RecipeDetailModal } from "@/components/RecipeDetailModal";
import { RecipeImage } from "@/components/RecipeImage";
import type { Recipe } from "@/types/recipe";
import {
  Search,
  Clock,
  Flame,
  Heart,
  Compass,
  TrendingUp,
  Sparkles
} from "lucide-react";

export default function DiscoverPage() {
  const { savedRecipes, toggleSaveRecipe } = useApp();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Semua");
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);

  const categories = ["Semua", "Nasi & Mie", "Soto & Sup", "Lauk Pauk", "Sayuran", "Minuman & Dessert"];

  const curatedRecipes = [
    {
      id: "nasi-goreng-kampung",
      title: "Nasi Goreng Kampung",
      description: "Nasi goreng tradisional khas Jawa dengan bumbu sederhana bawang merah, bawang putih, cabai rawit, terasi matang, dan kecap manis.",
      prepTime: "10 menit",
      cookTime: "15 menit",
      difficulty: "Mudah",
      calories: 380,
      nutrients: { carbs: "52g", protein: "12g", fat: "14g" },
      ingredientsNeeded: ["2 piring nasi putih dingin","3 siung bawang merah (iris)","2 siung bawang putih (cincang)","3 buah cabai rawit (potong)","1/2 sdt terasi bakar","2 sdm kecap manis","1 butir telur dada ayam (iris)","1 batang daun bawang"],
      instructions: ["Panaskan sedikit minyak, tumis bawang putih, bawang merah, cabai rawit, dan terasi hingga harum.","Masukkan nasi dingin ke dalam wajan. Aduk cepat.","Tambahkan kecap manis, garam, dan lada. Aduk hingga merata.","Sajikan hangat dengan potongan daun bawang, telur dada ayam iris, dan kerupuk."],
      isRegionalSpecialty: false,
      regionalContext: "Modifikasi lokal Jawa Tengah, menggunakan terasi bakar murni."
    },
    {
      id: "soto-ayam-lamongan",
      title: "Soto Ayam Lamongan",
      description: "Soto ayam berkuah kuning khas Lamongan dengan bubuk koya gurih kerupuk udang yang lezat tiada duanya.",
      prepTime: "20 menit",
      cookTime: "40 menit",
      difficulty: "Sedang",
      calories: 320,
      nutrients: { carbs: "28g", protein: "22g", fat: "12g" },
      ingredientsNeeded: ["500g daging ayam (potong)","3 lembar daun jeruk & 2 batang serai","2 cm lengkuas & jahe (memarkan)","1 liter air kaldu ayam","5 siung bawang merah & 4 siung bawang putih","3 butir kemiri sangrai","2 cm kunyit bakar","Bahan Koya: 5 buah kerupuk udang goreng halus dengan bawang putih goreng"],
      instructions: ["Haluskan bawang merah, bawang putih, kemiri, dan kunyit. Tumis bersama serai, daun jeruk, lengkuas, dan jahe.","Masukkan air dan daging ayam. Rebus hingga ayam matang dan empuk.","Angkat ayam, suwir-suwir dagingnya.","Sajikan kuah soto panas dengan ayam suwir, soun rebus, telur rebus, seledri, dan taburan bubuk koya kustom."],
      isRegionalSpecialty: true,
      regionalContext: "Resep otentik khas Kabupaten Lamongan, Jawa Timur. Kunci kelezatan ada pada taburan koya udang gurih."
    },
    {
      id: "rendang-sapi-padang",
      title: "Rendang Sapi Padang",
      description: "Daging sapi yang dimasak perlahan dalam santan dan rempah-rempah hingga menghitam dan bumbu meresap sempurna.",
      prepTime: "30 menit",
      cookTime: "180 menit",
      difficulty: "Sulit",
      calories: 450,
      nutrients: { carbs: "12g", protein: "35g", fat: "28g" },
      ingredientsNeeded: ["500g daging sapi paha (potong tebal)","1 liter santan kelapa kental murni","2 lembar daun kunyit & 4 lembar daun jeruk","10 siung bawang merah & 6 siung bawang putih","100g cabai merah keriting","3 cm jahe & lengkuas (haluskan)","2 batang serai memarkan","1 sdm kelapa parut gongseng haluskan"],
      instructions: ["Haluskan bawang merah, bawang putih, cabai merah, jahe, dan lengkuas.","Rebus santan kental bersama bumbu halus, serai, daun jeruk, dan daun kunyit hingga mengeluarkan minyak.","Masukkan potongan daging sapi. Masak dengan api kecil sambil terus diaduk perlahan.","Tambahkan kelapa gongseng halus. Masak berjam-jam hingga kuah menyusut, mengering, dan daging berwarna cokelat kehitaman."],
      isRegionalSpecialty: true,
      regionalContext: "Warisan kuliner Minangkabau, Sumatra Barat. Dinobatkan sebagai salah satu makanan terlezat di dunia."
    },
    {
      id: "gado-gado-betawi",
      title: "Gado-Gado Betawi",
      description: "Sayur-sayuran rebus disajikan dengan tahu, tempe, telur, dan siraman saus kacang tanah yang kental dan legit.",
      prepTime: "15 menit",
      cookTime: "15 menit",
      difficulty: "Mudah",
      calories: 290,
      nutrients: { carbs: "35g", protein: "14g", fat: "11g" },
      ingredientsNeeded: ["100g kacang panjang & kol (iris rebus)","100g tauge (siangi rebus)","1 buah kentang rebus (potong)","1 blok tahu & tempe goreng (potong)","1 butir telur rebus","Saus Kacang: 150g kacang tanah goreng haluskan dengan cabai rawit, air asam jawa, kencur, gula merah, dan garam"],
      instructions: ["Ulek bumbu saus kacang hingga halus dan campur dengan sedikit air hangat hingga kental merata.","Susun sayuran rebus, kentang, tahu, tempe, dan telur rebus di atas piring saji.","Siram saus kacang di atas susunan sayuran.","Sajikan dengan taburan bawang merah goreng and emping melinjo."],
      isRegionalSpecialty: true,
      regionalContext: "Makanan khas DKI Jakarta. Sering disebut sebagai Indonesian Salad karena kesegaran sayurnya."
    },
    {
      id: "es-cendol-bandung",
      title: "Es Cendol Bandung",
      description: "Minuman segar tradisional dari tepung beras (cendol) disajikan dengan santan gurih, sirup gula aren manis, dan es serut.",
      prepTime: "15 menit",
      cookTime: "20 menit",
      difficulty: "Sedang",
      calories: 220,
      nutrients: { carbs: "42g", protein: "2g", fat: "6g" },
      ingredientsNeeded: ["100g cendol pandan siap pakai","200ml santan kelapa rebus dengan sedikit garam","150g gula aren cair pekat","Es serut atau es batu secukupnya","1 lembar daun pandan wangi"],
      instructions: ["Rebus gula aren dengan daun pandan wangi dan air hingga mendidih dan mengental. Saring.","Siapkan gelas saji. Tuangkan sirup gula aren di dasar gelas.","Masukkan es serut/es batu, kemudian tambahkan cendol pandan di atasnya.","Siramkan rebusan santan gurih secara perlahan di lapisan teratas. Sajikan dingin."],
      isRegionalSpecialty: true,
      regionalContext: "Minuman legendaris khas Bandung, Jawa Barat. Sangat nikmat diminum di siang hari."
    }
  ];

  const filteredRecipes = curatedRecipes.filter(recipe => {
    const matchesSearch =
      recipe.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      recipe.description.toLowerCase().includes(searchQuery.toLowerCase());
    let matchesCategory = true;
    if (selectedCategory === "Nasi & Mie") matchesCategory = recipe.id.includes("nasi") || recipe.id.includes("mie");
    else if (selectedCategory === "Soto & Sup") matchesCategory = recipe.id.includes("soto") || recipe.id.includes("sup");
    else if (selectedCategory === "Lauk Pauk") matchesCategory = recipe.id.includes("rendang") || recipe.id.includes("sate");
    else if (selectedCategory === "Sayuran") matchesCategory = recipe.id.includes("gado");
    else if (selectedCategory === "Minuman & Dessert") matchesCategory = recipe.id.includes("es") || recipe.id.includes("cendol");
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="flex flex-col" style={{ gap: "var(--space-8)" }}>

      {/* Header */}
      <div>
        <h1
          className="flex items-center gap-2"
          style={{ fontSize: "var(--text-title-1)", fontWeight: "var(--weight-bold)", color: "var(--color-label-primary)", letterSpacing: "var(--tracking-snug)" }}
        >
          <Compass className="w-6 h-6" style={{ color: "var(--color-brand)" }} />
          <span>Jelajah Resep Nusantara</span>
        </h1>
        <p style={{ fontSize: "var(--text-subhead)", color: "var(--color-label-secondary)", marginTop: "var(--space-1)" }}>
          Cari inspirasi masakan Indonesia terpopuler dan pelajari teknik khas daerah.
        </p>
      </div>

      {/* Search & Category Filters */}
      <div className="flex flex-col" style={{ gap: "var(--space-4)" }}>
        <div className="relative w-full max-w-xl">
          <Search className="w-4 h-4 absolute" style={{ color: "var(--color-label-tertiary)", left: "var(--space-4)", top: "14px" }} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari resep seperti Soto, Rendang..."
            className="ios-input"
            style={{ paddingLeft: "var(--space-10)" }}
          />
        </div>

        {/* Category Chips */}
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {categories.map((cat) => {
            const isActive = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                style={{
                  height: "36px",
                  padding: "0 16px",
                  borderRadius: "var(--radius-full)",
                  fontSize: "var(--text-footnote)",
                  fontWeight: "var(--weight-semibold)",
                  backgroundColor: isActive ? "var(--color-brand)" : "var(--color-bg-secondary)",
                  color: isActive ? "var(--color-label-inverted)" : "var(--color-label-secondary)",
                  boxShadow: isActive ? "var(--shadow-sm)" : "var(--shadow-xs)",
                  border: "none",
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                  transition: "all var(--duration-fast) var(--ease-ios)",
                  fontFamily: "var(--font-sans)"
                }}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Trending Banner */}
      {searchQuery === "" && selectedCategory === "Semua" && (
        <div className="ios-card-standard flex flex-col md:flex-row items-center justify-between"
          style={{ gap: "var(--space-6)", background: "linear-gradient(to right, rgba(46,125,82,0.05), rgba(212,129,58,0.05))" }}>
          <div className="flex flex-col text-left" style={{ gap: "var(--space-3)", flex: 1 }}>
            <div className="self-start ios-tag-brand" style={{ padding: "4px 10px" }}>
              <TrendingUp className="w-3.5 h-3.5" style={{ color: "var(--color-brand)", marginRight: "var(--space-1)" }} />
              <span>Trending Minggu Ini</span>
            </div>
            <h2 style={{ fontSize: "var(--text-title-2)", fontWeight: "var(--weight-bold)", color: "var(--color-label-primary)" }}>Rendang Daging Sapi Padang</h2>
            <p style={{ fontSize: "var(--text-footnote)", color: "var(--color-label-secondary)", lineHeight: "var(--leading-normal)" }}>
              Kelezatan kuliner terpopuler Indonesia dimasak lambat dengan bumbu rempah melimpah. Pelajari cara membuatnya di sini!
            </p>
            <button
              onClick={() => setSelectedRecipe(curatedRecipes.find(r => r.id === "rendang-sapi-padang") ?? null)}
              className="ios-btn-primary ios-btn-small self-start flex items-center"
              style={{ gap: "6px" }}
            >
              <span>Pelajari Sekarang</span>
              <Sparkles className="w-3.5 h-3.5" />
            </button>
          </div>
          <div
            className="w-full h-32 md:w-56 md:h-36 shrink-0 overflow-hidden"
            style={{ borderRadius: "var(--radius-lg)", boxShadow: "var(--shadow-sm)" }}
          >
            <img
              src="https://images.unsplash.com/photo-1547592180-85f173990554?w=400&auto=format&fit=crop&q=60"
              alt="Rendang"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      )}

      {/* Recipes Grid */}
      <div className="flex flex-col" style={{ gap: "var(--space-4)" }}>
        <h3 style={{ fontSize: "var(--text-headline)", fontWeight: "var(--weight-bold)", color: "var(--color-label-primary)" }}>Semua Menu Resep</h3>

        {filteredRecipes.length === 0 ? (
          <div className="ios-card-standard ios-empty-state" style={{ gap: "var(--space-4)" }}>
            <Compass className="w-12 h-12" style={{ color: "var(--color-label-tertiary)" }} />
            <h3 className="ios-empty-title">Resep Tidak Ditemukan</h3>
            <p className="ios-empty-body">Silakan ubah kueri pencarian atau pilih kategori masakan lain.</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3" style={{ gap: "var(--space-6)" }}>
            {filteredRecipes.map((recipe) => {
              const isSaved = savedRecipes.some(r => r.id === recipe.id);
              return (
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
                    >
                      <Heart className="w-4 h-4" style={{ color: isSaved ? "var(--color-error)" : "var(--color-label-tertiary)", fill: isSaved ? "var(--color-error)" : "transparent" }} />
                    </button>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between" style={{ gap: "var(--space-3)" }}>
                    <div className="flex flex-col" style={{ gap: "6px" }}>
                      <h4
                        className="group-hover:text-[var(--color-brand)] transition-colors line-clamp-1"
                        style={{ fontSize: "var(--text-subhead)", fontWeight: "var(--weight-bold)", color: "var(--color-label-primary)" }}
                      >
                        {recipe.title}
                      </h4>
                      <p className="line-clamp-2 min-h-[38px]" style={{ fontSize: "var(--text-footnote)", color: "var(--color-label-secondary)", lineHeight: "var(--leading-normal)" }}>
                        {recipe.description}
                      </p>
                    </div>

                    {/* Footer row — separator line only, not border-t class */}
                    <div
                      className="flex justify-between items-center"
                      style={{ paddingTop: "var(--space-3)", borderTop: "0.5px solid var(--color-separator)" }}
                    >
                      <span className="flex items-center" style={{ gap: "var(--space-1)", fontSize: "10px", fontWeight: "var(--weight-bold)", color: "var(--color-label-secondary)" }}>
                        <Clock className="w-3 h-3" />
                        <span>{recipe.cookTime || recipe.prepTime}</span>
                      </span>
                      <span className="flex items-center" style={{ gap: "var(--space-1)", fontSize: "10px", fontWeight: "var(--weight-bold)", color: "var(--color-label-secondary)" }}>
                        <Flame className="w-3 h-3" />
                        <span>{recipe.calories} kkal</span>
                      </span>
                      {recipe.isRegionalSpecialty ? (
                        <span className="ios-tag-brand" style={{ fontSize: "9px", padding: "2px 8px" }}>Khas Daerah</span>
                      ) : (
                        <span className="ios-tag-default" style={{ fontSize: "9px", padding: "2px 8px" }}>{recipe.difficulty}</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {selectedRecipe && (
        <RecipeDetailModal recipe={selectedRecipe} onClose={() => setSelectedRecipe(null)} />
      )}
    </div>
  );
}
