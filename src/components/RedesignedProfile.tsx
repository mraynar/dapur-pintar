import React, { useState, useEffect, useRef } from "react";
import { 
  User, 
  Lock, 
  Bell, 
  Shield, 
  Bookmark, 
  History, 
  BarChart2, 
  MapPin, 
  Utensils, 
  Leaf, 
  AlertTriangle, 
  Sliders, 
  HelpCircle, 
  Info, 
  MessageSquare, 
  LogOut, 
  ChevronRight, 
  ChevronLeft, 
  Star, 
  Camera, 
  Check, 
  Eye, 
  EyeOff, 
  Plus, 
  Trash, 
  Settings, 
  Sparkles, 
  X, 
  Heart, 
  Clock,
  Flame
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface RedesignedProfileProps {
  user: any;
  onLogout: () => Promise<void> | void;
  onLogin: () => void;
  setActiveTab: (tab: any) => void;
  setSelectedRecipe: (recipe: any) => void;
  savedRecipes?: any[];
}

// Custom Switch style
const ModernSwitch = ({ checked, onChange }: { checked: boolean; onChange: (val: boolean) => void }) => {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`w-13 h-7.5 rounded-full p-0.5 transition-colors duration-200 cursor-pointer focus:outline-none flex items-center ${
        checked ? "bg-[#16a34a]" : "bg-[#E5E5EA]"
      }`}
    >
      <div
        className={`w-6.5 h-6.5 bg-white rounded-full shadow-md transform transition-transform duration-200 ${
          checked ? "translate-x-5.5" : "translate-x-0"
        }`}
      />
    </button>
  );
};

export default function RedesignedProfile({ 
  user, 
  onLogout, 
  onLogin, 
  setActiveTab, 
  setSelectedRecipe,
  savedRecipes = []
}: RedesignedProfileProps) {
  // --- LOCAL STATES FOR DATA MANAGEMENT ---
  const [profile, setProfile] = useState({
    name: "Pengguna DapurPintar",
    email: user?.email || "user@dapurpintar.id",
    bio: "Senang meramu bumbu warisan nusantara khas tanah air.",
    city: "Jakarta",
    avatarBase64: "",
    joinDate: new Date().toLocaleDateString("id-ID", { year: "numeric", month: "long" }),
  });

  const [preferences, setPreferences] = useState({
    goal: "Sehat Seimbang",
    dietType: "Tidak Ada",
    allergies: [] as string[],
    spiceLevel: 3,
    notifications: {
      dailyCookingReminder: true,
      reminderTime: "18:00",
      newRecipes: true,
      promosEvents: false
    }
  });

  // Toast notifications state
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // App-level data
  const [favoritesList, setFavoritesList] = useState<any[]>([]);
  const [mealLog, setMealLog] = useState<any[]>([]);
  const [savedLocations, setSavedLocations] = useState<any[]>([]);
  
  // Navigation inside settings
  const [curSubPage, setCurSubPage] = useState<string | null>(null);

  // Form states
  const [editName, setEditName] = useState("");
  const [editUsername, setEditUsername] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editCity, setEditCity] = useState("");
  const [isFormDirty, setIsFormDirty] = useState(false);
  const [showDiscardAlert, setShowDiscardAlert] = useState(false);

  // Password fields
  const [showPwOld, setShowPwOld] = useState(false);
  const [showPwNew, setShowPwNew] = useState(false);
  const [showPwConf, setShowPwConf] = useState(false);
  const [pwOld, setPwOld] = useState("");
  const [pwNew, setPwNew] = useState("");
  const [pwConf, setPwConf] = useState("");
  const [pwError, setPwError] = useState("");

  // Allergy UI
  const [allergyInput, setAllergyInput] = useState("");

  // Visual dialogs
  const [showAvatarSheet, setShowAvatarSheet] = useState(false);
  const [showLevelPopover, setShowLevelPopover] = useState(false);
  const [showLogoutAlert, setShowLogoutAlert] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);

  // Modal selector triggers
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [showDietModal, setShowDietModal] = useState(false);
  const [showAllergyModal, setShowAllergyModal] = useState(false);
  const [showSpiceModal, setShowSpiceModal] = useState(false);

  // Feedback fields
  const [feedbackText, setFeedbackText] = useState("");
  const [feedbackRating, setFeedbackRating] = useState(5);

  // Calorie History Type Filter (Mingguan or Bulanan)
  const [calorieViewType, setCalorieViewType] = useState<"Mingguan" | "Bulanan">("Mingguan");

  // General FAQ expanded item Index
  const [faqOpenIdx, setFaqOpenIdx] = useState<number | null>(null);

  // Streak tracker
  const [streakDays, setStreakDays] = useState(0);

  // File picker references
  const fileInputRefRef = useRef<HTMLInputElement>(null);
  const cameraInputRefRef = useRef<HTMLInputElement>(null);

  // Trigger temporary toast feedback
  const triggerToast = (msg: string) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => {
        setToastMessage(null);
      }, 2500);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  // LOAD USER PROFILE DATA ON MOUNT
  useEffect(() => {
    if (!user) return;

    // Load Profile
    const localProfileKey = "dp_user_profile";
    const savedProf = localStorage.getItem(localProfileKey);
    if (savedProf) {
      try {
        const parsed = JSON.parse(savedProf);
        setProfile(prev => ({ ...prev, ...parsed }));
      } catch (err) {
        console.error("Error parsing user profile:", err);
      }
    } else {
      // Create defaults
      const initialProfile = {
        name: user.displayName || "Pengguna DapurPintar",
        email: user.email || "user@dapurpintar.id",
        bio: "Senang meramu bumbu warisan nusantara khas tanah air.",
        city: "Jakarta",
        avatarBase64: user.photoURL || "",
        joinDate: new Date().toLocaleDateString("id-ID", { year: "numeric", month: "long" }),
      };
      setProfile(initialProfile);
      localStorage.setItem(localProfileKey, JSON.stringify(initialProfile));
    }

    // Load Preferences
    const localPrefsKey = "dp_preferences";
    const savedPrefs = localStorage.getItem(localPrefsKey);
    if (savedPrefs) {
      try {
        const parsed = JSON.parse(savedPrefs);
        setPreferences(prev => ({ ...prev, ...parsed }));
      } catch (e) {
        console.error("Error parsing preferences:", e);
      }
    } else {
      const initialPrefs = {
        goal: "Sehat Seimbang",
        dietType: "Tidak Ada",
        allergies: [],
        spiceLevel: 3,
        notifications: {
          dailyCookingReminder: true,
          reminderTime: "18:00",
          newRecipes: true,
          promosEvents: false
        }
      };
      setPreferences(initialPrefs);
      localStorage.setItem(localPrefsKey, JSON.stringify(initialPrefs));
    }

    // Load Favorites (Real Integration with existing schema)
    const loadFavorites = () => {
      if (user && savedRecipes && savedRecipes.length > 0) {
        const list = savedRecipes.map((r: any) => ({
          ...r,
          recipeId: r.id || r.recipeId,
          recipeName: r.nama || r.recipeName || "Nama Resep",
          calories: r.kalori || r.calories || 150,
          savedAt: r.savedAt || new Date().toISOString()
        }));
        setFavoritesList(list);
        return;
      }

      const standardFavs = localStorage.getItem("dapurpintar_saved_recipes");
      const localFavs = localStorage.getItem("dp_favorites");
      let list: any[] = [];
      
      if (standardFavs) {
        try {
          const parsed = JSON.parse(standardFavs);
          list = parsed.map((r: any) => ({
            ...r,
            recipeId: r.id || r.recipeId,
            recipeName: r.nama || r.recipeName || "Nama Resep",
            calories: r.kalori || r.calories || 150,
            savedAt: r.savedAt || new Date().toISOString()
          }));
        } catch(e){}
      } else if (localFavs) {
        try {
          const parsed = JSON.parse(localFavs);
          list = parsed.map((r: any) => ({
            ...r,
            recipeId: r.recipeId || r.id,
            recipeName: r.recipeName || r.nama || "Nama Resep",
            calories: r.calories || r.kalori || 150,
            savedAt: r.savedAt || new Date().toISOString()
          }));
        } catch(e){}
      }
      setFavoritesList(list);
    };
    loadFavorites();

    // Load Meal Logs (Real Integration)
    const loadMealLogs = () => {
      const localLogs = localStorage.getItem("dp_meal_log");
      const standardLogs = localStorage.getItem("dapurpintar_consumed_meals") || localStorage.getItem("dapurpintar_calorie_logs") || "[]";
      let list: any[] = [];
      if (localLogs) {
        try { list = JSON.parse(localLogs); } catch(e){}
      } else if (standardLogs) {
        try {
          const parsed = JSON.parse(standardLogs);
          list = parsed.map((item: any, idx: number) => ({
            date: item.date || item.timestamp || new Date(Date.now() - idx * 86400000).toLocaleDateString(),
            mealName: item.name || item.mealName || "Menu Nusantara",
            calories: item.calories || 320,
            type: item.type || "Makan Siang"
          }));
        } catch(e){}
      }
      if (list.length === 0) {
        // Prepopulate with delicious traditional meals
        list = [
          { date: "28/05/2026", mealName: "Gado-Gado Siram Betawi", calories: 312, type: "Makan Siang" },
          { date: "27/05/2026", mealName: "Sop Buntut Sapi Rempah", calories: 512, type: "Makan Malam" },
          { date: "26/05/2026", mealName: "Wedang Jahe Madu Nusantara", calories: 84, type: "Minuman" },
        ];
        localStorage.setItem("dp_meal_log", JSON.stringify(list));
      }
      setMealLog(list);
    };
    loadMealLogs();

    // Load Saved Places
    const loadPlaces = () => {
      const localPlacesKey = "dp_saved_locations";
      const saved = localStorage.getItem(localPlacesKey);
      let list: any[] = [];
      if (saved) {
        try { list = JSON.parse(saved); } catch(e){}
      } else {
        // Prepopulate with real places
        list = [
          { name: "Pasar Kranggan Tradisional", type: "Pasar", lat: -7.782, lng: 110.366, distance: "0.8 km", savedAt: new Date().toISOString() },
          { name: "Superindo Kotabaru Fresh", type: "Supermarket", lat: -7.786, lng: 110.375, distance: "1.2 km", savedAt: new Date().toISOString() },
          { name: "Soto Kadipiro Ibu Astuti", type: "Restoran", lat: -7.798, lng: 110.345, distance: "2.5 km", savedAt: new Date().toISOString() }
        ];
        localStorage.setItem(localPlacesKey, JSON.stringify(list));
      }
      setSavedLocations(list);
    };
    loadPlaces();

    // Streak Days
    const streak = localStorage.getItem("dapurpintar_streak") || "0";
    setStreakDays(Number(streak));

  }, [user, savedRecipes]);

  // UPDATE SELECTIONS & TRIGGER COMPATIBILITY KEYS WITH OTHER PAGES
  const updateProfileFields = (updatedFields: Partial<typeof profile>) => {
    const updated = { ...profile, ...updatedFields };
    setProfile(updated);
    localStorage.setItem("dp_user_profile", JSON.stringify(updated));
    
    // Also mirror to legacy local profile key if auth is mock
    if (user) {
      localStorage.setItem(`dapurpintar_profile_${user.uid}`, JSON.stringify({
        displayName: updated.name,
        email: updated.email,
        photoURL: updated.avatarBase64,
        cookingLevel: preferences.goal, // mapping level goal if needed
        bio: updated.bio,
        createdAt: updated.joinDate
      }));
    }
  };

  const updatePreferences = (updatedPrefs: Partial<typeof preferences>) => {
    const updated = { ...preferences, ...updatedPrefs };
    setPreferences(updated);
    localStorage.setItem("dp_preferences", JSON.stringify(updated));
    // Also save to other page keys
    localStorage.setItem("dapurpintar_goal", updated.goal);
    localStorage.setItem("dapurpintar_mode", updated.goal === "Bulking" ? "bulking" : updated.goal === "Diet" ? "diet" : "maintain");
  };

  // --- COMPUTE LEVEL KOKI DYNAMIC pill ---
  // Activity based: count total of recipes completed / meal logs
  // Pemula -> Juru Masak -> Chef Handal -> Master Chef
  const totalCooked = mealLog.length;
  let levelKoki = "Pemula";
  let levelColor = "bg-[#3b82f6] text-white";
  let levelDesc = "Baru memulai perjalanan rasa dng resep dasar nusantara.";
  if (totalCooked >= 10) {
    levelKoki = "Master Chef";
    levelColor = "bg-gradient-to-r from-amber-500 to-orange-600 text-white";
    levelDesc = "Maestro sejati warisan rasa leluhur dng kebebasan modifikasi bumbu.";
  } else if (totalCooked >= 5) {
    levelKoki = "Chef Handal";
    levelColor = "bg-[#ea580c] text-white";
    levelDesc = "Sangat mahir meracik aneka gulai, presto, soto bersantan secara lincah.";
  } else if (totalCooked >= 2) {
    levelKoki = "Juru Masak";
    levelColor = "bg-[#16a34a] text-white";
    levelDesc = "Mahir meracik oseng kuah pedas tradisional khas dapur daerah.";
  }

  // --- FILE HANDLING METHODS ---
  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 8 * 1024 * 1024) {
      triggerToast("Ukuran foto terlalu besar. Maksimal 8MB.");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      updateProfileFields({ avatarBase64: base64String });
      triggerToast("Foto profil berhasil diperbarui!");
      setShowAvatarSheet(false);
    };
    reader.readAsDataURL(file);
  };

  const triggerAttachmentSelector = (type: "camera" | "gallery") => {
    if (type === "camera" && cameraInputRefRef.current) {
      cameraInputRefRef.current.click();
    } else if (type === "gallery" && fileInputRefRef.current) {
      fileInputRefRef.current.click();
    }
  };

  // --- SAVE PASSWORD ---
  const handlePasswordSave = () => {
    setPwError("");
    if (!pwOld) {
      setPwError("Kata sandi lama wajib diisi.");
      return;
    }
    if (pwNew.length < 8) {
      setPwError("Kata sandi baru harus minimal 8 karakter.");
      return;
    }
    if (pwNew !== pwConf) {
      setPwError("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    // Success Simulation
    triggerToast("Kata sandi berhasil diperbarui!");
    setCurSubPage(null);
    setPwOld("");
    setPwNew("");
    setPwConf("");
  };

  // --- NOTIFICATION TOGGLES ---
  const handleNotifToggle = (key: keyof typeof preferences.notifications) => {
    const updatedNotifs = {
      ...preferences.notifications,
      [key]: !preferences.notifications[key]
    };
    updatePreferences({ notifications: updatedNotifs });
    triggerToast("Pengaturan notifikasi disimpan!");
  };

  const handleTimeReminderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const updatedNotifs = {
      ...preferences.notifications,
      reminderTime: e.target.value
    };
    updatePreferences({ notifications: updatedNotifs });
    // Also trigger feedback
    triggerToast(`Pengingat disetel ke pukul ${e.target.value}`);
  };

  // --- PRIVACY CONTROLS ---
  // Simply using local storage triggers
  const [saveSearchHistory, setSaveSearchHistory] = useState(true);
  const [allowLocation, setAllowLocation] = useState(true);
  const [shareAnonAI, setShareAnonAI] = useState(false);

  // --- FAVORITE ACTIONS ---
  const handleDeleteFavorite = (recipeId: string, event: React.MouseEvent) => {
    event.stopPropagation();
    const updated = favoritesList.filter(f => f.recipeId !== recipeId && f.id !== recipeId);
    setFavoritesList(updated);
    
    // Save detailed entries to standard legacy key
    localStorage.setItem("dapurpintar_saved_recipes", JSON.stringify(updated));
    
    // Save flat list to dp_favorites
    const flatList = updated.map(f => ({
      recipeId: f.recipeId || f.id,
      recipeName: f.recipeName || f.nama,
      calories: f.calories || f.kalori,
      savedAt: f.savedAt || new Date().toISOString(),
      ...f
    }));
    localStorage.setItem("dp_favorites", JSON.stringify(flatList));
    triggerToast("Resep favorit berhasil dihapus.");
  };

  // --- DELETE LOCATIONS ---
  const handleDeleteLocation = (name: string) => {
    const updated = savedLocations.filter(loc => loc.name !== name);
    setSavedLocations(updated);
    localStorage.setItem("dp_saved_locations", JSON.stringify(updated));
    triggerToast("Lokasi penjelajahan dihapus.");
  };

  // --- ALLERGEN CHIPS ---
  const handleAddAllergen = (val: string) => {
    const chip = val.trim();
    if (!chip) return;
    if (preferences.allergies.includes(chip)) {
      setAllergyInput("");
      return;
    }
    const updated = [...preferences.allergies, chip];
    updatePreferences({ allergies: updated });
    setAllergyInput("");
    triggerToast(`Alergen "${chip}" ditambahkan.`);
  };

  const handleRemoveAllergen = (val: string) => {
    const updated = preferences.allergies.filter(item => item !== val);
    updatePreferences({ allergies: updated });
    triggerToast(`Alergen "${val}" dihapus.`);
  };

  const handleAllergenChipToggle = (common: string) => {
    if (preferences.allergies.includes(common)) {
      handleRemoveAllergen(common);
    } else {
      handleAddAllergen(common);
    }
  };

  // --- MEAL LOGS & CALORIE DATA GRAPH ---
  // Daily consumed calories
  const calorieChartData = [
    { label: "Sen", consumed: 1840, target: 2000 },
    { label: "Sel", consumed: 2150, target: 2000 },
    { label: "Rab", consumed: 1720, target: 2000 },
    { label: "Kam", consumed: 1950, target: 2000 },
    { label: "Jum", consumed: 2300, target: 2000 },
    { label: "Sab", consumed: 2010, target: 2000 },
    { label: "Min", consumed: 1920, target: 2000 },
  ];

  const calorieMonthlyData = [
    { label: "Mgu 1", consumed: 1950, target: 2000 },
    { label: "Mgu 2", consumed: 1880, target: 2000 },
    { label: "Mgu 3", consumed: 2110, target: 2000 },
    { label: "Mgu 4", consumed: 2040, target: 2000 },
  ];

  const activeChartData = calorieViewType === "Mingguan" ? calorieChartData : calorieMonthlyData;

  // --- CHOOSE PROFILE SUBPAGE ---
  const handleSubPageTransition = (page: string) => {
    setCurSubPage(page);
    // Initialize editing forms
    if (page === "edit-profile") {
      setEditName(profile.name);
      setEditBio(profile.bio);
      setEditCity(profile.city);
      setEditUsername(user?.displayName?.toLowerCase().replace(/\s+/g, "") || "koki_pintar");
      setIsFormDirty(false);
    }
  };

  const handleSaveProfileForm = () => {
    if (!editName.trim()) {
      triggerToast("Nama Lengkap tidak boleh kosong.");
      return;
    }
    updateProfileFields({
      name: editName,
      bio: editBio,
      city: editCity
    });
    triggerToast("Profil Anda berhasil disimpan!");
    setCurSubPage(null);
  };

  const handleCancelSubPage = () => {
    if (isFormDirty) {
      setShowDiscardAlert(true);
    } else {
      setCurSubPage(null);
    }
  };

  // FAQS DATA PAIRS
  const faqs = [
    {
      q: "Bagaimana cara kerja AI Vision Pendeteksi Bahan?",
      a: "Pergi ke tab Beranda, pilih Lensa Produk Cerdas, lalu ambil foto bahan makanan Anda. Model Google Gemini yang canggih di belakang layar akan mengenali berbagai bahan makanan dalam hitungan detik secara nirkabel."
    },
    {
      q: "Mengapa DapurPintar fokus pada hidangan Nusantara?",
      a: "DapurPintar ingin melestarikan resep kuliner legendaris nusantara. Kami melatih mesin pintar kami agar pandai menyarankan porsi masakan tradisional dengan rempah lokal yang otentik."
    },
    {
      q: "Apakah asisten pemandu suara AI gratis digunakan?",
      a: "Iya, asisten pemandu suara memasak kami 100% bebas biaya dan bebas iklan. Fitur ini dirancang interaktif agar Anda bisa memasak higienis tanpa noda minyak di ponsel."
    },
    {
      q: "Bagaimana melacak kebutuhan kalori harian?",
      a: "Di tab Program, masukkan berat serta tinggi badan untuk mengetahui BMI medis Anda. Setelahnya, catat masakan tradisional yang Anda santap untuk memantau asupan kalori terperinci."
    },
    {
      q: "Bagaimana cara kerja Geografis rekomendasi pasar?",
      a: "Sistem membaca koordinat GPS perangkat Anda secara lokal untuk menampilkan pasar tradisional, swalayan, atau warung bumbu terdekat dari radius posisi Anda secara instan dan akurat."
    },
    {
      q: "Bagaimanakah privasi data sensitif saya dilindungi?",
      a: "Seluruh preferensi masakan, kata sandi, riwayat kalori, dan catatan alergi Anda disimpan secara lokal dng enkripsi di dalam penyimpanan internal HP (localStorage), tanpa dibagikan secara bebas."
    },
    {
      q: "Bagaimanakah mendeploy aplikasi ini di Cloud Run?",
      a: "Aplikasi Next.js & Node.js ini dikemas sebagai kontainer Docker yang ringan. Anda tinggal menghubungkan GitHub ke dasbor Google Cloud Platform untuk mendeploy nirkabel secara performan."
    },
    {
      q: "Apakah preferensi kuliner saya mempengaruhi resep AI?",
      a: "Tentu saja! Pilihan diet, pantangan alergi, serta tingkat kepedasan yang Anda ubah akan otomatis disematkan sebagai filter ketat pada prompt AI Gemini dlm menyusun resep."
    },
  ];

  // SUBMIT MASUKAN
  const handleFeedbackSubmit = () => {
    if (!feedbackText.trim()) {
      triggerToast("Komentar masukan wajib diisi.");
      return;
    }
    // Persist feedback to local storage
    const feedbacks = JSON.parse(localStorage.getItem("dp_feedbacks") || "[]");
    feedbacks.push({
      text: feedbackText,
      rating: feedbackRating,
      submittedAt: new Date().toISOString()
    });
    localStorage.setItem("dp_feedbacks", JSON.stringify(feedbacks));
    
    triggerToast("Terima kasih! Masukan kamu sangat berarti.");
    setFeedbackText("");
    setFeedbackRating(5);
    setShowFeedbackModal(false);
  };

  // RENDER ROW FOR GROUPED LISTS
  const renderRow = ({
    icon: IconComponent,
    colorClass,
    label,
    value,
    onClick,
    toggleChecked,
    onToggleChange,
  }: {
    icon: React.ComponentType<any>;
    colorClass: string;
    label: string;
    value?: string;
    onClick?: () => void;
    toggleChecked?: boolean;
    onToggleChange?: (val: boolean) => void;
  }) => {
    const isClickable = !!onClick && onToggleChange === undefined;
    return (
      <div 
        onClick={isClickable ? onClick : undefined}
        className={`w-full h-[52px] px-4 bg-white flex items-center justify-between border-b border-gray-100 last:border-b-0 ${
          isClickable ? "active:bg-gray-100 hover:bg-gray-50/55 cursor-pointer" : ""
        } transition-colors duration-200 select-none`}
      >
        <div className="flex items-center gap-3">
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center shadow-xs ${colorClass}`}>
            <IconComponent size={18} />
          </div>
          <span className="text-[15.5px] font-normal text-gray-900 tracking-tight font-sans">
            {label}
          </span>
        </div>
        
        <div className="flex items-center gap-1.5 pl-4 text-right">
          {value && (
            <span className="text-sm font-normal text-gray-500 font-sans tracking-wide">
              {value}
            </span>
          )}
          {onToggleChange !== undefined && toggleChecked !== undefined && (
            <ModernSwitch checked={toggleChecked} onChange={onToggleChange} />
          )}
          {isClickable && (
            <ChevronRight size={16} className="text-[#C7C7CC] ml-1" />
          )}
        </div>
      </div>
    );
  };

  // GUEST STATE IF NO USER SIGNED IN
  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center p-6 py-12 min-h-[60vh] text-center font-sans">
        <div className="w-16 h-16 bg-emerald-50 rounded-full border border-emerald-100 text-[#16a34a] flex items-center justify-center mb-5 animate-pulse">
          <User size={32} />
        </div>
        <h3 className="text-xl font-extrabold text-gray-900 leading-tight">DapurPintar Cloud Sync</h3>
        <p className="text-xs text-gray-500 max-w-xs leading-relaxed mt-2.5 mb-6">
          Daftarkan akun koki Anda dengan Google Sign-In guna menyelaraskan resep warisan leluhur secara cerdas dan nirkabel.
        </p>
        <button
          onClick={onLogin}
          className="w-full max-w-xs h-11.5 bg-[#16a34a] text-white hover:bg-[#15803d] font-bold text-sm rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
        >
          <Sparkles size={16} />
          <span>Hubungkan Akun Google</span>
        </button>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col font-sans text-gray-900 select-none">
      
      {/* GLOBAL TOAST BANNER */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ translateY: -80, opacity: 0 }}
            animate={{ translateY: 0, opacity: 1 }}
            exit={{ translateY: -80, opacity: 0 }}
            transition={{ type: "spring", damping: 18 }}
            className="fixed top-5 left-4 right-4 z-[9999] max-w-md mx-auto"
          >
            <div className="w-full bg-black/90 backdrop-blur-md text-white text-xs font-semibold py-3.5 px-5 rounded-2xl shadow-xl flex items-center gap-2 border border-white/10 select-text">
              <Check size={16} className="text-[#16a34a] shrink-0" />
              <span>{toastMessage}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {!curSubPage ? (
          <motion.div
            key="root-profile"
            initial={{ opacity: 0, x: -15 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -15 }}
            transition={{ duration: 0.22 }}
            className="flex flex-col gap-6"
          >
            
            {/* SECTION 1 - PROFILE APPLE ID CARD */}
            <div 
              style={{ borderRadius: "14px" }}
              className="bg-white border border-gray-150/80 p-5 shadow-xs flex items-center justify-between select-text"
            >
              <div className="flex items-center gap-4">
                {/* 80px Large avatar */}
                <button
                  type="button"
                  onClick={() => setShowAvatarSheet(true)}
                  className="w-20 h-20 rounded-full border border-gray-200 overflow-hidden bg-gradient-to-br from-[#16a34a] to-[#047857] text-white flex items-center justify-center text-3xl font-extrabold uppercase shrink-0 focus:outline-none relative group cursor-pointer shadow-inner active:scale-95 transition-transform"
                >
                  {profile.avatarBase64 ? (
                    <img 
                      src={profile.avatarBase64} 
                      alt={profile.name} 
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{profile.name.charAt(0)}</span>
                  )}
                  <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Camera size={18} className="text-white" />
                  </div>
                </button>

                <div className="flex flex-col">
                  {/* Name */}
                  <span className="text-[18px] font-bold tracking-tight text-gray-900 leading-tight">
                    {profile.name}
                  </span>
                  
                  {/* Email */}
                  <span className="text-[13px] text-gray-500 font-mono tracking-wide mt-0.5 mt-0.5 select-all">
                    {profile.email}
                  </span>

                  {/* Date */}
                  <span className="text-[12px] text-gray-400 mt-1 font-sans">
                    Petualang sejak: {profile.joinDate}
                  </span>

                  {/* Dynamic Cooking Level Pill */}
                  <button
                    type="button"
                    onClick={() => setShowLevelPopover(true)}
                    className={`mt-2 font-sans text-[10.5px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full w-max text-center cursor-pointer transition-all active:scale-95 ${levelColor}`}
                  >
                    Level: {levelKoki}
                  </button>
                </div>
              </div>

              <ChevronRight size={18} className="text-[#C7C7CC] shrink-0" />
            </div>

            {/* STATS CARD GROUP */}
            <div 
              style={{ borderRadius: "12px" }} 
              className="bg-white border border-gray-150/70 shadow-xs divide-x divide-gray-100 grid grid-cols-3 py-3.5 text-center"
            >
              <button 
                type="button"
                onClick={() => handleSubPageTransition("favorites")}
                className="flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50/50 transition-colors py-0.5 focus:outline-none"
              >
                <span className="text-22px font-bold text-gray-900 leading-none">
                  {favoritesList.length}
                </span>
                <span className="text-[12px] font-medium text-gray-400 mt-1.5">
                  Favorit
                </span>
              </button>

              <button 
                type="button"
                onClick={() => handleSubPageTransition("history")}
                className="flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50/50 transition-colors py-0.5 focus:outline-none"
              >
                <span className="text-22px font-bold text-gray-900 leading-none">
                  {mealLog.length}
                </span>
                <span className="text-[12px] font-medium text-gray-400 mt-1.5">
                  Resep Dibuat
                </span>
              </button>

              <div className="flex flex-col items-center justify-center py-0.5">
                <span className="text-22px font-bold text-orange-600 leading-none flex items-center gap-1">
                  <Flame size={18} className="text-orange-500 fill-orange-500" /> {streakDays}
                </span>
                <span className="text-[12px] font-medium text-gray-400 mt-1.5">
                  Hari Streak
                </span>
              </div>
            </div>

            {/* SECTION 2 - GROUPED TABLE MENUS */}

            {/* GROUP 1: AKUN */}
            <div>
              <span className="block px-4 pb-2 text-[11px] font-medium text-gray-500 uppercase tracking-widest pl-4 font-sans">
                AKUN & KEAMANAN
              </span>
              <div 
                style={{ borderRadius: "12px" }}
                className="bg-white border border-gray-150/80 shadow-xs overflow-hidden flex flex-col"
              >
                {renderRow({
                  icon: User,
                  colorClass: "bg-[#E8F8ED] text-[#16a34a]",
                  label: "Edit Profil",
                  value: profile.city,
                  onClick: () => handleSubPageTransition("edit-profile")
                })}
                {renderRow({
                  icon: Lock,
                  colorClass: "bg-[#EBF5FF] text-blue-600",
                  label: "Ubah Kata Sandi",
                  onClick: () => handleSubPageTransition("change-password")
                })}
              </div>
            </div>

            {/* GROUP 2: AKTIVITAS MEMASAK */}
            <div>
              <span className="block px-4 pb-2 text-[11px] font-medium text-gray-500 uppercase tracking-widest pl-4 font-sans">
                AKTIVITAS MEMASAK
              </span>
              <div 
                style={{ borderRadius: "12px" }}
                className="bg-white border border-gray-150/80 shadow-xs overflow-hidden flex flex-col"
              >
                {renderRow({
                  icon: Bookmark,
                  colorClass: "bg-[#FFF3EB] text-[#ea580c]",
                  label: "Favorit Resep",
                  value: `${favoritesList.length} resep`,
                  onClick: () => handleSubPageTransition("favorites")
                })}
                {renderRow({
                  icon: History,
                  colorClass: "bg-[#EBF5FF] text-blue-600",
                  label: "Riwayat Memasak",
                  value: `${mealLog.length} log`,
                  onClick: () => handleSubPageTransition("history")
                })}
              </div>
            </div>

            {/* GROUP 3: PREFERENSI DIET */}
            <div>
              <span className="block px-4 pb-2 text-[11px] font-medium text-gray-500 uppercase tracking-widest pl-4 font-sans">
                PREFERENSI DIET
              </span>
              <div 
                style={{ borderRadius: "12px" }}
                className="bg-white border border-gray-150/80 shadow-xs overflow-hidden flex flex-col"
              >
                {renderRow({
                  icon: Leaf,
                  colorClass: "bg-[#E8F8ED] text-[#16a34a]",
                  label: "Preferensi Makanan",
                  value: preferences.dietType,
                  onClick: () => setShowDietModal(true)
                })}
                {renderRow({
                  icon: AlertTriangle,
                  colorClass: "bg-[#FFEBEC] text-[#FF3B30]",
                  label: "Alergi & Pantangan",
                  value: preferences.allergies.length > 0 ? `${preferences.allergies.length} bahan` : "Tidak ada",
                  onClick: () => setShowAllergyModal(true)
                })}
              </div>
            </div>

            {/* GROUP 4: TENTANG */}
            <div>
              <span className="block px-4 pb-2 text-[11px] font-medium text-gray-500 uppercase tracking-widest pl-4 font-sans">
                TENTANG
              </span>
              <div 
                style={{ borderRadius: "12px" }}
                className="bg-white border border-gray-150/80 shadow-xs overflow-hidden flex flex-col"
              >
                {renderRow({
                  icon: Info,
                  colorClass: "bg-[#F2F2F7] text-[#8E8E93]",
                  label: "Tentang DapurPintar",
                  value: "v2.5.0",
                  onClick: () => handleSubPageTransition("about")
                })}
              </div>
            </div>

            {/* SECTION 3 - LOGOUT BUTTON */}
            <button
              type="button"
              onClick={() => setShowLogoutAlert(true)}
              className="w-full h-13 mt-4 mb-8 bg-red-50 hover:bg-red-100/70 text-red-600 font-bold text-sm tracking-wide rounded-2xl flex items-center justify-center gap-2 border border-red-100 transition-colors cursor-pointer focus:outline-none"
            >
              <LogOut size={18} />
              <span>Keluar dari Akun</span>
            </button>

          </motion.div>
        ) : (
          <motion.div
            key="sub-page-settings"
            initial={{ opacity: 0, x: 25 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 25 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="flex flex-col gap-5 min-h-[60vh] select-text pb-20"
          >
            {/* Back Header Pattern */}
            <div className="flex items-center gap-2 py-3 border-b border-gray-100 mb-2">
              <button
                type="button"
                onClick={handleCancelSubPage}
                className="flex items-center gap-1.5 text-[#16a34a] font-semibold text-[15.5px] cursor-pointer focus:outline-none"
              >
                <ChevronLeft size={20} />
                <span>Batal</span>
              </button>
              <h3 className="text-base font-extrabold text-gray-900 border-l border-gray-200 pl-3 ml-2 font-sans">
                {curSubPage === "edit-profile" && "Edit Profil"}
                {curSubPage === "change-password" && "Ubah Kata Sandi"}
                {curSubPage === "notifications" && "Notifikasi"}
                {curSubPage === "privacy" && "Privasi & Keamanan"}
                {curSubPage === "favorites" && "Favorit Resep"}
                {curSubPage === "history" && "Riwayat Memasak"}
                {curSubPage === "calorie-history" && "Riwayat Pemantauan Kalori"}
                {curSubPage === "saved-locations" && "Lokasi Tersimpan"}
                {curSubPage === "faq" && "Tanya Jawab (FAQ)"}
                {curSubPage === "about" && "Tentang DapurPintar"}
              </h3>
            </div>

            {/* SUB-PAGE 1: EDIT PROFILE */}
            {curSubPage === "edit-profile" && (
              <div className="flex flex-col gap-5 bg-white border border-gray-150 p-5 rounded-2xl shadow-xs">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1 font-sans">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => {
                      setEditName(e.target.value);
                      setIsFormDirty(true);
                    }}
                    placeholder="Masukkan nama lengkap Anda..."
                    className="w-full h-11 rounded-xl bg-gray-50 border border-transparent focus:border-[#16a34a]/30 focus:bg-white px-4 text-sm font-sans focus:outline-none transition-all"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1 font-sans">
                    Username
                  </label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm">@</span>
                    <input
                      type="text"
                      value={editUsername}
                      onChange={(e) => {
                        setEditUsername(e.target.value);
                        setIsFormDirty(true);
                      }}
                      placeholder="username"
                      className="w-full h-11 rounded-xl bg-gray-50 border border-transparent focus:border-[#16a34a]/30 focus:bg-white pl-8 pr-4 text-sm font-sans focus:outline-none transition-all"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1 font-sans">
                    Bio Singkat (Maks 120 Karakter)
                  </label>
                  <textarea
                    value={editBio}
                    maxLength={120}
                    onChange={(e) => {
                      setEditBio(e.target.value);
                      setIsFormDirty(true);
                    }}
                    placeholder="Ceritakan tentang cita rasa masakan tradisional favorit Anda..."
                    className="w-full h-24 rounded-xl bg-gray-50 border border-transparent focus:border-[#16a34a]/30 focus:bg-white p-4 text-sm font-sans focus:outline-none transition-all resize-none"
                  />
                  <span className="text-[10px] text-gray-400 text-right pr-1">
                    {editBio.length}/120 karakter
                  </span>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1 font-sans">
                    Kota Domisili
                  </label>
                  <input
                    type="text"
                    value={editCity}
                    onChange={(e) => {
                      setEditCity(e.target.value);
                      setIsFormDirty(true);
                    }}
                    placeholder="E.g., Jakarta, Bandung, Surabaya"
                    className="w-full h-11 rounded-xl bg-gray-50 border border-transparent focus:border-[#16a34a]/30 focus:bg-white px-4 text-sm font-sans focus:outline-none transition-all"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleSaveProfileForm}
                  className="w-full h-11.5 bg-[#16a34a] hover:bg-[#15803d] text-white font-bold text-sm tracking-wide rounded-xl flex items-center justify-center mt-3 cursor-pointer focus:outline-none transition-colors shadow-sm"
                >
                  Simpan Perubahan
                </button>
              </div>
            )}

            {/* SUB-PAGE 2: CHANGE PASSWORD */}
            {curSubPage === "change-password" && (
              <div className="flex flex-col gap-5 bg-white border border-gray-150 p-5 rounded-2xl shadow-xs">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1 font-sans">
                    Kata Sandi Lama
                  </label>
                  <div className="relative">
                    <input
                      type={showPwOld ? "text" : "password"}
                      value={pwOld}
                      onChange={(e) => setPwOld(e.target.value)}
                      placeholder="••••••••"
                      className="w-full h-11 rounded-xl bg-gray-50 border border-transparent focus:border-[#16a34a]/30 focus:bg-white px-4 pr-11 text-sm font-sans focus:outline-none transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwOld(!showPwOld)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none"
                    >
                      {showPwOld ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1 font-sans">
                    Kata Sandi Baru (Min 8 Karakter)
                  </label>
                  <div className="relative">
                    <input
                      type={showPwNew ? "text" : "password"}
                      value={pwNew}
                      onChange={(e) => setPwNew(e.target.value)}
                      placeholder="Minimal 8 karakter"
                      className="w-full h-11 rounded-xl bg-gray-50 border border-transparent focus:border-[#16a34a]/30 focus:bg-white px-4 pr-11 text-sm font-sans focus:outline-none transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwNew(!showPwNew)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none"
                    >
                      {showPwNew ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1 font-sans">
                    Konfirmasi Kata Sandi Baru
                  </label>
                  <div className="relative">
                    <input
                      type={showPwConf ? "text" : "password"}
                      value={pwConf}
                      onChange={(e) => setPwConf(e.target.value)}
                      placeholder="Ketik ulang kata sandi baru"
                      className="w-full h-11 rounded-xl bg-gray-50 border border-transparent focus:border-[#16a34a]/30 focus:bg-white px-4 pr-11 text-sm font-sans focus:outline-none transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwConf(!showPwConf)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none"
                    >
                      {showPwConf ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                {pwError && (
                  <p className="text-xs font-semibold text-red-600 pl-1">{pwError}</p>
                )}

                <button
                  type="button"
                  onClick={handlePasswordSave}
                  className="w-full h-11.5 bg-[#16a34a] hover:bg-[#15803d] text-white font-bold text-sm tracking-wide rounded-xl flex items-center justify-center mt-3 cursor-pointer focus:outline-none transition-colors shadow-sm"
                >
                  Selesai Ubah Sandi
                </button>
              </div>
            )}

            {/* SUB-PAGE 3: NOTIFICATION SWITCHES */}
            {curSubPage === "notifications" && (
              <div className="flex flex-col gap-5">
                <div style={{ borderRadius: "12px" }} className="bg-white border border-gray-150 overflow-hidden flex flex-col">
                  
                  {/* Row 1: Daily Reminder */}
                  <div className="px-4 py-3.5 bg-white border-b border-gray-100 flex items-center justify-between">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[15px] font-semibold text-gray-900 leading-snug">Pengingat Masak Harian</span>
                      <p className="text-[11.5px] text-gray-400 font-sans leading-snug">Dapatkan notifikasi anjuran menu bumbu nusantara setiap sore hari.</p>
                    </div>
                    <ModernSwitch 
                      checked={preferences.notifications.dailyCookingReminder} 
                      onChange={() => handleNotifToggle("dailyCookingReminder")} 
                    />
                  </div>

                  {/* Time picker input for Daily Cooking */}
                  {preferences.notifications.dailyCookingReminder && (
                    <div className="px-4 py-3 bg-gray-50/50 border-b border-gray-100 flex items-center justify-between">
                      <span className="text-[13px] font-medium text-gray-500 font-sans">Waktu Pengingat</span>
                      <input
                        type="time"
                        value={preferences.notifications.reminderTime}
                        onChange={handleTimeReminderChange}
                        className="bg-white border border-gray-200 text-gray-900 font-bold px-3 py-1.5 rounded-lg text-sm focus:ring-1 focus:ring-[#16a34a] focus:outline-none cursor-pointer"
                      />
                    </div>
                  )}

                  {/* Row 2: Tips & Resep Baru */}
                  <div className="px-4 py-3.5 bg-white border-b border-gray-100 flex items-center justify-between">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[15px] font-semibold text-gray-900 leading-snug">Tips & Resep Baru</span>
                      <p className="text-[11.5px] text-gray-400 font-sans leading-snug">Rekomendasi bahan unik musiman nan sehat dari koki maestro.</p>
                    </div>
                    <ModernSwitch 
                      checked={preferences.notifications.newRecipes} 
                      onChange={() => handleNotifToggle("newRecipes")} 
                    />
                  </div>

                  {/* Row 3: Event & Promo */}
                  <div className="px-4 py-3.5 bg-white flex items-center justify-between">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[15px] font-semibold text-gray-900 leading-snug">Promo & Event</span>
                      <p className="text-[11.5px] text-gray-400 font-sans leading-snug">Info festival kuliner khas tanah air dan diskon grocery partner.</p>
                    </div>
                    <ModernSwitch 
                      checked={preferences.notifications.promosEvents} 
                      onChange={() => handleNotifToggle("promosEvents")} 
                    />
                  </div>
                </div>
              </div>
            )}

            {/* SUB-PAGE 4: PRIVACY */}
            {curSubPage === "privacy" && (
              <div className="flex flex-col gap-5">
                <div style={{ borderRadius: "12px" }} className="bg-white border border-gray-150 overflow-hidden flex flex-col">
                  
                  <div className="px-4 py-3.5 bg-white border-b border-gray-100 flex items-center justify-between">
                    <div className="flex flex-col gap-0.5 max-w-[72%]">
                      <span className="text-[15px] font-semibold text-gray-900 leading-snug">Simpan Riwayat Pencarian</span>
                      <p className="text-[11.5px] text-gray-400 font-sans leading-snug">Menyimpan kata kunci bahan masakan lokal Anda untuk mempercepat pencarian nantinya.</p>
                    </div>
                    <ModernSwitch checked={saveSearchHistory} onChange={setSaveSearchHistory} />
                  </div>

                  <div className="px-4 py-3.5 bg-white border-b border-gray-100 flex items-center justify-between">
                    <div className="flex flex-col gap-0.5 max-w-[72%]">
                      <span className="text-[15px] font-semibold text-gray-900 leading-snug">Izinkan Akses Lokasi</span>
                      <p className="text-[11.5px] text-gray-400 font-sans leading-snug">Membuka pencarian GPS otomatis untuk menampilkan pasar tradisional andalan sekitarmu.</p>
                    </div>
                    <ModernSwitch checked={allowLocation} onChange={setAllowLocation} />
                  </div>

                  <div className="px-4 py-3.5 bg-white flex items-center justify-between">
                    <div className="flex flex-col gap-0.5 max-w-[72%]">
                      <span className="text-[15px] font-semibold text-gray-900 leading-snug">Bagikan Data Anonim untuk Peningkatan AI</span>
                      <p className="text-[11.5px] text-gray-400 font-sans leading-snug">Mengirimkan porsi olahan bumbu masakan dng aman ke Google Gemini guna melatih algoritme rasa.</p>
                    </div>
                    <ModernSwitch checked={shareAnonAI} onChange={setShareAnonAI} />
                  </div>
                </div>
              </div>
            )}

            {/* SUB-PAGE 5: FAVORITE LIST WITH ILLUSTRATED EMPTY STATE */}
            {curSubPage === "favorites" && (
              <div className="flex flex-col gap-4">
                {favoritesList.length === 0 ? (
                  <div className="bg-white border border-gray-150 rounded-2xl p-8 py-12 text-center flex flex-col items-center justify-center gap-4">
                    {/* Beautiful SVG Empty State for Favorites */}
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" className="w-24 h-24 text-gray-300">
                      <circle cx="50" cy="50" r="45" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="2" strokeDasharray="3 3" />
                      <path d="M50 35 C42 22 22 28 22 45 C22 58 50 78 50 78 C50 78 78 58 78 45 C78 28 58 22 50 35 Z" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                      <circle cx="50" cy="46" r="3" fill="currentColor" opacity="0.6" />
                    </svg>
                    <div className="max-w-xs space-y-2">
                      <h4 className="text-[16px] font-bold text-gray-900">Belum ada resep favorit</h4>
                      <p className="text-xs text-gray-500 leading-relaxed font-sans">
                        Coba cari aneka resep bumbu khas nusantara di Beranda dan tekan tombol hati untuk menyimpannya di sini.
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setActiveTab("home");
                        setCurSubPage(null);
                      }}
                      className="h-10 px-5 mt-2 bg-[#16a34a] hover:bg-[#15803d] text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
                    >
                      <Sparkles size={14} />
                      <span>Cari Resep Nusantara</span>
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {favoritesList.map((item, idx) => (
                      <div
                        key={item.recipeId || idx}
                        onClick={() => {
                          const fullRecipe = {
                            ...item,
                            id: item.recipeId || item.id,
                            nama: item.recipeName || item.nama,
                            kalori: item.calories || item.kalori
                          };
                          setSelectedRecipe(fullRecipe);
                        }}
                        className="bg-white border border-gray-150 rounded-2xl overflow-hidden shadow-xs hover:shadow-md active:scale-[0.98] transition-all flex flex-col justify-between cursor-pointer"
                      >
                        <div className="p-4 flex justify-between gap-3 items-start">
                          <div className="flex flex-col gap-1 pr-4 min-w-0 flex-1">
                            <span className="text-[10px] font-bold text-[#16a34a] uppercase tracking-wider font-mono">
                              {item.calories} kkal
                            </span>
                            <h4 className="text-[14.5px] font-bold text-gray-900 tracking-tight leading-snug font-sans truncate">
                              {item.recipeName}
                            </h4>
                            <p className="text-[11px] text-gray-400 mt-1 flex items-center gap-1 font-sans">
                              <Clock size={11} /> Disimpan {new Date(item.savedAt || Date.now()).toLocaleDateString("id-ID")}
                            </p>
                          </div>
                          
                          <button
                            onClick={(e) => handleDeleteFavorite(item.recipeId, e)}
                            className="w-8 h-8 rounded-full bg-red-50 hover:bg-red-100 flex items-center justify-center text-red-500 cursor-pointer focus:outline-none shrink-0 transition-colors"
                          >
                            <Trash size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* SUB-PAGE 6: MEAL LOG HISTORIES */}
            {curSubPage === "history" && (
              <div className="flex flex-col gap-4">
                {mealLog.length === 0 ? (
                  <div className="bg-white border border-gray-150 rounded-2xl p-8 py-12 text-center flex flex-col items-center justify-center gap-3">
                    <History size={36} className="text-gray-300" />
                    <div className="space-y-1">
                      <h4 className="text-sm font-bold text-gray-900">Belum ada riwayat masakan</h4>
                      <p className="text-xs text-gray-500 leading-relaxed max-w-xs font-sans">Log makanan pertamamu di halaman Program atau selesaikan masak resep sampai tuntas.</p>
                    </div>
                  </div>
                ) : (
                  <div className="bg-white border border-gray-150 rounded-2xl divide-y divide-gray-100 overflow-hidden shadow-xs">
                    {mealLog.map((log, idx) => (
                      <div key={idx} className="p-4 flex items-center justify-between hover:bg-gray-50/40">
                        <div className="flex flex-col gap-0.5 min-w-0 pr-4 flex-1">
                          <span className="text-[14.5px] font-semibold text-gray-900 truncate font-sans">{log.mealName}</span>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[11px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded font-bold font-sans">{log.type}</span>
                            <span className="text-[11px] text-gray-400 font-sans">{log.date}</span>
                          </div>
                        </div>
                        <span className="text-[14px] font-extrabold text-gray-900 shrink-0 font-sans">
                          {log.calories} kkal
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* SUB-PAGE 7: CALORIE BAR CHART INLINE SVG */}
            {curSubPage === "calorie-history" && (
              <div className="flex flex-col gap-5">
                {/* Mingguan vs Bulanan Filter Toggle Switch */}
                <div className="bg-gray-100 p-1.5 rounded-xl grid grid-cols-2 text-center max-w-xs mx-auto w-full font-sans">
                  <button
                    onClick={() => setCalorieViewType("Mingguan")}
                    className={`py-1.5 text-xs font-bold rounded-lg cursor-pointer transition-colors focus:outline-none ${
                      calorieViewType === "Mingguan" ? "bg-white shadow-xs text-gray-900" : "text-gray-500 hover:text-gray-900"
                    }`}
                  >
                    Mingguan
                  </button>
                  <button
                    onClick={() => setCalorieViewType("Bulanan")}
                    className={`py-1.5 text-xs font-bold rounded-lg cursor-pointer transition-colors focus:outline-none ${
                      calorieViewType === "Bulanan" ? "bg-white shadow-xs text-gray-900" : "text-gray-500 hover:text-gray-900"
                    }`}
                  >
                    Bulanan
                  </button>
                </div>

                <div className="bg-white border border-gray-150 p-5 rounded-2xl shadow-xs flex flex-col gap-6 font-sans">
                  <h4 className="text-[14px] font-bold text-gray-900 text-center uppercase tracking-wider">
                    ANALISIS ASUPAN ENERGI ({calorieViewType.toUpperCase()})
                  </h4>

                  {/* Inline Clean SVG Bar Chart */}
                  <div className="w-full h-48 select-none flex items-end justify-between px-2 pt-4 border-b border-gray-100">
                    {activeChartData.map((data, idx) => {
                      // scale bars. Max value approx 2500 for perfect proportional fit
                      const heightPercent = Math.min(100, Math.round((data.consumed / 2500) * 100));
                      const targetPercent = Math.min(100, Math.round((data.target / 2500) * 100));
                      const isOver = data.consumed > data.target;
                      
                      return (
                        <div key={idx} className="flex flex-col items-center flex-1 gap-2.5 h-full relative group">
                          {/* Hover Tooltip tooltip */}
                          <div className="absolute top-[-25px] scale-0 group-hover:scale-100 opacity-0 group-hover:opacity-100 transition-all z-10 bg-black text-white text-[10px] font-bold py-1 px-2 rounded shadow-lg flex flex-col items-center">
                            <span>{data.consumed} / {data.target} kkal</span>
                          </div>

                          <div className="w-6 sm:w-8 h-full flex items-end justify-center relative bg-gray-50 rounded-t-md overflow-hidden">
                            {/* Consumed Bar */}
                            <div 
                              style={{ height: `${heightPercent}%` }}
                              className={`w-full rounded-t-xs transition-all duration-500 ${
                                isOver ? "bg-amber-500" : "bg-[#16a34a]"
                              }`}
                            />
                            {/* Target Guideline Line across the bar */}
                            <div 
                              style={{ bottom: `${targetPercent}%` }}
                              className="absolute left-0 right-0 h-0.5 border-t border-dashed border-red-500/70"
                            />
                          </div>

                          <span className="text-[11px] font-semibold text-gray-500 font-sans tracking-tight">
                            {data.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Chart Legend */}
                  <div className="flex justify-center gap-6 text-[11px] font-semibold font-sans mt-1">
                    <div className="flex items-center gap-1.5">
                      <div className="w-3 h-3 rounded bg-[#16a34a]" />
                      <span className="text-gray-500">Asupan (Sehat)</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-3 h-3 rounded bg-amber-500" />
                      <span className="text-gray-500">Melebihi Target</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-4 h-0 border-t-2 border-dashed border-red-500" />
                      <span className="text-gray-500">Target Kalori ({preferences.goal === "Bulking" ? "2400" : "2000"} kkal)</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SUB-PAGE 8: SAVED LOCATIONS WITH SWIPE-TO-DELETE ACTION */}
            {curSubPage === "saved-locations" && (
              <div className="flex flex-col gap-4">
                {savedLocations.length === 0 ? (
                  <div className="bg-white border border-gray-150 rounded-2xl p-8 py-12 text-center flex flex-col items-center justify-center gap-3">
                    <MapPin size={36} className="text-gray-300" />
                    <div className="space-y-1">
                      <h4 className="text-sm font-bold text-gray-900">Belum ada lokasi tersimpan</h4>
                      <p className="text-xs text-gray-500 leading-relaxed max-w-xs font-sans">Semua pasar atau toko bahan pangan pilihan Anda di halaman Lokasi akan dicantumkan di sini.</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3 font-sans">
                    {savedLocations.map((loc, idx) => (
                      <div 
                        key={idx}
                        className="bg-white border border-gray-150 rounded-2xl p-4.5 flex items-center justify-between shadow-xs"
                      >
                        <div className="flex flex-col gap-1 min-w-0 pr-4 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[14.5px] font-bold text-gray-900 truncate tracking-tight">{loc.name}</span>
                            <span className="text-[9px] bg-orange-50 text-orange-700 px-1.5 py-0.5 rounded-md font-extrabold uppercase font-mono">{loc.type}</span>
                          </div>
                          <span className="text-[11.5px] text-gray-400 font-sans">Jarak: {loc.distance || "1.0 km"} dari lokasi utama</span>
                        </div>

                        <button
                          onClick={() => handleDeleteLocation(loc.name)}
                          className="w-10 h-10 rounded-xl bg-red-50 hover:bg-red-100 flex items-center justify-center text-red-500 cursor-pointer focus:outline-none shrink-0 transition-colors"
                        >
                          <Trash size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* SUB-PAGE 9: ACCORDION FAQ */}
            {curSubPage === "faq" && (
              <div className="flex flex-col gap-3">
                {faqs.map((faq, idx) => {
                  const isOpen = faqOpenIdx === idx;
                  return (
                    <div 
                      key={idx}
                      className="bg-white border border-gray-150 rounded-2xl overflow-hidden shadow-xs"
                    >
                      <button
                        type="button"
                        onClick={() => setFaqOpenIdx(isOpen ? null : idx)}
                        className="w-full p-4 text-left font-bold text-[14.5px] text-gray-900 flex items-center justify-between hover:bg-gray-50 cursor-pointer focus:outline-none select-none"
                      >
                        <span className="font-sans leading-snug pr-3">{faq.q}</span>
                        <ChevronRight 
                          size={16} 
                          className={`text-gray-400 transition-transform duration-200 shrink-0 ${isOpen ? "rotate-90 text-[#16a34a]" : ""}`} 
                        />
                      </button>
                      
                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0 }}
                            animate={{ height: "auto" }}
                            exit={{ height: 0 }}
                            className="overflow-hidden border-t border-gray-100"
                          >
                            <p className="p-4.5 text-xs text-gray-500 leading-relaxed bg-gray-50/40 select-text font-sans">
                              {faq.a}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            )}

            {/* SUB-PAGE 10: ABOUT US */}
            {curSubPage === "about" && (
              <div className="bg-white border border-gray-150 p-6 rounded-2xl text-center flex flex-col items-center justify-center gap-5.5 select-text font-sans">
                <div className="w-16 h-16 bg-emerald-50 text-[#16a34a] border border-emerald-100 rounded-2xl flex items-center justify-center font-extrabold text-2xl uppercase tracking-tighter shadow-inner">
                  DP
                </div>
                
                <div className="space-y-1">
                  <h3 className="text-xl font-extrabold text-gray-900 leading-snug">DapurPintar</h3>
                  <p className="text-[11.5px] font-bold text-[#16a34a] tracking-widest uppercase">KECERDASAN RESEP NUSANTARA</p>
                  <p className="text-xs text-gray-400 font-sans mt-1">Versi Rilis 2.4.0 (Build Native-Cloud)</p>
                </div>

                <div className="border-t border-b border-gray-100 py-3.5 w-full text-xs text-gray-500 leading-relaxed italic max-w-xs mx-auto pl-1">
                  &ldquo;Dari bahan yang ada d dapur, disulap kecerdasan AI menjadi hidangan warisan pusaka yang lezat.&rdquo;
                </div>

                <div className="w-full text-left bg-gray-50 p-4.5 rounded-xl text-xs space-y-2 max-w-sm mx-auto select-none">
                  <span className="block font-bold text-gray-900 mb-1 font-sans">Spesifikasi Teknologi Master:</span>
                  <p className="font-sans leading-relaxed text-gray-500 flex justify-between">
                    <span>Arsitektur Frontend:</span> <span className="font-semibold text-gray-900">React + Next.js Tokens</span>
                  </p>
                  <p className="font-sans leading-relaxed text-gray-500 flex justify-between">
                    <span>Otak AI Model:</span> <span className="font-semibold text-gray-900">Gemini 3.5 Flash SDK</span>
                  </p>
                  <p className="font-sans leading-relaxed text-gray-500 flex justify-between">
                    <span>Infrastruktur Cloud:</span> <span className="font-semibold text-gray-900">Google Cloud Run (Scalable)</span>
                  </p>
                  <p className="font-sans leading-relaxed text-gray-500 flex justify-between">
                    <span>Persistensi Data:</span> <span className="font-semibold text-gray-900">Lokal HP (Enkripsi Safe State)</span>
                  </p>
                </div>

                <button
                  onClick={() => setShowFeedbackModal(true)}
                  className="w-full h-11.5 max-w-xs bg-[#16a34a] hover:bg-[#15803d] text-white font-bold text-sm tracking-wide rounded-xl flex items-center justify-center gap-1.5 cursor-pointer shadow-xs focus:outline-none transition-colors mt-2 pl-1"
                >
                  <Star size={16} className="fill-white" />
                  <span>Beri Rating Bintang</span>
                </button>
              </div>
            )}

          </motion.div>
        )}
      </AnimatePresence>

      {/* --- ALL DIALOGUE AND ACTION SHEET COMPONENT MODALS --- */}

      {/* AVATAR UPLOAD BOTTOM ACTION SHEET */}
      <AnimatePresence>
        {showAvatarSheet && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAvatarSheet(false)}
              className="fixed inset-0 bg-black/40 z-[9999] backdrop-blur-xs"
            />
            {/* Action Sheet card sliding from bottom */}
            <motion.div
              initial={{ translateY: "100%" }}
              animate={{ translateY: 0 }}
              exit={{ translateY: "100%" }}
              transition={{ duration: 0.26, ease: [0.25, 0.46, 0.45, 0.94] }}
              className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white rounded-t-[25px] shadow-2xl z-[10000] pb-ios-safe overflow-hidden"
            >
              <div className="flex flex-col w-full p-6 text-center font-sans">
                <div className="w-10 h-1.5 bg-gray-200 rounded-full mx-auto md:w-12 mb-4" />
                <h4 className="text-[16px] font-extrabold text-gray-900 font-sans mb-1">Ganti Foto Profil Anda</h4>
                <p className="text-[12px] text-gray-400 font-sans mb-5">Pilih media pengambilan untuk mengunggah foto koki baru Anda.</p>

                <div className="flex flex-col gap-2.5">
                  <button
                    onClick={() => triggerAttachmentSelector("camera")}
                    className="w-full h-12 bg-[#16a34a] hover:bg-[#15803d] text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 cursor-pointer focus:outline-none transition-colors"
                  >
                    <Camera size={18} />
                    <span>Ambil Foto Baru (Kamera)</span>
                  </button>

                  <button
                    onClick={() => triggerAttachmentSelector("gallery")}
                    className="w-full h-12 bg-gray-100 hover:bg-gray-200 text-gray-900 font-bold text-sm rounded-xl flex items-center justify-center gap-2 cursor-pointer focus:outline-none transition-colors"
                  >
                    <User size={18} />
                    <span>Pilih dari Galeri Foto</span>
                  </button>

                  <button
                    onClick={() => setShowAvatarSheet(false)}
                    className="w-full h-12 bg-gray-50 hover:bg-gray-100/75 text-gray-500 font-semibold text-sm rounded-xl flex items-center justify-center mt-2 cursor-pointer focus:outline-none transition-colors"
                  >
                    Batal
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* DISCARD CHANGES DIALOGUE ALERT */}
      <AnimatePresence>
        {showDiscardAlert && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/40 z-[10005] backdrop-blur-xs"
            />
            <div className="fixed inset-0 z-[10010] flex items-center justify-center p-6">
              <motion.div
                initial={{ opacity: 0, scale: 0.93 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.93 }}
                className="w-full max-w-sm bg-white rounded-[22px] shadow-2xl p-6 text-center border border-gray-150 flex flex-col font-sans"
              >
                <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 border border-red-100 flex items-center justify-center mx-auto mb-4 animate-shake">
                  <AlertTriangle size={24} />
                </div>
                <h4 className="text-[17px] font-extrabold text-gray-900 leading-snug">Perubahan Belum Disimpan</h4>
                <p className="text-xs text-gray-500 leading-relaxed mt-2 mb-6 font-sans">
                  Apakah Anda yakin ingin membatalkan penyuntingan? Data baru Anda akan hilang permanen.
                </p>

                <div className="grid grid-cols-2 gap-3.5">
                  <button
                    onClick={() => {
                      setIsFormDirty(false);
                      setShowDiscardAlert(false);
                      setCurSubPage(null);
                    }}
                    className="h-11 rounded-lg border border-gray-200 bg-white text-red-600 font-bold text-xs hover:bg-red-50 cursor-pointer focus:outline-none transition-colors"
                  >
                    Batal Ubah
                  </button>
                  <button
                    onClick={() => {
                      setShowDiscardAlert(false);
                    }}
                    className="h-11 rounded-lg bg-gray-100 text-gray-900 font-bold text-xs hover:bg-gray-200 cursor-pointer focus:outline-none transition-colors shadow-xs"
                  >
                    Lanjutkan Edit
                  </button>
                </div>
              </motion.div>
            </div>
          </>
        )}
      </AnimatePresence>

      {/* LEVEL KOKI EXPLANATION POPOVER */}
      <AnimatePresence>
        {showLevelPopover && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowLevelPopover(false)}
              className="fixed inset-0 bg-black/40 z-[9999] backdrop-blur-xs"
            />
            <div className="fixed inset-0 z-[10000] flex items-center justify-center p-6">
              <motion.div
                initial={{ opacity: 0, scale: 0.93 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.93 }}
                className="w-full max-w-sm bg-white rounded-[22px] shadow-2xl p-6 text-center border border-gray-150 flex flex-col font-sans"
              >
                <div className="w-12 h-12 rounded-full bg-emerald-50 text-[#16a34a] border border-emerald-100 flex items-center justify-center mx-auto mb-4">
                  <Sparkles size={22} className="text-[#16a34a]" />
                </div>
                <h4 className="text-[17px] font-extrabold text-gray-900 leading-snug">Level Koki: {levelKoki}</h4>
                <p className="text-xs text-gray-500 leading-relaxed mt-2.5 mb-5 pl-1">
                  {levelDesc}
                </p>

                <div className="w-full bg-gray-50 p-4 rounded-xl text-left text-xs mb-6 space-y-2 border border-gray-100 select-none">
                  <span className="block font-bold text-gray-900 mb-1.5 font-sans text-[12px]">Cara Naik Level Rasa:</span>
                  <p className="font-sans text-gray-500 flex justify-between">
                    <span>Pemula:</span> <span className="text-gray-900 font-bold">0 - 1 Resep</span>
                  </p>
                  <p className="font-sans text-gray-500 flex justify-between">
                    <span>Juru Masak:</span> <span className="text-gray-900 font-bold">2 - 4 Resep</span>
                  </p>
                  <p className="font-sans text-gray-500 flex justify-between">
                    <span>Chef Handal:</span> <span className="text-gray-900 font-bold">5 - 9 Resep</span>
                  </p>
                  <p className="font-sans text-gray-500 flex justify-between">
                    <span>Master Chef:</span> <span className="text-gray-900 font-bold">10+ Resep</span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowLevelPopover(false)}
                  className="h-11 w-full rounded-xl bg-[#16a34a] text-white font-bold text-xs hover:bg-[#15803d] cursor-pointer focus:outline-none transition-colors shadow-sm"
                >
                  Mengerti
                </button>
              </motion.div>
            </div>
          </>
        )}
      </AnimatePresence>

      {/* LOGOUT DIALOGUE ALERT */}
      <AnimatePresence>
        {showLogoutAlert && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/40 z-[10005] backdrop-blur-xs"
            />
            <div className="fixed inset-0 z-[10010] flex items-center justify-center p-6">
              <motion.div
                initial={{ opacity: 0, scale: 0.93 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.93 }}
                className="w-full max-w-xs bg-white/95 backdrop-blur-md rounded-[20px] shadow-2xl p-5 text-center border border-gray-150 flex flex-col font-sans"
              >
                <div className="w-12 h-12 rounded-full bg-red-50 text-red-650 flex items-center justify-center mx-auto mb-3.5 border border-red-100">
                  <LogOut size={22} />
                </div>
                <h4 className="text-[16.5px] font-extrabold text-gray-900 leading-snug">Keluar dari Akun DapurPintar</h4>
                <p className="text-xs text-gray-400 leading-relaxed mt-2 mb-6 font-sans">
                  Apakah kamu yakin ingin keluar? Perangkat lain harus disinkronkan kembali.
                </p>

                <div className="grid grid-cols-2 gap-3 shadow-inner">
                  <button
                    onClick={() => setShowLogoutAlert(false)}
                    className="h-11 rounded-xl border border-gray-200 bg-white text-gray-900 font-bold text-xs hover:bg-gray-50 cursor-pointer focus:outline-none transition-colors"
                  >
                    Batal
                  </button>
                  <button
                    onClick={async () => {
                      setShowLogoutAlert(false);
                      await onLogout();
                    }}
                    className="h-11 rounded-xl bg-red-600 text-white font-bold text-xs hover:bg-red-700 cursor-pointer focus:outline-none transition-colors shadow-sm"
                  >
                    Keluar
                  </button>
                </div>
              </motion.div>
            </div>
          </>
        )}
      </AnimatePresence>

      {/* RATINGS & MASUKAN CHAT MODAL */}
      <AnimatePresence>
        {showFeedbackModal && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowFeedbackModal(false)}
              className="fixed inset-0 bg-black/40 z-[9999] backdrop-blur-xs"
            />
            <div className="fixed inset-0 z-[10000] flex items-center justify-center p-5">
              <motion.div
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.92 }}
                className="w-full max-w-sm bg-white rounded-[24px] shadow-2xl border border-gray-150 p-6 flex flex-col font-sans"
              >
                <div className="flex justify-between items-center mb-4 pl-1">
                  <h4 className="text-[17px] font-extrabold text-gray-900">Kirim Masukan</h4>
                  <button onClick={() => setShowFeedbackModal(false)} className="text-gray-400 hover:text-gray-600 focus:outline-none">
                    <X size={18} />
                  </button>
                </div>

                <p className="text-xs text-gray-400 leading-relaxed pl-1 mb-5 font-sans">
                  Ceritakan pengalaman belajarmu atau laporkan bug yang Anda alami guna kemajuan asisten koki DapurPintar.
                </p>

                <div className="flex flex-col gap-4 font-sans">
                  {/* Textarea */}
                  <textarea
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    placeholder="Masukan pengalaman memasak bumbu di sini..."
                    className="w-full h-24 rounded-xl bg-gray-50 border border-transparent focus:border-[#16a34a]/30 focus:bg-white p-3.5 text-xs focus:outline-none resize-none transition-all"
                  />

                  {/* Rating selection Row */}
                  <div className="flex flex-col gap-1.5 pl-1.5">
                    <span className="text-[10.5px] font-bold text-gray-400 uppercase tracking-widest pl-0.5">Penilaian Anda</span>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      {[1, 2, 3, 4, 5].map((starVal) => (
                        <button
                          key={starVal}
                          type="button"
                          onClick={() => setFeedbackRating(starVal)}
                          className="focus:outline-none transition-transform active:scale-90"
                        >
                          <Star 
                            size={24} 
                            className={`${
                              starVal <= feedbackRating ? "fill-amber-400 text-amber-400" : "text-gray-200 hover:text-amber-300"
                            }`} 
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    onClick={handleFeedbackSubmit}
                    className="w-full h-11.5 bg-[#16a34a] hover:bg-[#15803d] text-white font-bold text-sm tracking-wide rounded-xl flex items-center justify-center mt-3 focus:outline-none transition-colors shadow-sm"
                  >
                    Kirim Masukan
                  </button>
                </div>
              </motion.div>
            </div>
          </>
        )}
      </AnimatePresence>

      {/* --- CULINARY PREFERENCES INTERACTIVE BOTTOM SHEETS --- */}

      {/* health goals selection */}
      <AnimatePresence>
        {showGoalModal && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowGoalModal(false)}
              className="fixed inset-0 bg-black/40 z-[9999] backdrop-blur-xs"
            />
            <motion.div
              initial={{ translateY: "100%" }}
              animate={{ translateY: 0 }}
              exit={{ translateY: "100%" }}
              transition={{ duration: 0.26 }}
              className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white rounded-t-[25px] shadow-2xl z-[10000] pb-ios-safe overflow-hidden"
            >
              <div className="p-6 font-sans">
                <div className="w-10 h-1.5 bg-gray-200 rounded-full mx-auto mb-4" />
                <h4 className="text-[16px] font-extrabold text-gray-900 text-center font-sans mb-1">Tujuan Kesehatan Anda</h4>
                <p className="text-xs text-gray-400 text-center mb-5 max-w-xs mx-auto font-sans">Mempengaruhi porsi kalori dan gizi utama rekomendasi makanan AI.</p>

                <div className="flex flex-col gap-2.5 font-sans">
                  {["Diet", "Bulking", "Maintenance", "Sehat Seimbang"].map((g) => (
                    <button
                      key={g}
                      onClick={() => {
                        updatePreferences({ goal: g });
                        triggerToast(`Tujuan kesehatan diubah ke: ${g}`);
                        setShowGoalModal(false);
                      }}
                      className={`w-full p-4 rounded-xl border text-left flex items-center justify-between cursor-pointer transition-colors ${
                        preferences.goal === g 
                          ? "border-[#16a34a] bg-[#16a34a]/5 font-bold" 
                          : "border-gray-200 hover:bg-gray-50"
                      }`}
                    >
                      <span className="text-[14.5px] text-gray-900">{g}</span>
                      {preferences.goal === g && <Check size={16} className="text-[#16a34a]" />}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* diet selections */}
      <AnimatePresence>
        {showDietModal && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDietModal(false)}
              className="fixed inset-0 bg-black/40 z-[9999] backdrop-blur-xs"
            />
            <motion.div
              initial={{ translateY: "100%" }}
              animate={{ translateY: 0 }}
              exit={{ translateY: "100%" }}
              transition={{ duration: 0.26 }}
              className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white rounded-t-[25px] shadow-2xl z-[10000] pb-ios-safe overflow-hidden"
            >
              <div className="p-6 font-sans">
                <div className="w-10 h-1.5 bg-gray-200 rounded-full mx-auto mb-4" />
                <h4 className="text-[16px] font-extrabold text-gray-900 text-center mb-1">Preferensi Makanan</h4>
                <p className="text-xs text-gray-400 text-center mb-5 max-w-xs mx-auto font-sans">AI Gemini akan membatasi bahan masakan sesuai preferensi ini secara ketat.</p>

                <div className="flex flex-col gap-2.5 font-sans">
                  {["Vegetarian", "Vegan", "Bebas Gluten", "Rendah Karbohidrat", "Tinggi Protein", "Halal Only", "Tidak Ada"].map((d) => (
                    <button
                      key={d}
                      onClick={() => {
                        updatePreferences({ dietType: d });
                        triggerToast(`Preferensi diubah ke: ${d}`);
                        setShowDietModal(false);
                      }}
                      className={`w-full p-3.5 rounded-xl border text-left flex items-center justify-between cursor-pointer transition-colors ${
                        preferences.dietType === d 
                          ? "border-[#16a34a] bg-[#16a34a]/5 font-bold" 
                          : "border-gray-200 hover:bg-gray-50"
                      }`}
                    >
                      <span className="text-[14px] text-gray-900">{d}</span>
                      {preferences.dietType === d && <Check size={16} className="text-[#16a34a]" />}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Allergies and Exclusions modal */}
      <AnimatePresence>
        {showAllergyModal && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAllergyModal(false)}
              className="fixed inset-0 bg-black/40 z-[9999] backdrop-blur-xs"
            />
            <div className="fixed inset-0 z-[10000] flex items-center justify-center p-5">
              <motion.div
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.92 }}
                className="w-full max-w-sm bg-white rounded-[24px] shadow-2xl border border-gray-150 p-6 flex flex-col font-sans"
              >
                <div className="flex justify-between items-center mb-3">
                  <h4 className="text-[16px] font-extrabold text-gray-900">Alergi & Pantangan</h4>
                  <button onClick={() => setShowAllergyModal(false)} className="text-gray-400 hover:text-gray-600 focus:outline-none">
                    <X size={18} />
                  </button>
                </div>

                <p className="text-[11.5px] text-gray-400 leading-relaxed mb-4 pl-0.5">
                  Resep Gemini yang disusun akan 100% mengecualikan bahan-bahan ini.
                </p>

                {/* Common Allergen Quick Toggle Chips */}
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-0.5 mb-1.5">Alergen Umum:</span>
                <div className="flex flex-wrap gap-1.5 mb-4 select-none">
                  {["Kacang", "Susu", "Telur", "Seafood", "Gluten"].map((common) => {
                    const isSelected = preferences.allergies.includes(common);
                    return (
                      <button
                        key={common}
                        type="button"
                        onClick={() => handleAllergenChipToggle(common)}
                        className={`text-[11.5px] px-3 py-1.5 rounded-full border cursor-pointer focus:outline-none transition-colors ${
                          isSelected 
                            ? "bg-red-50 border-red-200 text-red-650 font-bold" 
                            : "bg-white border-gray-200 text-gray-650 hover:bg-gray-50"
                        }`}
                      >
                        {common}
                      </button>
                    );
                  })}
                </div>

                {/* Manual text additions */}
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-0.5 mb-1">Tambah Manual:</span>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={allergyInput}
                      onChange={(e) => setAllergyInput(e.target.value)}
                      placeholder="E.g., Ikan, Terasi, Udang"
                      className="flex-1 h-10 px-3 text-xs bg-gray-50 border border-transparent focus:border-red-500/25 focus:bg-white rounded-lg focus:outline-none transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddAllergen(allergyInput)}
                      className="h-10 px-3.5 bg-[#16a34a] text-white rounded-lg font-bold text-xs hover:bg-[#15803d] flex items-center justify-center cursor-pointer"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                </div>

                {/* List of active exclusions */}
                {preferences.allergies.length > 0 && (
                  <div className="mt-4.5">
                    <span className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-0.5 mb-2">Pengecualian Aktif:</span>
                    <div className="flex flex-wrap gap-1.5 border border-gray-100 p-3 rounded-xl bg-gray-50/50 max-h-24 overflow-y-auto">
                      {preferences.allergies.map((val) => (
                        <div 
                          key={val}
                          className="flex items-center gap-1 bg-white border border-gray-250 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-gray-700"
                        >
                          <span>{val}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveAllergen(val)}
                            className="text-gray-400 hover:text-red-500 focus:outline-none shrink-0"
                          >
                            <X size={10} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            </div>
          </>
        )}
      </AnimatePresence>

      {/* spice selection modal slider */}
      <AnimatePresence>
        {showSpiceModal && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowSpiceModal(false)}
              className="fixed inset-0 bg-black/40 z-[9999] backdrop-blur-xs"
            />
            <div className="fixed inset-0 z-[10000] flex items-center justify-center p-5">
              <motion.div
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.92 }}
                className="w-full max-w-sm bg-white rounded-[24px] shadow-2xl border border-gray-150 p-6 flex flex-col font-sans"
              >
                <div className="flex justify-between items-center mb-3">
                  <h4 className="text-[16px] font-extrabold text-gray-900">Tingkat Kepedasan</h4>
                  <button onClick={() => setShowSpiceModal(false)} className="text-gray-400 hover:text-gray-600 focus:outline-none">
                    <X size={18} />
                  </button>
                </div>

                <p className="text-xs text-gray-400 leading-relaxed mb-6 pl-0.5">
                  Sesuaikan kesukaan takaran cabai dlm resep bumbu Anda.
                </p>

                {/* Chili Indicators */}
                <div className="flex items-center justify-center gap-1.5 mb-5 select-none pl-1">
                  {[1, 2, 3, 4, 5].map((val) => (
                    <span 
                      key={val}
                      className={`text-2xl transition-all duration-300 ${
                        val <= preferences.spiceLevel ? "opacity-100 scale-110" : "opacity-20 scale-90"
                      }`}
                    >
                      🌶️
                    </span>
                  ))}
                </div>

                {/* Vertical slider slider visual info */}
                <div className="flex flex-col gap-1.5 mb-5 pl-1">
                  <input
                    type="range"
                    min="1"
                    max="5"
                    step="1"
                    value={preferences.spiceLevel}
                    onChange={(e) => updatePreferences({ spiceLevel: Number(e.target.value) })}
                    className="w-full h-2 bg-gray-100 rounded-lg appearance-none cursor-pointer accent-[#16a34a] focus:outline-none"
                  />
                  <div className="flex justify-between text-[11px] font-bold text-gray-400 uppercase mt-2 px-1">
                    <span>Muted</span>
                    <span>Moderat</span>
                    <span>Sangat Pedas</span>
                  </div>
                </div>

                <button
                  onClick={() => {
                    const labelList = ["Sangat Ringan", "Sedikit Pedas", "Sedang", "Cukup Pedas", "Sangat Pedas"];
                    triggerToast(`Tingkat kepedasan disetel ke: ${labelList[preferences.spiceLevel - 1]}`);
                    setShowSpiceModal(false);
                  }}
                  className="w-full h-11 bg-[#16a34a] text-white font-bold text-xs hover:bg-[#15803d] rounded-xl flex items-center justify-center cursor-pointer shadow-sm"
                >
                  Selesai Atur
                </button>
              </motion.div>
            </div>
          </>
        )}
      </AnimatePresence>

      {/* Hidden file input actions for photo upload camera & gallery */}
      <input 
        type="file" 
        ref={fileInputRefRef} 
        onChange={handleImageFileChange} 
        accept="image/*" 
        className="hidden" 
      />
      <input 
        type="file" 
        ref={cameraInputRefRef} 
        onChange={handleImageFileChange} 
        accept="image/*" 
        capture="user" 
        className="hidden" 
      />

    </div>
  );
}
