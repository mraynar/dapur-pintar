import { useState, useEffect, useRef } from "react";
import { 
  ChevronLeft,
  Clock, 
  Flame, 
  CheckCircle, 
  AlertCircle, 
  ShoppingBasket, 
  ListOrdered, 
  Activity, 
  MessageSquare, 
  Mic, 
  Loader2, 
  Send, 
  Volume2, 
  VolumeX,
  Bookmark,
  Sparkles,
  Circle,
  PlayCircle,
  Share2,
  Utensils,
  UtensilsCrossed,
  ChefHat,
  Users
} from "lucide-react";
import { Recipe, ChatMessage } from "../types";
import { motion, AnimatePresence } from "motion/react";
import { 
  auth, 
  db, 
  getLocalSavedRecipes, 
  saveLocalRecipe, 
  deleteLocalRecipe,
  handleFirestoreError,
  OperationType
} from "../lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc, setDoc, deleteDoc } from "firebase/firestore";
import FloatingAssistant from "./FloatingAssistant";

interface RecipeDetailProps {
  recipe: Recipe;
  onBack: () => void;
}

export default function RecipeDetail({ recipe, onBack }: RecipeDetailProps) {
  const [ingredients, setIngredients] = useState(recipe.bahan || []);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  
  // YouTube videos integration
  const [videos, setVideos] = useState<any[]>([]);
  const [videosLoading, setVideosLoading] = useState(false);

  // Auth and Bookmarking
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isBookmarked, setIsBookmarked] = useState(false);

  // Substitution state
  const [showSubstitutions, setShowSubstitutions] = useState(false);

  useEffect(() => {
    setIngredients(recipe.bahan || []);
  }, [recipe]);

  const toggleIngredientOwned = (idx: number) => {
    const updated = ingredients.map((item, i) => {
      if (i === idx) {
        return { ...item, dimiliki: !item.dimiliki };
      }
      return item;
    });
    setIngredients(updated);
  };

  const parseIngredientParts = (name: string, quantity: string) => {
    const safeName = name || "";
    const safeQuantity = quantity || "";
    let displayName = safeName;
    let displayQuantity = safeQuantity;
    let note = "";

    // 1. Check for parentheses in quantity
    const quantMatch = safeQuantity ? safeQuantity.match(/\(([^)]+)\)/) : null;
    if (quantMatch) {
      note = quantMatch[1];
      displayQuantity = safeQuantity.replace(/\s*\([^)]+\)/g, "").trim();
    }

    // 2. Check for parentheses in name
    const nameMatch = safeName ? safeName.match(/\(([^)]+)\)/) : null;
    if (nameMatch) {
      if (note) {
        note = nameMatch[1] + ", " + note;
      } else {
        note = nameMatch[1];
      }
      displayName = safeName.replace(/\s*\([^)]+\)/g, "").trim();
    }

    return { displayName, displayQuantity, note };
  };

  // Pre-load voices for TTS stability
  useEffect(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
    }
  }, []);

  // Fetch YouTube videos
  useEffect(() => {
    const fetchVideos = async () => {
      setVideosLoading(true);
      try {
        const res = await fetch(`/api/youtube?q=${encodeURIComponent(recipe.nama)}`);
        if (res.ok) {
          const data = await res.json();
          setVideos(data.videos || []);
        }
      } catch (err) {
        console.error("YouTube fetch error:", err);
      } finally {
        setVideosLoading(false);
      }
    };
    fetchVideos();
  }, [recipe]);

  // Auth synchronization & Bookmark local checks
  useEffect(() => {
    let unsubscribe = () => {};
    if (auth) {
      unsubscribe = onAuthStateChanged(auth, async (user) => {
        setCurrentUser(user);
        if (user) {
          const path = `users/${user.uid}/savedRecipes/${recipe.id}`;
          try {
            const docRef = doc(db, "users", user.uid, "savedRecipes", recipe.id);
            const docSnap = await getDoc(docRef);
            setIsBookmarked(docSnap.exists());
          } catch (e) {
            console.error("Error reading Firestore bookmark:", e);
            handleFirestoreError(e, OperationType.GET, path);
          }
        } else {
          const localList = getLocalSavedRecipes();
          setIsBookmarked(localList.some(r => r.id === recipe.id));
        }
      });
    } else {
      const localList = getLocalSavedRecipes();
      setIsBookmarked(localList.some(r => r.id === recipe.id));
    }

    return () => {
      unsubscribe();
    };
  }, [recipe]);

  // Handle Saved/Bookmark action
  const handleBookmarkToggle = async () => {
    const nextState = !isBookmarked;
    setIsBookmarked(nextState);

    if (currentUser && db) {
      const path = `users/${currentUser.uid}/savedRecipes/${recipe.id}`;
      try {
        const docRef = doc(db, "users", currentUser.uid, "savedRecipes", recipe.id);
        if (nextState) {
          await setDoc(docRef, {
            ...recipe,
            savedAt: new Date().toISOString()
          });
        } else {
          await deleteDoc(docRef);
        }
      } catch (err) {
        console.error("Firestore save error:", err);
        handleFirestoreError(err, nextState ? OperationType.CREATE : OperationType.DELETE, path);
      }
    } else {
      if (nextState) {
        saveLocalRecipe(recipe);
      } else {
        deleteLocalRecipe(recipe.id);
      }
    }
  };

  const toggleStep = (idx: number) => {
    if (completedSteps.includes(idx)) {
      setCompletedSteps(completedSteps.filter((stepIdx) => stepIdx !== idx));
    } else {
      setCompletedSteps([...completedSteps, idx]);
    }
  };

  // Pre-configured common Indonesian substitute dictionary
  const getSubstitutes = (itemName: string) => {
    if (!itemName) return "Tanyakan asisten DapurPintar melalui tombol asisten melayang Sparkles dikanan bawah untuk alternatif kustom!";
    const word = itemName.toLowerCase();
    if (word.includes("ayam")) return "Jamur tiram kering, tahu sutra padat, babi gila vegan, atau tempe.";
    if (word.includes("santan")) return "Krimer nabati bubuk dilarutkan, susu evaporasi cair, atau susu almond.";
    if (word.includes("kemiri")) return "Kacang almond sangrai atau kacang mete.";
    if (word.includes("kecap manis")) return "Gula aren cair dicampur sedikit kecap asin.";
    if (word.includes("cabai") || word.includes("cabe")) return "Bubuk lada putih, saus tiram pedas, atau bubuk paprika.";
    if (word.includes("telur")) return "Tofu sutra diremas kasar, atau sediaan air biji selasih mengental.";
    if (word.includes("bawang merah")) return "Bagian putih bawang bombay cincang halus.";
    return "Tanyakan asisten DapurPintar melalui tombol asisten melayang Sparkles dikanan bawah untuk alternatif kustom!";
  };

  const totalSteps = (recipe.langkah || []).length;
  const progressPercent = totalSteps > 0 ? Math.round((completedSteps.length / totalSteps) * 100) : 0;

  // Render hero visual icon based on difficulty
  const renderingBrandHeader = () => {
    const configs = {
      Mudah: { gradient: "from-[#E8F8ED] to-[#D1F2DC]", color: "#1E7A34", icon: <Utensils size={64} className="text-[#1E7A34]" /> },
      Menengah: { gradient: "from-[#FFF3E0] to-[#FFE0B2]", color: "#FF9F0A", icon: <UtensilsCrossed size={64} className="text-[#FF9F0A]" /> },
      Sulit: { gradient: "from-[#FCE4EC] to-[#F8BBD9]", color: "#FF6B6B", icon: <ChefHat size={64} className="text-[#FF6B6B]" /> },
    };
    const key = (recipe.kesulitan as any) || "Mudah";
    return configs[key as keyof typeof configs] || configs.Mudah;
  };

  const activeHeader = renderingBrandHeader();
  const missingIngredients = ingredients.filter(item => !item.dimiliki);
  const ownedCount = ingredients.filter(item => item.dimiliki).length;
  const totalCount = ingredients.length;

  return (
    <div id="recipe-detail-root-container" className="w-full flex flex-col gap-6 selection:bg-[#34C759]/10 select-none">
      
      {/* Dynamic Sub Header Controls */}
      <div className="flex items-center justify-between pb-1 select-none">
        <motion.button
          id="btn-back-home"
          type="button"
          onClick={onBack}
          whileTap={{ scale: 0.95 }}
          className="flex items-center gap-1 text-[#34C759] font-bold active:opacity-60 transition-colors focus:outline-none"
        >
          <ChevronLeft size={22} className="stroke-[2.5]" />
          <span>Kembali</span>
        </motion.button>

        <div className="flex items-center gap-3">
          <motion.button
            id="btn-bookmark-recipe-detail"
            type="button"
            onClick={handleBookmarkToggle}
            whileTap={{ scale: 0.92 }}
            className={`w-9 h-9 rounded-full flex items-center justify-center border transition-all focus:outline-none ${
              isBookmarked 
                ? "bg-[#34C759] border-transparent text-white shadow-sm"
                : "bg-white border-gray-200 text-[#6D6D72] hover:bg-gray-50"
            }`}
          >
            <Bookmark size={18} className={isBookmarked ? "fill-white" : ""} />
          </motion.button>
        </div>
      </div>

      {/* Hero Visual Section Card */}
      <div className="bg-white rounded-3xl overflow-hidden border border-[#E5E5EA] shadow-sm flex flex-col">
        {/* Difficult Gradient Visual Band */}
        <div className={`h-[160px] w-full bg-gradient-to-r ${activeHeader.gradient} flex items-center justify-center`}>
          {activeHeader.icon}
        </div>

        {/* Recipe Information below visual band */}
        <div className="p-5">
          <h1 className="text-xl md:text-2xl font-bold text-[#1C1C1E] tracking-tight leading-snug">
            {recipe.nama}
          </h1>
          <p className="text-[14px] text-[#6D6D72] leading-relaxed mt-2.5">
            {recipe.deskripsi}
          </p>

          {/* Quick Stats Scroller */}
          <div className="mt-4 flex gap-2 overflow-x-auto pb-1.5 scrollbar-none">
            <span className="flex items-center gap-1 px-3 py-1.5 bg-[#F2F2F7] border border-gray-100 rounded-full text-xs font-semibold text-[#6D6D72] shrink-0">
              <Clock size={13} />
              {recipe.waktuMasak}
            </span>
            <span className="flex items-center gap-1 px-3 py-1.5 bg-[#F2F2F7] border border-gray-100 rounded-full text-xs font-semibold text-[#FF9F0A] shrink-0">
              <Flame size={13} />
              {recipe.kalori} kkal
            </span>
            <span className="flex items-center gap-1 px-3 py-1.5 bg-[#F2F2F7] border border-gray-100 rounded-full text-xs font-semibold text-[#34C759] shrink-0">
              <CheckCircle size={13} />
              {ownedCount}/{totalCount} bahan ada
            </span>
            <span className="flex items-center gap-1 px-3 py-1.5 bg-[#F2F2F7] border border-gray-100 rounded-full text-xs font-semibold text-[#1C1C1E] shrink-0">
              <Users size={13} />
              2 porsi
            </span>
          </div>
        </div>
      </div>

      {/* Detailed Ingredients Section */}
      <div className="bg-white rounded-3xl border border-[#E5E5EA] shadow-sm p-5 flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#E8F8ED] flex items-center justify-center text-[#34C759]">
            <ShoppingBasket size={18} />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#1C1C1E] leading-none">Bahan-bahan</h2>
            <p className="text-[11px] text-[#AEAEB2] font-semibold tracking-wide uppercase mt-1">
              {ownedCount} DARI {totalCount} BAHAN SUDAH KAMU PUNYA
            </p>
          </div>
        </div>

        {/* Minimal Progress Bar representing owned ingredients */}
        <div className="w-full h-1 bg-[#F2F2F7] rounded-full overflow-hidden">
          <div 
            className="h-full bg-[#34C759] rounded-full"
            style={{ width: `${totalCount > 0 ? (ownedCount / totalCount) * 100 : 0}%` }}
          />
        </div>

        {/* List of Ingredients - Two-column Symmetrical Redesign */}
        <div className="grid grid-cols-1 gap-y-1 mt-1 select-text">
          {ingredients.map((item, idx) => {
            const { displayName, displayQuantity, note } = parseIngredientParts(item.nama, item.jumlah);
            return (
              <div 
                key={idx} 
                className="flex items-center py-2.5 min-h-[58px] border-b border-gray-100/70 select-none"
              >
                {/* Column 1: width 55% (checkbox + name) */}
                <div className="w-[55%] flex items-center gap-2 min-w-0 pr-2">
                  <button
                    type="button"
                    onClick={() => toggleIngredientOwned(idx)}
                    className="shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#34C759] cursor-pointer"
                  >
                    {item.dimiliki ? (
                      <div className="w-[22px] h-[22px] rounded-full bg-[#34C759] flex items-center justify-center transition-all duration-200 transform hover:scale-105 active:scale-95 shadow-sm">
                        <svg className="w-3.5 h-3.5 text-white stroke-[3.5]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                    ) : (
                      <div className="w-[22px] h-[22px] rounded-full border-2 border-[#C7C7CC] flex items-center justify-center bg-white transition-all duration-200 transform hover:scale-105 hover:border-[#8E8E93] active:scale-95" />
                    )}
                  </button>

                  <div className="flex flex-col justify-center select-text min-w-0">
                    <span 
                      className={`text-[14px] md:text-[15px] font-semibold leading-tight break-words transition-all ${
                        item.dimiliki 
                          ? "text-[#1C1C1E]" 
                          : "text-[#8E8E93] line-through decoration-[1.5px]"
                      }`}
                    >
                      {displayName}
                    </span>
                    {note && (
                      <span className="text-[11px] md:text-[12px] text-[#8E8E93] mt-0.5 font-medium italic break-words">
                        ({note})
                      </span>
                    )}
                  </div>
                </div>

                {/* Column 2: width 45% (quantity + purchase badge) */}
                <div className="w-[45%] flex items-center justify-end gap-2 min-w-0 pl-1">
                  {!item.dimiliki && (
                    <span className="shrink-0 text-[10px] uppercase font-bold text-[#FF9500] bg-[#FFF9E6] border border-[#FFD60A]/30 px-2.5 py-0.5 rounded-lg select-none tracking-wider shadow-[0_1px_3px_rgba(255,149,0,0.04)] font-sans min-w-[44px] text-center">
                      BELI
                    </span>
                  )}
                  <span className="text-[13px] font-mono font-bold text-[#3A3A3C] bg-[#F2F2F7] px-2.5 py-1 rounded-lg shrink-0 truncate max-w-[120px]" title={displayQuantity}>
                    {displayQuantity}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Optional AI replacements if ingredients are missing */}
        {missingIngredients.length > 0 && (
          <div className="mt-1- pt-2 select-none border-t border-gray-50">
            <button
              type="button"
              onClick={() => setShowSubstitutions(!showSubstitutions)}
              className="text-xs text-[#34C759] font-bold hover:underline flex items-center gap-1 focus:outline-none"
            >
              <Sparkles size={12} />
              {showSubstitutions ? "Sembunyikan Bahan Pengganti AI" : "Bahan pengganti tersedia..."}
            </button>

            <AnimatePresence>
              {showSubstitutions && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-2.5 bg-[#E8F8ED] border border-[#A8E6BC]/35 rounded-2xl p-4 gap-3 flex flex-col text-xs leading-relaxed overflow-hidden"
                >
                  <p className="font-bold text-[#1E7A34] uppercase tracking-wider text-[10px] flex items-center gap-1">
                    <Sparkles size={11} /> Substitusi Bahan Cerdas Nusantara
                  </p>
                  <div className="space-y-2 select-text">
                    {missingIngredients.map((item, i) => (
                      <div key={i} className="border-b border-[#34C759]/10 pb-1.5 last:border-0 last:pb-0">
                        <span className="font-bold text-[#1C1C1E] text-[13px] block">
                          Alternatif {item.nama}:
                        </span>
                        <span className="text-[#6D6D72] mt-0.5 block text-xs">
                          {getSubstitutes(item.nama)}
                        </span>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Cooking Steps Section card */}
      <div className="bg-white rounded-3xl border border-[#E5E5EA] shadow-sm p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#E8F8ED] flex items-center justify-center text-[#34C759]">
              <ListOrdered size={18} />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#1C1C1E] leading-none">Cara Memasak</h2>
              <p className="text-[11px] text-[#AEAEB2] font-semibold tracking-wide uppercase mt-1">
                KETUK INSTANS UNTUK MENANDAI LANGKAH SELESAI
              </p>
            </div>
          </div>
          <span className="text-sm font-bold text-[#34C759] font-sans">
            Langkah {completedSteps.length}/{totalSteps}
          </span>
        </div>

        {/* Stepping Progress block */}
        <div className="w-full h-1.5 bg-[#F2F2F7] rounded-full overflow-hidden">
          <motion.div 
            className="h-full bg-gradient-to-r from-[#34C759] to-[#30D158]"
            initial={{ width: 0 }}
            animate={{ width: `${progressPercent}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>

        {/* Steps loop */}
        <div className="flex flex-col gap-5 mt-2">
          {(recipe.langkah || []).map((step, idx) => {
            const isCompleted = completedSteps.includes(idx);
            return (
              <motion.div
                id={`step-entry-${idx}`}
                key={idx}
                onClick={() => toggleStep(idx)}
                whileTap={{ scale: 0.99 }}
                className={`flex gap-4 cursor-pointer select-none transition-all duration-200 border border-transparent rounded-2xl p-2 -m-2 ${
                  isCompleted ? "bg-[#34C759]/5 opacity-60" : "hover:bg-gray-50/50"
                }`}
              >
                {/* Step Circle Counter */}
                <div className={`w-[36px] h-[36px] rounded-full flex items-center justify-center text-sm font-bold font-sans shrink-0 transition-colors ${
                  isCompleted 
                    ? "bg-[#34C759] text-white" 
                    : "bg-[#E8F8ED] text-[#1E7A34]"
                }`}>
                  {idx + 1}
                </div>

                {/* Step Instruction text */}
                <div className="flex-1 min-w-0 pr-1 select-text">
                  <p className={`text-[15px] leading-relaxed transition-all ${
                    isCompleted ? "line-through text-[#8E8E93]" : "text-[#1C1C1E] font-medium"
                  }`}>
                    {step}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Structured Nutrition Card */}
      <div className="bg-white rounded-3xl border border-[#E5E5EA] shadow-sm p-5 flex flex-col gap-4 bg-gradient-to-b from-white to-[#F8FFF9]">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#E8F8ED] flex items-center justify-center text-[#34C759]">
            <Activity size={18} />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#1C1C1E] leading-none">Informasi Nutrisi</h2>
            <p className="text-[11px] text-[#AEAEB2] font-semibold tracking-wide uppercase mt-1">
              ESTIMASI DARI BAHAN BAKU RESEP
            </p>
          </div>
        </div>

        {/* Grid Stats */}
        <div className="grid grid-cols-4 gap-3 bg-white border border-[#E5E5EA] rounded-2xl p-4 text-center shadow-sm">
          <div>
            <span className="block text-base font-bold text-[#1C1C1E] font-sans">
              {recipe.kalori}
            </span>
            <span className="block text-[10px] text-[#AEAEB2] font-bold uppercase tracking-wider mt-0.5">
              Energi
            </span>
          </div>
          <div>
            <span className="block text-base font-bold text-[#1C1C1E] font-sans">
              {recipe.nutrisi?.protein || "-"}
            </span>
            <span className="block text-[10px] text-[#AEAEB2] font-bold uppercase tracking-wider mt-0.5">
              Protein
            </span>
          </div>
          <div>
            <span className="block text-base font-bold text-[#1C1C1E] font-sans">
              {recipe.nutrisi?.karbo || "-"}
            </span>
            <span className="block text-[10px] text-[#AEAEB2] font-bold uppercase tracking-wider mt-0.5">
              Karbo
            </span>
          </div>
          <div>
            <span className="block text-base font-bold text-[#1C1C1E] font-sans">
              {recipe.nutrisi?.lemak || "-"}
            </span>
            <span className="block text-[10px] text-[#AEAEB2] font-bold uppercase tracking-wider mt-0.5">
              Lemak
            </span>
          </div>
        </div>

        {/* Context Narrative note */}
        <div className="bg-[#E8F8ED] text-xs text-[#6D6D72] leading-relaxed p-4 rounded-2xl border border-[#A8E6BC]/35 font-sans select-text">
          <span className="font-bold text-[#1E7A34]">Analisis Keseimbangan Nutrisi:</span> {recipe.konteksNutrisi || "Nutrisi resep seimbang dan siap dinikmati."}
        </div>
      </div>

      {/* YouTube Tutorial Integration Section */}
      <div className="bg-white rounded-3xl border border-[#E5E5EA] shadow-sm p-5 flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center text-red-500">
            <PlayCircle size={18} />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#1C1C1E] leading-none">Video Tutorial Masak</h2>
            <p className="text-[11px] text-[#AEAEB2] font-semibold tracking-wide uppercase mt-1">
              PANDUAN VISUAL TERBAIK DARI YOUTUBE
            </p>
          </div>
        </div>

        {/* Videos Display Panel */}
        {videosLoading ? (
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <div key={i} className="flex gap-3 animate-pulse">
                <div className="w-[120px] h-[80px] bg-gray-200 rounded-xl shrink-0" />
                <div className="flex-1 space-y-2 py-1">
                  <div className="h-4 bg-gray-200 rounded w-4/5" />
                  <div className="h-3 bg-gray-200 rounded w-1/2" />
                  <div className="h-3 bg-gray-200 rounded w-1/4" />
                </div>
              </div>
            ))}
          </div>
        ) : videos.length > 0 ? (
          <div className="flex flex-col gap-4 select-text">
            <div className="flex flex-col gap-3">
              {videos.map((vid, idx) => (
                <a 
                  key={idx} 
                  href={vid.url} 
                  target="_blank" 
                  referrerPolicy="no-referrer"
                  rel="noopener noreferrer"
                  className="flex gap-3 hover:bg-gray-50 p-1.5 -m-1.5 rounded-2xl transition-colors overflow-hidden border border-transparent hover:border-gray-100"
                >
                  {/* Square horizontal image thumbnail */}
                  <img 
                    src={vid.thumbnail} 
                    alt={vid.title} 
                    referrerPolicy="no-referrer"
                    className="w-[125px] h-[80px] object-cover bg-gray-150 rounded-xl shrink-0 border border-gray-100/50"
                  />
                  
                  <div className="flex flex-col justify-between py-0.5 flex-1 min-w-0">
                    <div>
                      <h3 className="text-sm font-bold text-[#1C1C1E] line-clamp-2 leading-tight">
                        {vid.title}
                      </h3>
                      <p className="text-[11px] text-[#AEAEB2] font-semibold mt-1">
                        {vid.channel}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                      <span className="text-[10px] bg-red-50 text-red-500 font-bold px-2 py-0.5 rounded-full w-max select-none">
                        {vid.duration}
                      </span>
                      {vid.views && (
                        <span className="text-[10px] text-gray-400 font-semibold">
                          • {vid.views}
                        </span>
                      )}
                    </div>
                  </div>
                </a>
              ))}
            </div>

            {/* Look up details link */}
            <div className="border-t border-gray-100/70 pt-2.5 flex justify-end">
              <a
                href={`https://www.youtube.com/results?search_query=${encodeURIComponent(recipe.nama + ' resep cara membuat')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-[#34C759] font-bold tracking-tight hover:underline flex items-center gap-1 cursor-pointer select-none"
              >
                Lihat semua video resep →
              </a>
            </div>
          </div>
        ) : (
          <div className="text-center py-4 bg-gray-50 rounded-2xl border border-dashed border-[#E5E5EA]">
            <p className="text-xs text-[#AEAEB2]">Gagal membawa video referensi untuk saat ini.</p>
          </div>
        )}
      </div>

      <FloatingAssistant contextType="recipe" recipeContext={recipe} />

    </div>
  );
}
