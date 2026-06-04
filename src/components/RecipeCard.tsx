import React from "react";
import { Clock, Flame, CheckCircle, ChevronRight, ChefHat, UtensilsCrossed, Utensils, Heart } from "lucide-react";
import { Recipe } from "../types";
import { motion } from "motion/react";

interface RecipeCardProps {
  recipe: Recipe;
  onSelect: (recipe: Recipe) => void;
  isFavoritePage?: boolean;
  onUnfavorite?: () => void;
}

const RecipeCard: React.FC<RecipeCardProps> = ({ recipe, onSelect, isFavoritePage = false, onUnfavorite }) => {
  // Defensive falling-back on recipe properties
  const safeRecipe = {
    ...recipe,
    id: recipe.id,
    nama: recipe.nama || "Resep Tanpa Nama",
    deskripsi: recipe.deskripsi || "Resep khas nusantara.",
    kesulitan: recipe.kesulitan || "Mudah",
    waktuMasak: recipe.waktuMasak || "20 menit",
    kalori: recipe.kalori || 250,
    bahan: recipe.bahan || [],
    langkah: recipe.langkah || []
  };

  // Determine materials owned vs total
  const ownedIngredients = safeRecipe.bahan.filter((item) => item.dimiliki).length;
  const totalIngredients = safeRecipe.bahan.length;
  const allOwned = totalIngredients > 0 ? ownedIngredients === totalIngredients : false;

  // Reading the current active diet / bulking mode to dynamically show recipe context badges
  const currentMode = localStorage.getItem("dapurpintar_mode") || "maintain";

  // Difficulty style configuration maps
  const difficultyConfigs = {
    Mudah: {
      gradient: "from-[#E8F8ED] to-[#D1F2DC]",
      iconColor: "#1E7A34",
      badgeStyle: "bg-green-100 text-green-750 font-semibold"
    },
    Menengah: {
      gradient: "from-[#FFF3E0] to-[#FFE0B2]",
      iconColor: "#FF9F0A",
      badgeStyle: "bg-orange-150 text-orange-850 font-semibold"
    },
    Sulit: {
      gradient: "from-[#FCE4EC] to-[#F8BBD9]",
      iconColor: "#FF6B6B",
      badgeStyle: "bg-rose-150 text-rose-800 font-semibold"
    }
  };

  const currentConfig = difficultyConfigs[safeRecipe.kesulitan as keyof typeof difficultyConfigs] || difficultyConfigs.Mudah;

  const [imageUrl, setImageUrl] = React.useState<string | null>(null);
  const [imageLoading, setImageLoading] = React.useState(true);
  const [imageLoaded, setImageLoaded] = React.useState(false);

  React.useEffect(() => {
    let isActive = true;
    setImageLoading(true);
    setImageLoaded(false);
    fetch(`/api/recipe-image?query=${encodeURIComponent(safeRecipe.nama)}`)
      .then((res) => res.json())
      .then((data) => {
        if (isActive && data.url) {
          if (data.url === "gradient" || data.isGradient) {
            setImageUrl(null);
          } else {
            setImageUrl(data.url);
          }
        }
      })
      .catch((err) => {
        console.error("Failed to load recipe image:", err);
      })
      .finally(() => {
        if (isActive) {
          setImageLoading(false);
        }
      });
    return () => {
      isActive = false;
    };
  }, [safeRecipe.nama]);

  // Calorie range based gradients (Tier 3 fallback)
  const getCalorieGradient = (cal: number) => {
    if (cal < 350) return "from-[#34C759] to-[#1E7A34]";
    if (cal <= 650) return "from-[#FF9F0A] to-[#A65D00]";
    return "from-[#FF3B30] to-[#821016]";
  };

  const initials = safeRecipe.nama
    ? safeRecipe.nama.split(" ").slice(0, 2).map((w: string) => w[0]).join("").toUpperCase()
    : "DP";

  return (
    <motion.div
      id={`recipe-card-${safeRecipe.id}`}
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.97 }}
      onClick={() => onSelect(safeRecipe)}
      className="bg-white rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition-shadow cursor-pointer border border-[#E5E5EA] flex flex-col active:brightness-95 select-none relative"
    >
      {/* Absolute positioned Unfavorite heart button */}
      {onUnfavorite && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onUnfavorite();
          }}
          className="absolute top-3 right-3 z-30 w-8 h-8 rounded-full bg-white/95 backdrop-blur-md flex items-center justify-center text-rose-500 shadow-sm border border-gray-100 hover:scale-105 active:scale-95 transition-all outline-none"
          title="Hapus dari Koleksi"
        >
          <Heart size={16} fill="currentColor" className="stroke-[2.5]" />
        </button>
      )}

      {/* 1. Hero Recipe Image or fallback colored gradient band */}
      <div className="h-[140px] w-full bg-gray-100 flex items-center justify-center relative overflow-hidden shrink-0 border-b border-[#F2F2F7]">
        {imageLoading && (
          <div className="absolute inset-0 bg-gradient-to-r from-gray-100 via-gray-250 to-gray-100 animate-pulse flex items-center justify-center z-10">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
              Lensa AI...
            </span>
          </div>
        )}
        
        {imageUrl ? (
          <>
            <img 
              src={imageUrl} 
              alt={safeRecipe.nama} 
              referrerPolicy="no-referrer"
              loading="lazy"
              onLoad={() => setImageLoaded(true)}
              className={`w-full h-full object-cover select-none pointer-events-none transition-opacity duration-350 ease-out ${imageLoaded ? 'opacity-100' : 'opacity-0'}`}
              onError={() => setImageUrl(null)}
            />
            {/* Subtle gradient overlay */}
            <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/45 to-transparent pointer-events-none z-0" />
          </>
        ) : (
          !imageLoading && (
            <div className={`absolute inset-0 bg-gradient-to-br ${getCalorieGradient(safeRecipe.kalori)} flex flex-col items-center justify-center text-white p-3 gap-1`}>
              <span className="text-3xl font-sans font-black tracking-widest text-white/90 drop-shadow-md">{initials}</span>
              <span className="text-[9px] uppercase font-black tracking-wider text-white/70">DapurPintar</span>
            </div>
          )
        )}
      </div>

      {/* 2. Structured Card Content area */}
      <div className="p-4 flex flex-col justify-between flex-1">
        <div>
          {/* Recipe Name */}
          <h3 className="text-[17px] font-extrabold text-[#1C1C1E] leading-tight font-sans tracking-tight">
            {safeRecipe.nama}
          </h3>

          {/* Recipe Short Description */}
          <p className="text-[13px] text-[#6D6D72] leading-normal line-clamp-2 mt-1">
            {safeRecipe.deskripsi}
          </p>

          {/* Technical Metadata status row */}
          <div className="mt-3.5 flex flex-wrap gap-x-4 gap-y-1.5">
            <div className="flex items-center gap-1">
              <Clock size={14} className="text-[#AEAEB2]" />
              <span className="text-[12px] text-[#6D6D72] font-semibold">{safeRecipe.waktuMasak}</span>
            </div>

            <div className="flex items-center gap-1">
              <Flame size={14} className="text-[#FF9F0A]" />
              <span className="text-[12px] text-[#FF9F0A] font-extrabold">
                {safeRecipe.kalori} kkal
              </span>
            </div>

            <div className="flex items-center gap-1">
              <CheckCircle size={14} className={allOwned ? "text-[#34C759]" : "text-[#FF9F0A]"} />
              <span className={`text-[12px] font-extrabold ${allOwned ? "text-[#34C759]" : "text-[#FF9F0A]"}`}>
                {ownedIngredients}/{totalIngredients} bahan
              </span>
            </div>
          </div>
        </div>

        {/* Separator */}
        <div className="h-[0.5px] bg-[#E5E5EA] my-3.5" />

        {/* 3. Bottom Row with Difficulty badges and click Indicator */}
        <div className="flex items-center justify-between">
          <div className="flex flex-wrap gap-1.5 items-center">
            <span className={`text-[11px] px-3 py-1 rounded-full font-bold uppercase tracking-wider ${currentConfig.badgeStyle}`}>
              {safeRecipe.kesulitan}
            </span>
            {currentMode === "diet" && (
              <span className="text-[11px] px-2.5 py-1 rounded-full bg-orange-100 border border-orange-150 text-orange-900 font-bold uppercase tracking-wider">
                Rendah Kalori
              </span>
            )}
            {currentMode === "bulking" && (
              <span className="text-[11px] px-2.5 py-1 rounded-full bg-blue-100 border border-blue-150 text-blue-900 font-bold uppercase tracking-wider">
                Tinggi Protein
              </span>
            )}
          </div>
          <ChevronRight size={18} className="text-[#AEAEB2]" />
        </div>
      </div>
    </motion.div>
  );
};

export default RecipeCard;
