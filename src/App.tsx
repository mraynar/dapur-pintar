import React, { useState, useEffect, useRef } from "react";
import { 
  ChefHat, 
  Flame, 
  Clock, 
  Sparkles, 
  BookOpen, 
  UtensilsCrossed, 
  AlertTriangle, 
  Bookmark, 
  MapPin, 
  User, 
  Search, 
  Compass, 
  Grid, 
  Heart, 
  LogIn, 
  LogOut, 
  CheckCircle,
  CheckCircle2,
  HelpCircle,
  TrendingUp,
  Globe,
  Settings,
  ChevronRight,
  ChevronLeft,
  Loader2,
  Store,
  ShoppingCart,
  Calendar,
  Camera,
  Plus,
  ShoppingBag,
  Star
} from "lucide-react";
import IngredientInput from "./components/IngredientInput";
import RecipeCard from "./components/RecipeCard";
import RecipeDetail from "./components/RecipeDetail";
import ProgramPage from "./components/ProgramPage";
import LandingPage from "./components/LandingPage";
import LoginPage from "./components/LoginPage";
import RegisterPage from "./components/RegisterPage";
import LocationMap from "./components/LocationMap";
import RedesignedProfile from "./components/RedesignedProfile";
import CameraModal from "./components/CameraModal";
import { TempatMakanTab } from "./components/TempatMakanTab";
import { BeliBahanTab } from "./components/BeliBahanTab";
import { MakananDaerahTab } from "./components/MakananDaerahTab";
import { Recipe } from "./types";
import { motion, AnimatePresence } from "motion/react";
import { 
  auth, 
  db, 
  isFirebaseConfigured, 
  getLocalSavedRecipes,
  deleteLocalRecipe,
  handleFirestoreError,
  OperationType
} from "./lib/firebase";
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut } from "firebase/auth";
import { collection, getDocs, doc, getDoc, deleteDoc, setDoc } from "firebase/firestore";

type TabType = "home" | "recipes" | "program" | "location" | "profile";

function RegionalDishCard({ dish }: { dish: any }) {
  const [photoUrl, setPhotoUrl] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const fetchDishImg = async () => {
      try {
        const query = dish.unsplashQuery || dish.name;
        const res = await fetch(`/api/recipe-image?query=${encodeURIComponent(query)}`);
        if (res.ok && active) {
          const data = await res.json();
          if (data.url) {
            setPhotoUrl(data.url);
          }
        }
      } catch (err) {
        console.error("Failed to load regional dish image:", err);
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchDishImg();
    return () => { active = false; };
  }, [dish]);

  return (
    <div className="bg-white border border-[#E5E5EA] rounded-3xl overflow-hidden shadow-xs flex flex-col hover:shadow-sm transition-all select-text">
      <div className="relative aspect-video w-full bg-gray-50 overflow-hidden">
        {loading ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-[11px] font-bold text-gray-400 font-sans tracking-wide">MEMUAT GAMBAR...</span>
          </div>
        ) : photoUrl ? (
          <img 
            src={photoUrl} 
            alt={dish.name} 
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
            <span className="text-xs text-gray-400">Tidak ada gambar</span>
          </div>
        )}
        <div className="absolute bottom-3 left-3 bg-black/60 backdrop-blur-md px-3 py-1 rounded-xl text-[10px] font-extrabold text-white uppercase tracking-wider">
          {dish.localName || "Citarasa Khas"}
        </div>
      </div>
      
      <div className="p-4 flex flex-col gap-3">
        <div>
          <h4 className="text-[17px] font-extrabold text-[#1C1C1E] font-sans tracking-tight">{dish.name}</h4>
          <p className="text-xs text-[#6D6D72] leading-relaxed mt-1 font-sans">{dish.description}</p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {dish.keyIngredients?.map((ing: string, i: number) => (
            <span key={i} className="text-[10px] bg-[#F2F2F7] text-[#555] font-bold px-2 py-0.5 rounded-full">
              {ing}
            </span>
          ))}
        </div>

        <div className="border-t border-[#F2F2F7] pt-2.5 space-y-1 text-xs">
          <p className="text-gray-700">
            <span className="font-extrabold text-[#1C1C1E]">Rekomendasi Cari:</span> {dish.whereToFind}
          </p>
          <p className="text-[#AEAEB2] leading-relaxed text-[11px]">
            <strong className="text-gray-500 font-sans uppercase text-[9px] tracking-wider block mb-0.5">Fakta Budaya & Sejarah</strong> {dish.culturalFact}
          </p>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabType>("home");
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);

  // Revision 4, Fix A — Automatic Scroll Restoration on navigation
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as any });
  }, [activeTab, selectedRecipe]);

  useEffect(() => {
    fetch("/api/maps-key")
      .then((r) => r.json())
      .then((data) => setMapsApiKey(data.key || ""))
      .catch((err) => console.error("Could not load Google Maps API key:", err));
  }, []);
  
  // Recipes pantry matches
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Categories Selection chips
  const [selectedCategory, setSelectedCategory] = useState("Semua");
  const categories = ["Semua", "Sarapan", "Lauk Pauk", "Makan Malam", "Tradisional", "Sehat"];

  // Auth States
  const [user, setUser] = useState<any>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [authView, setAuthView] = useState<"landing" | "login" | "register">("landing");

  // Global ingredients search state (Revision 6)
  const [ingredients, setIngredients] = useState<string[]>([]);

  // Photo Ingredients Upload States (Revision 5)
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [photoProgressText, setPhotoProgressText] = useState("");
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [showPhotoConfidenceWarning, setShowPhotoConfidenceWarning] = useState(false);
  const [uploadedPhotos, setUploadedPhotos] = useState<{ id: string; src: string; count: number }[]>([]);
  const [showPhotoSourcePicker, setShowPhotoSourcePicker] = useState(false);

  const [showLiveCamera, setShowLiveCamera] = useState(false);

  const cameraInputRef = React.useRef<HTMLInputElement>(null);
  const galleryInputRef = React.useRef<HTMLInputElement>(null);

  const fileToBase64 = (file: File): Promise<{ base64: string, mediaType: string }> => {
    return new Promise((resolve, reject) => {
      if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
        reject(new Error('Format file tidak didukung. Gunakan JPG, PNG, atau WEBP.'));
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        reject(new Error('Ukuran file terlalu besar. Maksimal 10MB.'));
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        const fullDataURL = e.target?.result as string;
        const base64String = fullDataURL.split(',')[1];
        const cleanBase64 = base64String.replace(/\s/g, '');
        resolve({ base64: cleanBase64, mediaType: file.type });
      };
      reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
      reader.readAsDataURL(file);
    });
  };

  const executeIngredientsAnalysis = async (fileOrBase64: File | string, mimeType?: string, dataUrl?: string) => {
    setPhotoError(null);
    setIsUploadingPhoto(true);
    setShowPhotoConfidenceWarning(false);

    // Multi-stage visual caption progression (Revision 5, Requirement 1)
    setPhotoProgressText("Mempersiapkan gambar...");
    const t1 = setTimeout(() => setPhotoProgressText("Mengunggah gambar..."), 1200);
    const t2 = setTimeout(() => setPhotoProgressText("Menganalisis bahan dengan AI..."), 2600);
    const t3 = setTimeout(() => setPhotoProgressText("Hampir selesai..."), 4500);

    try {
      let base64 = "";
      let mediaType = "image/jpeg";
      let displayUrl = "";

      if (fileOrBase64 instanceof File) {
        const result = await fileToBase64(fileOrBase64);
        base64 = result.base64;
        mediaType = result.mediaType;
        displayUrl = URL.createObjectURL(fileOrBase64);
      } else {
        base64 = fileOrBase64.replace(/\s/g, '');
        mediaType = mimeType || "image/jpeg";
        displayUrl = dataUrl || `data:${mediaType};base64,${base64}`;
      }

      // Build the API request body to our secure server endpoint
      const response = await fetch("/api/extract-ingredients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image: base64,
          mimeType: mediaType
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('API Error:', errorData);
        throw new Error(errorData.error || `API error ${response.status}`);
      }

      const data = await response.json();
      const detected: string[] = data.ingredients || [];

      if (detected.length === 0) {
        setPhotoError('Tidak ada bahan masakan terdeteksi. Coba foto dari sudut yang lebih jelas.');
        setShowPhotoConfidenceWarning(true);
        return;
      }

      const newIngredients = detected.filter(
        (ing: any) => typeof ing === 'string' && ing.trim().length > 0
      );

      setIngredients(prev => {
        const merged = [...prev];
        newIngredients.forEach(item => {
          const cleanItem = item.trim();
          if (cleanItem && !merged.some(m => m.toLowerCase() === cleanItem.toLowerCase())) {
            merged.push(cleanItem);
          }
        });
        return merged;
      });

      if (newIngredients.length < 2) {
        setShowPhotoConfidenceWarning(true);
      }

      // Generate offline preview thumbnail list
      setUploadedPhotos(prev => [
        ...prev,
        {
          id: `photo-${Date.now()}`,
          src: displayUrl,
          count: newIngredients.length
        }
      ]);

    } catch (error: any) {
      console.error('Image analysis error:', error);
      setPhotoError(error.message || 'Gagal menganalisis gambar. Coba lagi.');
    } finally {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      setIsUploadingPhoto(false);
      setPhotoProgressText("");
    }
  };

  const handlePhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await executeIngredientsAnalysis(file);
    e.target.value = "";
  };

  // Bookmarked recipes
  const [savedRecipes, setSavedRecipes] = useState<any[]>([]);
  const [savedLoading, setSavedLoading] = useState(false);

  // Geolocation & regional menu
  const [location, setLocation] = useState<{
    lat: number;
    lng: number;
    cityName: string;
    timestamp: number;
    label?: string;
  } | null>(() => {
    try {
      const saved = localStorage.getItem("dapurPintar_location");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [coord, setCoord] = useState<{ lat: number; lng: number } | null>(null);
  const detectedCoordsRef = useRef<{ lat: number; lng: number } | null>(null);
  const [geoState, setGeoState] = useState<"idle" | "getting" | "loaded" | "denied">(() => {
    try {
      const raw = localStorage.getItem("dapurPintar_location");
      if (raw) {
        const loc = JSON.parse(raw);
        if (loc?.lat && loc?.lng) return "loaded";
      }
    } catch {}
    return "idle";
  });
  const [regionalRegion, setRegionalRegion] = useState<string>("");
  const [regionalRecipes, setRegionalRecipes] = useState<Recipe[]>([]);
  const [regionalLoading, setRegionalLoading] = useState(false);
  const [regionalError, setRegionalError] = useState<string | null>(null);

  // New Location sub-tabs / places states
  const [locationMode, setLocationMode] = useState<"eating" | "ingredients" | "regional">("eating");
  const [traditionalMarkets, setTraditionalMarkets] = useState<any[]>([]);
  const [modernMarkets, setModernMarkets] = useState<any[]>([]);
  const [placesLoading, setPlacesLoading] = useState(false);
  const [placesError, setPlacesError] = useState<string | null>(null);

  // Rededicated Google Maps + 3-Tab States (Revision 2 & 3)
  const [mapsApiKey, setMapsApiKey] = useState<string>("");
  const [addressLabel, setAddressLabel] = useState<string>(() => {
    try {
      const raw = localStorage.getItem("dapurPintar_location");
      if (raw) {
        const loc = JSON.parse(raw);
        return loc?.label || "";
      }
    } catch {}
    return "";
  });
  const [addressDistrict, setAddressDistrict] = useState<string>(() => {
    try {
      const raw = localStorage.getItem("dapurPintar_location");
      if (raw) {
        const loc = JSON.parse(raw);
        return loc?.district || "";
      }
    } catch {}
    return "";
  });
  const [addressKelurahan, setAddressKelurahan] = useState<string>(() => {
    try {
      const raw = localStorage.getItem("dapurPintar_location");
      if (raw) {
        const loc = JSON.parse(raw);
        return loc?.kelurahan || "";
      }
    } catch {}
    return "";
  });
  const [addressCity, setAddressCity] = useState<string>("");
  const [addressProvince, setAddressProvince] = useState<string>("");
  const [placesRestaurants, setPlacesRestaurants] = useState<any[]>([]);
  const [restaurantsLoading, setRestaurantsLoading] = useState<boolean>(false);
  const [restaurantFilter, setRestaurantFilter] = useState<string>("Semua");
  const [groceryFilter, setGroceryFilter] = useState<string>("Semua");
  const [regionalFoodData, setRegionalFoodData] = useState<any>(null);
  const [regionalFoodLoading, setRegionalFoodLoading] = useState<boolean>(false);
  const [isMapSelectionActive, setIsMapSelectionActive] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem("dapurPintar_location");
      if (raw) {
        const loc = JSON.parse(raw);
        if (loc?.lat && loc?.lng) return false;
      }
    } catch {}
    return true;
  });
  const [mapsSearchQuery, setMapsSearchQuery] = useState<string>("");
  const [mapsAutocompletePredictions, setMapsAutocompletePredictions] = useState<any[]>([]);
  const [isAutocompleteLoading, setIsAutocompleteLoading] = useState<boolean>(false);

  // Revision 8 State
  const [showProductScanner, setShowProductScanner] = useState(false);

  // Revision 4 - Profile loading, stats, and subpage selections
  const [profileDoc, setProfileDoc] = useState<{
    displayName?: string;
    email?: string;
    photoURL?: string;
    cookingLevel?: string;
    bio?: string;
    createdAt?: any;
  } | null>(null);
  const [isProfileDocLoading, setIsProfileDocLoading] = useState<boolean>(false);
  const [favoritesCount, setFavoritesCount] = useState<number>(0);
  const [recipeHistoryCount, setRecipeHistoryCount] = useState<number>(0);
  const [showCookingLevelSelector, setShowCookingLevelSelector] = useState<boolean>(false);
  const [profileSubPage, setProfileSubPage] = useState<string | null>(null);
  const [isSavingProfileData, setIsSavingProfileData] = useState<boolean>(false);
  const [editDisplayValue, setEditDisplayValue] = useState<string>("");
  const [editBioValue, setEditBioValue] = useState<string>("");
  const [isProfileFormDirty, setIsProfileFormDirty] = useState<boolean>(false);
  const [showUnsavedWarning, setShowUnsavedWarning] = useState<boolean>(false);
  const [pendingBackAction, setPendingBackAction] = useState<any>(null);

  // FAQ Expand state
  const [faqExpandedIndex, setFaqExpandedIndex] = useState<number | null>(null);

  // Password Update states
  const [newPasswordValue, setNewPasswordValue] = useState<string>("");
  const [confirmPasswordValue, setConfirmPasswordValue] = useState<string>("");
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState<string | null>(null);

  const [dietMode, setDietMode] = useState<string>("Rendah Kalori");
  const [sensitivityMode, setSensitivityMode] = useState<string>("Bebas Gluten");
  const [isScanningProduct, setIsScanningProduct] = useState(false);
  const [scanProductImage, setScanProductImage] = useState<string | null>(null);
  const [scanProductResult, setScanProductResult] = useState<any>(null);
  const [scanProductError, setScanProductError] = useState<string | null>(null);

  const productCameraInputRef = React.useRef<HTMLInputElement>(null);
  const productGalleryInputRef = React.useRef<HTMLInputElement>(null);

  const handleProductImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setScanProductError("Ukuran file terlalu besar. Maksimal adalah 10 MB.");
      return;
    }

    if (file.type !== "image/jpeg" && file.type !== "image/png" && file.type !== "image/jpg") {
      setScanProductError("Format file tidak didukung. Harap unggah gambar JPG, JPEG, atau PNG.");
      return;
    }

    setScanProductError(null);
    setIsScanningProduct(true);
    setScanProductResult(null);

    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        try {
          const base64Clean = reader.result?.toString().split(",")[1];
          if (!base64Clean) throw new Error("Gagal membaca file gambar.");
          setScanProductImage(reader.result?.toString() || null);

          const response = await fetch("/api/scan-product", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              image: base64Clean,
              mimeType: file.type
            })
          });

          if (!response.ok) {
            const errData = await response.json();
            throw new Error(errData.error || "Gagal menghubungi asisten pemindaian.");
          }

          const data = await response.json();
          setScanProductResult(data);
        } catch (error: any) {
          console.error(error);
          setScanProductError(error.message || "Gagal menganalisis produk.");
        } finally {
          setIsScanningProduct(false);
        }
      };
      reader.readAsDataURL(file);
    } catch (err: any) {
      console.error(err);
      setScanProductError("Gagal membaca file gambar.");
      setIsScanningProduct(false);
    }

    e.target.value = "";
  };

  const addScanProductToCalorieLog = (scanResult: any) => {
    if (!scanResult) return;
    
    const calorieItem = scanResult.indikatorKandungan?.find((item: any) => 
      item.nutrisi.toLowerCase().includes("kalori") || 
      item.nutrisi.toLowerCase().includes("energi")
    );
    
    let extractedCalories = 150;
    if (calorieItem) {
      const matched = calorieItem.jumlah.match(/\d+/);
      if (matched) {
        extractedCalories = Number(matched[0]);
      }
    }

    try {
      const existingStr = localStorage.getItem("dapurpintar_calorie_logs") || "[]";
      const existing = JSON.parse(existingStr);
      existing.push({
        id: `scanprod-${Date.now()}`,
        name: `[Scan] ${scanResult.namaProduk}`,
        calories: extractedCalories
      });
      localStorage.setItem("dapurpintar_calorie_logs", JSON.stringify(existing));
      alert(`Berhasil menambahkan ${extractedCalories} kkal ke Program harian!`);
      setShowProductScanner(false);
    } catch (e) {
      console.error(e);
      alert("Gagal menambahkan kalori ke Program harian.");
    }
  };

  // Monitor Auth sessions
  useEffect(() => {
    setIsAuthLoading(true);
    let unsubscribe = () => {};

    if (auth) {
      unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
        setUser(firebaseUser);
        setIsAuthLoading(false);
      });
    } else {
      // Simulate slow load check for offline mock auth
      const timer = setTimeout(() => {
        const savedMock = localStorage.getItem("dapurpintar_mock_user");
        if (savedMock) {
          setUser(JSON.parse(savedMock));
        }
        setIsAuthLoading(false);
      }, 500);
      return () => clearTimeout(timer);
    }

    return () => unsubscribe();
  }, []);

  // Sync saved recipes when viewing dynamic Bookmarks Tab or user changes
  useEffect(() => {
    const loadSaved = async () => {
      setSavedLoading(true);
      if (user && db) {
        const path = `users/${user.uid}/savedRecipes`;
        try {
          // Read saved recipes from Firestore users/{userId}/savedRecipes
          const colRef = collection(db, "users", user.uid, "savedRecipes");
          const snap = await getDocs(colRef);
          const list: any[] = [];
          snap.forEach((document) => {
            list.push({ id: document.id, ...document.data() });
          });
          setSavedRecipes(list);
        } catch (e) {
          console.error("Error reading saved recipes:", e);
          handleFirestoreError(e, OperationType.GET, path);
        }
      } else {
        // Read fallback local saved recipes
        setSavedRecipes(getLocalSavedRecipes());
      }
      setSavedLoading(false);
    };

    if (activeTab === "recipes" || activeTab === "profile" || user) {
      loadSaved();
    }
  }, [activeTab, user]);

  const handleUnfavorite = async (recipeId: string) => {
    // Optimistic UI update
    setSavedRecipes(prev => prev.filter(r => r.id !== recipeId));
    
    if (user && db) {
      try {
        const docRef = doc(db, "users", user.uid, "savedRecipes", recipeId);
        await deleteDoc(docRef);
      } catch (err) {
        console.error("Failed to unfavorite from Firestore:", err);
      }
    } else {
      deleteLocalRecipe(recipeId);
    }
  };

  // Revision 4 - Load user profile parameters and real counts of Favorites vs history from Firestore / Local Fallback
  useEffect(() => {
    const fetchProfileState = async () => {
      if (!user) {
        setProfileDoc(null);
        setFavoritesCount(0);
        setRecipeHistoryCount(0);
        return;
      }
      setIsProfileDocLoading(true);

      if (db && isFirebaseConfigured) {
        try {
          const userDocRef = doc(db, "users", user.uid);
          const userSnap = await getDoc(userDocRef);
          
          let pData: any;
          if (!userSnap.exists()) {
            pData = {
              displayName: user.displayName || 'Pengguna DapurPintar',
              email: user.email || '',
              photoURL: user.photoURL || null,
              cookingLevel: 'pemula',
              bio: '',
              createdAt: new Date()
            };
            await setDoc(userDocRef, pData);
          } else {
            pData = userSnap.data();
            if (!pData.displayName) {
              pData.displayName = user.displayName || 'Pengguna DapurPintar';
              pData.photoURL = user.photoURL || null;
              await setDoc(userDocRef, { displayName: pData.displayName, photoURL: pData.photoURL }, { merge: true });
            }
          }
          setProfileDoc(pData);

          const favoritesCol = collection(db, "users", user.uid, "favorites");
          const favoritesSnap = await getDocs(favoritesCol);
          let favsSize = favoritesSnap.size;

          if (favsSize === 0) {
            const savedCol = collection(db, "users", user.uid, "savedRecipes");
            const savedSnap = await getDocs(savedCol);
            favsSize = savedSnap.size;
          }
          setFavoritesCount(favsSize);

          const historyCol = collection(db, "users", user.uid, "recipeHistory");
          const historySnap = await getDocs(historyCol);
          setRecipeHistoryCount(historySnap.size);

        } catch (err) {
          console.error("Error loading user profile from Firestore:", err);
        } finally {
          setIsProfileDocLoading(false);
        }
      } else {
        try {
          const localProfileKey = `dapurpintar_profile_${user.uid}`;
          const savedLocal = localStorage.getItem(localProfileKey);
          let pData: any;
          if (savedLocal) {
            pData = JSON.parse(savedLocal);
          } else {
            pData = {
              displayName: user.displayName || 'Pengguna DapurPintar',
              email: user.email || '',
              photoURL: user.photoURL || null,
              cookingLevel: 'pemula',
              bio: '',
              createdAt: new Date().toISOString()
            };
            localStorage.setItem(localProfileKey, JSON.stringify(pData));
          }
          setProfileDoc(pData);

          const localSaved = getLocalSavedRecipes();
          setFavoritesCount(localSaved.length);

          const localHistory = JSON.parse(localStorage.getItem(`dapurpintar_history_${user.uid}`) || "[]");
          setRecipeHistoryCount(localHistory.length);
        } catch (err) {
          console.error("Local fallback storage error:", err);
        } finally {
          setIsProfileDocLoading(false);
        }
      }
    };

    if (activeTab === "profile" && user) {
      fetchProfileState();
    }
  }, [activeTab, user]);

  useEffect(() => {
    if (profileDoc) {
      setEditDisplayValue(profileDoc.displayName || user?.displayName || "");
      setEditBioValue(profileDoc.bio || "");
    }
  }, [profileDoc]);

  const handleUpdateCookingLevel = async (level: string) => {
    if (!user) return;
    
    setProfileDoc(prev => prev ? { ...prev, cookingLevel: level } : null);

    if (db && isFirebaseConfigured) {
      try {
        const userDocRef = doc(db, "users", user.uid);
        await setDoc(userDocRef, { cookingLevel: level }, { merge: true });
      } catch (err) {
        console.error("Failed to update cooking level in Firestore:", err);
      }
    } else {
      const localProfileKey = `dapurpintar_profile_${user.uid}`;
      const savedLocal = localStorage.getItem(localProfileKey);
      if (savedLocal) {
        const parsed = JSON.parse(savedLocal);
        parsed.cookingLevel = level;
        localStorage.setItem(localProfileKey, JSON.stringify(parsed));
      }
    }
  };

  const handleSaveProfileData = async () => {
    if (!user) return;
    setIsSavingProfileData(true);
    
    const updatedData = {
      ...profileDoc,
      displayName: editDisplayValue,
      bio: editBioValue
    };
    setProfileDoc(updatedData);
    setIsProfileFormDirty(false);

    if (db && isFirebaseConfigured) {
      try {
        const userDocRef = doc(db, "users", user.uid);
        await setDoc(userDocRef, { displayName: editDisplayValue, bio: editBioValue }, { merge: true });
      } catch (err) {
        console.error("Failed to update profile to Firestore:", err);
      } finally {
        setIsSavingProfileData(false);
        setProfileSubPage(null);
      }
    } else {
      setTimeout(() => {
        const localProfileKey = `dapurpintar_profile_${user.uid}`;
        const saved = localStorage.getItem(localProfileKey);
        if (saved) {
          const parsed = JSON.parse(saved);
          parsed.displayName = editDisplayValue;
          parsed.bio = editBioValue;
          localStorage.setItem(localProfileKey, JSON.stringify(parsed));
        }
        setIsSavingProfileData(false);
        setProfileSubPage(null);
      }, 500);
    }
  };

  const handleChangePassword = async () => {
    setPwError(null);
    setPwSuccess(null);
    if (!newPasswordValue || newPasswordValue.length < 6) {
      setPwError("Kata sandi harus terdiri dari minimal 6 karakter.");
      return;
    }
    if (newPasswordValue !== confirmPasswordValue) {
      setPwError("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    if (auth && isFirebaseConfigured) {
      try {
        const currentUserObj = auth.currentUser;
        if (currentUserObj) {
          const { updatePassword: fbUpdatePassword } = await import("firebase/auth");
          await fbUpdatePassword(currentUserObj, newPasswordValue);
          setPwSuccess("Kata sandi berhasil diperbarui!");
          setIsProfileFormDirty(false);
          setNewPasswordValue("");
          setConfirmPasswordValue("");
          setTimeout(() => {
            setProfileSubPage(null);
            setPwSuccess(null);
          }, 1500);
        }
      } catch (err: any) {
        console.error("Failed to update password:", err);
        setPwError(err.message || "Gagal memperbarui kata sandi. Silakan coba masuk kembali.");
      }
    } else {
      setTimeout(() => {
        try {
          const rawUsers = localStorage.getItem("dapurpintar_users") || "[]";
          const users = JSON.parse(rawUsers);
          const uIdx = users.findIndex((u: any) => u.email === user.email);
          if (uIdx !== -1) {
            users[uIdx].password = newPasswordValue;
            localStorage.setItem("dapurpintar_users", JSON.stringify(users));
          }
          setPwSuccess("Kata sandi simulasi berhasil diperbarui!");
          setIsProfileFormDirty(false);
          setNewPasswordValue("");
          setConfirmPasswordValue("");
          setTimeout(() => {
            setProfileSubPage(null);
            setPwSuccess(null);
          }, 1500);
        } catch (err) {
          setPwError("Gagal memperbarui kata sandi simulasi.");
        }
      }, 600);
    }
  };

  const formatJoinDate = (createdAtParam: any) => {
    if (!createdAtParam) return "Koki aktif sejak Mei 2026";
    try {
      let date: Date;
      if (createdAtParam.toDate) {
        date = createdAtParam.toDate();
      } else if (typeof createdAtParam === "string") {
        date = new Date(createdAtParam);
      } else if (createdAtParam.seconds) {
        date = new Date(createdAtParam.seconds * 1000);
      } else {
        date = new Date(createdAtParam);
      }
      
      const months = [
        "Januari", "Februari", "Maret", "April", "Mei", "Juni",
        "Juli", "Agustus", "September", "Oktober", "November", "Desember"
      ];
      return `Anggota sejak ${months[date.getMonth()]} ${date.getFullYear()}`;
    } catch (e) {
      return "Koki aktif sejak Mei 2026";
    }
  };

  // Handle OAuth Google Login or local Guest generation
  const handleLogin = async () => {
    if (auth && isFirebaseConfigured) {
      try {
        const provider = new GoogleAuthProvider();
        await signInWithPopup(auth, provider);
      } catch (e: any) {
        console.error("OAuth authentication error:", e);
      }
    } else {
      // Create beautifully populated Simulated Nusantara Guest Identity
      const mockUser = {
        uid: "guest-nusantara-99",
        displayName: "Koki Nusantara",
        email: "guest@dapurpintar.id",
        photoURL: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=120&h=120&q=80"
      };
      localStorage.setItem("dapurpintar_mock_user", JSON.stringify(mockUser));
      setUser(mockUser);
    }
  };

  const handleLogout = async () => {
    if (auth) {
      await signOut(auth);
    } else {
      localStorage.removeItem("dapurpintar_mock_user");
    }
    setUser(null);
    setAuthView("landing");
    setIngredients([]); // Clear ingredients chips on sign out
  };

  // Perform Pantry Core Searching
  const handleSearch = async (ingredients: string[]) => {
    setIsLoading(true);
    setError(null);
    setRecipes([]);
    setActiveTab("home"); // ensure we see search tab
    
    try {
      let preferences = null;
      try {
        const storedPrefs = localStorage.getItem("dp_preferences");
        if (storedPrefs) {
          preferences = JSON.parse(storedPrefs);
        }
      } catch (e) {
        console.error("Gagal membaca preferensi harian koki:", e);
      }

      const response = await fetch("/api/resep", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          bahan: ingredients,
          preferences 
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Gagal memasak hasil masakan.");
      }

      const data = await response.json();
      if (data && Array.isArray(data.resep)) {
        setRecipes(data.resep);
      } else {
        throw new Error("Format respons kecerdasan masakan terganggu.");
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Terdapat gangguan komunikasi dengan asisten koki DapurPintar.");
    } finally {
      setIsLoading(false);
    }
  };

  // Personalize regional recipes list based on user recipe search/bookmarks history (Option A)
  const getPersonalizedRecipes = (rawRecipes: Recipe[]) => {
    if (rawRecipes.length === 0) return [];
    
    const preferences: string[] = [];
    savedRecipes.forEach((r) => {
      if (r && typeof r === "object") {
        const nameVal = r.nama || "";
        preferences.push(...nameVal.toLowerCase().split(/\s+/));
        if (r.deskripsi) preferences.push(...r.deskripsi.toLowerCase().split(/\s+/));
      }
    });
    recipes.forEach((r) => {
      preferences.push(...r.nama.toLowerCase().split(/\s+/));
      if (r.deskripsi) preferences.push(...r.deskripsi.toLowerCase().split(/\s+/));
    });

    const stopWords = new Set(["dan", "yang", "dengan", "untuk", "dari", "di", "bumbu", "resep", "cara", "membuat", "khas", "ala", "rasa", "enak"]);
    const cleanKeywords = Array.from(new Set(
      preferences
        .map(w => w.replace(/[^a-zA-Z]/g, "").trim())
        .filter(w => w.length > 3 && !stopWords.has(w))
    ));

    if (cleanKeywords.length === 0) return rawRecipes;

    return [...rawRecipes].sort((a, b) => {
      let scoreA = 0;
      let scoreB = 0;
      const detailsA = `${a.nama} ${a.deskripsi || ""}`.toLowerCase();
      const detailsB = `${b.nama} ${b.deskripsi || ""}`.toLowerCase();
      
      cleanKeywords.forEach(kw => {
        if (detailsA.includes(kw)) scoreA += 1;
        if (detailsB.includes(kw)) scoreB += 1;
      });

      return scoreB - scoreA;
    });
  };

  // Unified, High-Fidelity Location Data Fetcher
  const handleLocationSelected = async (
    lat: number,
    lng: number,
    manualLabel?: string,
    forcedCity?: string,
    forcedProvince?: string,
    forcedDistrict?: string,
    forcedKelurahan?: string
  ) => {
    setCoord({ lat, lng });
    setGeoState("loaded");
    setPlacesLoading(true);
    setRestaurantsLoading(true);
    setRegionalFoodLoading(true);
    setPlacesError(null);
    setRegionalError(null);

    try {
      // 1. Reverse Geocode first to obtain human descriptive address components
      let city = forcedCity || "";
      let province = forcedProvince || "";
      let displayLabel = manualLabel || `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
      let district = forcedDistrict || "";
      let kelurahan = forcedKelurahan || "";
      let geoData: any = null;

      if (!forcedCity) {
        const geoRes = await fetch("/api/reverse-geocode", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lat, lng }),
        });
        if (geoRes.ok) {
          geoData = await geoRes.json();
          city = geoData.city || city;
          province = geoData.province || province;
          displayLabel = geoData.label || displayLabel;
          district = geoData.district || "";
          kelurahan = geoData.kelurahan || "";
        }
      }
      setAddressLabel(displayLabel);
      setAddressCity(city);
      setAddressProvince(province);
      setAddressDistrict(district);
      setAddressKelurahan(kelurahan);
      setRegionalRegion(city);

      // Persist chosen location across app reloads
      const locObj = { 
        lat, 
        lng, 
        cityName: city, 
        timestamp: Date.now(), 
        label: displayLabel,
        district,
        kelurahan,
        province
      };
      localStorage.setItem("dapurPintar_location", JSON.stringify(locObj));
      setLocation(locObj);

      // 2. Fetch Nearby Restaurants
      const restRes = await fetch("/api/nearby-restaurants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          lat, 
          lng, 
          cityName: city, 
          district: geoData?.district || district, 
          kelurahan: geoData?.kelurahan || kelurahan, 
          keyword: restaurantFilter 
        })
      });
      if (!restRes.ok) throw new Error("Gagal mengambil tempat makan.");
      const restData = await restRes.json();
      setPlacesRestaurants(restData);

      // 3. Fetch Nearby Groceries (Pasar/Supermarket)
      const grocRes = await fetch("/api/nearby-grocery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          lat, 
          lng, 
          cityName: city, 
          district: geoData?.district || district, 
          kelurahan: geoData?.kelurahan || kelurahan, 
          keyword: groceryFilter 
        })
      });
      if (!grocRes.ok) throw new Error("Gagal mengambil merchant bahan makanan.");
      const grocData = await grocRes.json();
      const traditional = grocData.filter((g: any) => g.category === "Pasar Tradisional" || g.category === "Toko Grosir");
      const modern = grocData.filter((g: any) => g.category === "Supermarket" || g.category === "Minimarket");
      setTraditionalMarkets(traditional);
      setModernMarkets(modern);

      // 4. Eagerly Fetch Regional Food Recommendations from Gemini
      const regRes = await fetch("/api/regional-food", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lat, lng, city, province })
      });
      if (regRes.ok) {
        const regData = await regRes.json();
        setRegionalFoodData(regData);
      }
    } catch (err: any) {
      console.error("Location fetching error:", err);
      setPlacesError(err.message || "Gagal sinkronisasi data lokasi terdekat.");
    } finally {
      setPlacesLoading(false);
      setRestaurantsLoading(false);
      setRegionalFoodLoading(false);
    }
  };

  // Mount useEffect to restore location session
  useEffect(() => {
    const raw = localStorage.getItem("dapurPintar_location");
    if (raw) {
      try {
        const loc = JSON.parse(raw);
        if (loc?.lat && loc?.lng) {
          setLocation(loc);
          setCoord({ lat: loc.lat, lng: loc.lng });
          detectedCoordsRef.current = { lat: loc.lat, lng: loc.lng };
          setAddressLabel(loc.label || `${loc.lat.toFixed(5)}, ${loc.lng.toFixed(5)}`);
          setAddressCity(loc.cityName || "");
          setAddressProvince(loc.province || "");
          setAddressDistrict(loc.district || "");
          setAddressKelurahan(loc.kelurahan || "");
          setGeoState("loaded");
          setIsMapSelectionActive(false);
          handleLocationSelected(loc.lat, loc.lng, loc.label, loc.cityName, loc.province, loc.district, loc.kelurahan);
          return;
        }
      } catch (e) {
        console.error("Failed to load saved location:", e);
      }
    }
    // Default to showing location picker if no saved location is found
    setGeoState("idle");
    setIsMapSelectionActive(true);
  }, []);

  const handleConfirmLocation = async (lat?: number, lng?: number, label?: string) => {
    const finalLat = lat ?? detectedCoordsRef.current?.lat ?? coord?.lat ?? -6.2088;
    const finalLng = lng ?? detectedCoordsRef.current?.lng ?? coord?.lng ?? 106.8456;

    console.log('[Konfirmasi] coords:', { lat: finalLat, lng: finalLng });

    let city = "";
    let province = "";
    let district = "";
    let kelurahan = "";

    try {
      const geoRes = await fetch("/api/reverse-geocode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lat: finalLat, lng: finalLng }),
      });
      if (geoRes.ok) {
        const geoData = await geoRes.json();
        city = geoData.city || city;
        province = geoData.province || province;
        district = geoData.district || "";
        kelurahan = geoData.kelurahan || "";
      }
    } catch (err) {
      console.error("Confirm Reverse-geocode error:", err);
    }

    // Clean up city prefix to ensure it shows as standard "Surabaya" or "Sidoarjo"
    let cleanCity = city;
    if (cleanCity.startsWith("Kota ")) {
      cleanCity = cleanCity.substring(5);
    } else if (cleanCity.startsWith("Kabupaten ")) {
      cleanCity = cleanCity.substring(10);
    }

    const cityName = label || (cleanCity 
      ? `${cleanCity}${province ? ', ' + province : ''}` 
      : `${finalLat.toFixed(5)}, ${finalLng.toFixed(5)}`);

    console.log('[Konfirmasi] cityName:', cleanCity);

    const locObj = {
      lat: finalLat,
      lng: finalLng,
      cityName: cleanCity,
      province,
      district,
      kelurahan,
      timestamp: Date.now(),
      label: cityName
    };

    console.log('[Konfirmasi] saved to localStorage:', locObj);

    localStorage.setItem("dapurPintar_location", JSON.stringify(locObj));
    setLocation(locObj);
    setCoord({ lat: finalLat, lng: finalLng });
    setAddressLabel(cityName);
    setAddressCity(cleanCity);
    setAddressProvince(province);
    setAddressDistrict(district);
    setAddressKelurahan(kelurahan);
    setIsMapSelectionActive(false);
    setGeoState("loaded");
    await handleLocationSelected(finalLat, finalLng, cityName, cleanCity, province, district, kelurahan);
  };

  const detectGPS = () => {
    if (!navigator.geolocation) {
      alert("Geolokasi tidak didukung oleh browser Anda.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        console.log("[GPS] Detected coordinates:", lat, lng);
        detectedCoordsRef.current = { lat, lng };
        setCoord({ lat, lng });
        fetch("/api/reverse-geocode", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lat, lng }),
        })
        .then(res => res.json())
        .then(geoData => {
          if (geoData?.label) {
            setAddressLabel(geoData.label);
          }
        })
        .catch(err => console.error("GPS Reverse-geocode error:", err));
      },
      (err) => {
        if (err.code === 1) alert('Izin lokasi ditolak. Pilih lokasi manual di peta.');
        else alert('GPS tidak tersedia. Pilih titik lokasi di peta secara manual.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // Re-fetch individual sub-tabs if filter options change
  const handleRefetchRestaurants = async (filterVal: string) => {
    if (!coord) return;
    setRestaurantsLoading(true);
    try {
      const restRes = await fetch("/api/nearby-restaurants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          lat: coord.lat, 
          lng: coord.lng, 
          cityName: addressCity,
          district: addressDistrict,
          kelurahan: addressKelurahan,
          keyword: filterVal 
        })
      });
      if (restRes.ok) {
        const restData = await restRes.json();
        setPlacesRestaurants(restData);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setRestaurantsLoading(false);
    }
  };

  const handleRefetchGrocery = async (filterVal: string) => {
    if (!coord) return;
    setPlacesLoading(true);
    try {
      const grocRes = await fetch("/api/nearby-grocery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          lat: coord.lat, 
          lng: coord.lng, 
          cityName: addressCity,
          district: addressDistrict,
          kelurahan: addressKelurahan,
          keyword: filterVal 
        })
      });
      if (grocRes.ok) {
        const grocData = await grocRes.json();
        const traditional = grocData.filter((g: any) => g.category === "Pasar Tradisional" || g.category === "Toko Grosir");
        const modern = grocData.filter((g: any) => g.category === "Supermarket" || g.category === "Minimarket");
        setTraditionalMarkets(traditional);
        setModernMarkets(modern);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setPlacesLoading(false);
    }
  };

  // Address Suggestion Autocompletion handler
  const handleMapSearchChange = async (query: string) => {
    setMapsSearchQuery(query);
    if (!query || query.trim().length < 3) {
      setMapsAutocompletePredictions([]);
      return;
    }
    setIsAutocompleteLoading(true);
    try {
      const res = await fetch("/api/places-autocomplete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: query })
      });
      if (res.ok) {
        const data = await res.json();
        setMapsAutocompletePredictions(data.predictions || []);
      }
    } catch (err) {
      console.error("Autocomplete search failed:", err);
    } finally {
      setIsAutocompleteLoading(false);
    }
  };

  // Resolves autocomplete click by geocoding address
  const handleSelectAutocompletePrediction = async (pred: any) => {
    setMapsSearchQuery(pred.description);
    setMapsAutocompletePredictions([]);
    setIsAutocompleteLoading(true);
    try {
      const res = await fetch("/api/geocode-place", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ placeId: pred.place_id, description: pred.description })
      });
      if (res.ok) {
        const data = await res.json();
        detectedCoordsRef.current = { lat: data.lat, lng: data.lng };
        setCoord({ lat: data.lat, lng: data.lng });
      }
    } catch (err) {
      console.error("Geocoding address prediction failed:", err);
    } finally {
      setIsAutocompleteLoading(false);
    }
  };

  const handleSelectRecipe = (recipe: Recipe) => {
    setSelectedRecipe(recipe);
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-[#F2F2F7] flex flex-col items-center justify-center p-6 antialiased">
        <Loader2 size={36} className="animate-spin text-[#34C759]" strokeWidth={2.5} />
        <span className="text-[13px] font-bold text-[#8E8E93] uppercase tracking-wider mt-4.5 font-sans animate-pulse">
          Membuka DapurPintar...
        </span>
      </div>
    );
  }

  if (!user) {
    if (authView === "login") {
      return (
        <LoginPage 
          onSuccess={(u) => {
            setUser(u);
            setAuthView("landing");
          }}
          onNavigateToRegister={() => setAuthView("register")}
          onNavigateToLanding={() => setAuthView("landing")}
        />
      );
    }
    if (authView === "register") {
      return (
        <RegisterPage 
          onSuccess={(u) => {
            setUser(u);
            setAuthView("landing");
          }}
          onNavigateToLogin={() => setAuthView("login")}
          onNavigateToLanding={() => setAuthView("landing")}
        />
      );
    }
    return (
      <LandingPage 
        onGetStarted={() => setAuthView("register")}
        onLogin={() => setAuthView("login")}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F2F2F7] flex flex-col font-sans text-[#1C1C1E] antialiased select-none pb-[96px] md:pb-6 font-sans">
      
      {/* Hidden file inputs for Unified Photo Uploads (Revision 5) */}
      <input
        type="file"
        ref={cameraInputRef}
        accept="image/jpeg,image/png"
        capture="environment"
        className="hidden"
        onChange={handlePhotoFileChange}
        id="app-camera-file-input"
      />
      <input
        type="file"
        ref={galleryInputRef}
        accept="image/jpeg,image/png"
        className="hidden"
        onChange={handlePhotoFileChange}
        id="app-gallery-file-input"
      />

      <CameraModal
        isOpen={showLiveCamera}
        onClose={() => setShowLiveCamera(false)}
        onCapture={(base64, mimeType) => {
          executeIngredientsAnalysis(base64, mimeType, `data:${mimeType};base64,${base64}`);
        }}
      />

      {/* Action sheet bottom sheet for photo upload (Unified) - Revision 5 */}
      <AnimatePresence>
        {showPhotoSourcePicker && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.45 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowPhotoSourcePicker(false)}
              className="fixed inset-0 bg-black/40 z-50 pointer-events-auto"
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 220 }}
              className="fixed bottom-0 left-0 right-0 bg-white rounded-t-3xl p-6 pb-8 z-55 border-t border-[#E5E5EA] flex flex-col gap-4 shadow-xl max-w-sm mx-auto"
            >
              <div className="flex items-center justify-between border-b border-gray-150 pb-3.5">
                <span className="text-[17px] font-bold text-[#1C1C1E] font-sans">Ambil Foto Bahan Makanan</span>
                <button 
                  type="button"
                  onClick={() => setShowPhotoSourcePicker(false)} 
                  className="text-sm font-semibold text-[#8E8E93] hover:text-[#1C1C1E] cursor-pointer font-sans"
                >
                  Batal
                </button>
              </div>

              <div className="flex flex-col gap-3 mt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowLiveCamera(true);
                    setShowPhotoSourcePicker(false);
                  }}
                  className="w-full h-12 bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[#1C1C1E] text-sm font-bold rounded-2xl flex items-center justify-center gap-2 cursor-pointer transition-all font-sans"
                >
                  <Camera size={18} className="text-[#34C759]" />
                  <span>Ambil Foto Sekarang</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    galleryInputRef.current?.click();
                    setShowPhotoSourcePicker(false);
                  }}
                  className="w-full h-12 bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[#1C1C1E] text-sm font-bold rounded-2xl flex items-center justify-center gap-2 cursor-pointer transition-all font-sans"
                >
                  <Search size={18} className="text-[#34C759]" />
                  <span>Pilih dari Galeri</span>
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* 1. Desktop Top Navbar (>=768px view) */}
      <header className="hidden md:flex h-16 bg-[#F2F2F7]/85 backdrop-blur-md saturate-180 border-b border-black/8 sticky top-0 z-50 items-center px-8 shrink-0">
        <div className="w-full max-w-full sm:max-w-3xl lg:max-w-5xl mx-auto px-3 sm:px-4 lg:px-6 flex items-center justify-between">
          {/* Logo Brand */}
          <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => { setSelectedRecipe(null); setActiveTab("home"); }}>
            <div className="w-9 h-9 bg-[#34C759] rounded-xl flex items-center justify-center text-white shadow-md shadow-[#34C759]/20">
              <ChefHat size={20} className="stroke-[2.5]" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-[#1C1C1E] antialiased leading-none font-sans">
                DapurPintar
              </span>
            </div>
          </div>

          {/* Nav Links - Hiding icons on Desktop (Revision 4) */}
          <nav className="flex items-center gap-6 font-medium text-sm">
            {[
              { id: "home", label: "Beranda" },
              { id: "recipes", label: "Resep" },
              { id: "program", label: "Program" },
              { id: "location", label: "Lokasi" },
              { id: "profile", label: "Profil" }
            ].map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setSelectedRecipe(null);
                    setActiveTab(tab.id as TabType);
                  }}
                  className={`relative py-1 cursor-pointer transition-colors flex items-center focus:outline-none ${
                    isActive ? "text-[#34C759] font-extrabold" : "text-[#8E8E93] hover:text-[#1C1C1E]"
                  }`}
                >
                  <span>{tab.label}</span>
                  {isActive && (
                    <motion.span 
                      layoutId="desktop-active-dot" 
                      className="absolute left-1/2 -bottom-2 transform -translate-x-1/2 w-1.5 h-1.5 bg-[#34C759] rounded-full" 
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Quick profile status right corner */}
          <div className="flex items-center">
            {isAuthLoading ? (
              <Loader2 size={16} className="animate-spin text-gray-300" />
            ) : user ? (
              <img 
                src={user.photoURL} 
                alt={user.displayName} 
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full border border-gray-150 shadow-xs cursor-pointer focus:outline-none"
                onClick={() => { setSelectedRecipe(null); setActiveTab("profile"); }}
              />
            ) : (
              <button 
                onClick={() => { setSelectedRecipe(null); setActiveTab("profile"); }}
                className="bg-[#34C759] hover:bg-[#34C759]/95 text-xs text-white px-3.5 py-1.5 rounded-full font-bold cursor-pointer transition-all shadow-sm"
              >
                Masuk
              </button>
            )}
          </div>
        </div>
      </header>

      {/* 1b. Mobile Top Header Bar (<768px view) - Unified for all tabs */}
      {!selectedRecipe && (
        <header className="md:hidden flex h-14 bg-white/80 backdrop-blur-md saturate-180 border-b border-black/8 sticky top-0 z-50 items-center justify-between px-4">
          <div className="w-8" />
          <div className="flex items-center gap-2 cursor-pointer animate-fade-in" onClick={() => { setSelectedRecipe(null); setActiveTab("home"); }}>
            <div className="w-7 h-7 bg-[#34C759] rounded-lg flex items-center justify-center text-white shadow-sm shadow-[#34C759]/10">
              <ChefHat size={15} className="stroke-[2.5]" />
            </div>
            <span className="text-sm font-bold tracking-tight text-[#1C1C1E] font-sans leading-none">
              DapurPintar
            </span>
          </div>
          <div>
            {user && (
              <img 
                src={user.photoURL || "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=120&h=120&q=80"} 
                alt={user.displayName} 
                referrerPolicy="no-referrer"
                className={`w-8 h-8 rounded-full border shadow-xs cursor-pointer focus:outline-none transition-all ${
                  activeTab === "profile" ? "border-[#34C759] ring-2 ring-[#34C759]/20" : "border-gray-150"
                }`}
                onClick={() => { setSelectedRecipe(null); setActiveTab("profile"); }}
              />
            )}
          </div>
        </header>
      )}

      {/* 2. Main content Layout grid */}
      <main className="flex-1 w-full max-w-full sm:max-w-3xl lg:max-w-5xl mx-auto px-3 sm:px-4 lg:px-6 pt-6 pb-[100px] md:pt-8 md:pb-[110px] z-10 flex flex-col gap-5">
        
        <AnimatePresence mode="wait">
          {/* Detailed drilldown page overrides the dynamic tabs interface */}
          {selectedRecipe ? (
            <motion.div
              key="detail-view"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.25 }}
            >
              <RecipeDetail 
                recipe={selectedRecipe} 
                onBack={() => setSelectedRecipe(null)} 
              />
            </motion.div>
          ) : (
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.22 }}
              className="flex flex-col gap-5"
            >
              {/* TAB 1: HOME (Beranda) */}
              {activeTab === "home" && (
                <>
                  {/* Category Pill Filters (horizontal) */}
                  <div className="flex gap-2 overflow-x-auto pb-1.5 scrollbar-none select-none">
                    {categories.map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setSelectedCategory(cat)}
                        className={`text-[13px] px-4.5 py-1.5 rounded-full border shrink-0 transition-colors font-semibold cursor-pointer select-none ${
                          selectedCategory === cat
                            ? "bg-[#34C759] text-white border-transparent shadow-xs"
                            : "bg-white text-[#6D6D72] border-gray-200 hover:bg-gray-50"
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  {/* Core Form input - Updated props mapping (Revision 6) */}
                  <IngredientInput 
                    ingredients={ingredients}
                    setIngredients={setIngredients}
                    onSearch={handleSearch}
                    isLoading={isLoading}
                    isAnalyzing={isUploadingPhoto}
                    photoProgressText={photoProgressText}
                    uploadedPhotos={uploadedPhotos}
                    photoError={photoError}
                    showPhotoConfidenceWarning={showPhotoConfidenceWarning}
                    onTriggerPhotoUpload={() => setShowPhotoSourcePicker(true)}
                  />

                  {/* Errors block */}
                  {error && (
                    <motion.div
                      initial={{ scale: 0.95, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="bg-red-50 border border-red-200 rounded-2xl p-4 flex gap-3 select-text"
                    >
                      <AlertTriangle className="text-[#FF6B6B] shrink-0 mt-0.5" size={18} />
                      <div>
                        <h4 className="text-sm font-bold text-red-900 font-sans">Pencarian Resep Gagal</h4>
                        <p className="text-xs text-red-700 leading-relaxed mt-1 font-sans">{error}</p>
                      </div>
                    </motion.div>
                  )}

                  {/* Recipes Outcome block */}
                  {recipes.length > 0 && !isLoading && (
                    <div className="flex flex-col gap-3">
                      <h3 className="text-[11px] font-bold text-[#AEAEB2] uppercase tracking-wider px-1">
                        Pilihan Menu Rekomendasi
                      </h3>
                      <div className="grid grid-cols-1 gap-4.5">
                        {recipes.map((rec) => (
                          <RecipeCard 
                            key={rec.id} 
                            recipe={rec} 
                            onSelect={handleSelectRecipe} 
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Empty Teaser State */}
                  {recipes.length === 0 && !isLoading && !error && (
                    <div className="bg-white border border-[#E5E5EA] rounded-3xl p-6 py-8 flex flex-col items-center justify-center text-center shadow-sm select-none">
                      <div className="w-16 h-16 bg-[#E8F8ED] text-[#34C759] rounded-full flex items-center justify-center mb-4.5">
                        <ChefHat size={32} />
                      </div>
                      <h3 className="text-[17px] font-bold text-[#1C1C1E] font-sans">Mari Memasak Hidangan Lezat</h3>
                      <p className="text-xs text-[#6D6D72] mt-1.5 max-w-sm leading-relaxed font-sans">
                        Masukkan bahan-bahan segar yang ada di dapur atau kulkas Anda untuk meracik menu nusantara instan bertenaga Google Gemini.
                      </p>
                    </div>
                  )}
                </>
              )}

              {/* TAB 2: RECIPES BOOKMARKS */}
              {activeTab === "recipes" && (
                <div className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1 px-1">
                    <h2 className="text-xl font-bold font-sans tracking-tight">Koleksi Resep</h2>
                    <p className="text-xs text-[#AEAEB2] font-semibold tracking-wider uppercase mt-1">
                      RESEP INDONESIA YANG SUDAH KAMU SIMPAN
                    </p>
                  </div>

                  {savedLoading ? (
                    <div className="flex items-center justify-center py-10">
                      <Loader2 size={24} className="animate-spin text-[#34C759]" />
                    </div>
                  ) : savedRecipes.length > 0 ? (
                    <div className="grid grid-cols-1 gap-4">
                      {savedRecipes.map((rec) => (
                        <RecipeCard 
                          key={rec.id} 
                          recipe={rec} 
                          onSelect={handleSelectRecipe} 
                          onUnfavorite={() => handleUnfavorite(rec.id)}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="bg-white border border-[#E5E5EA] p-8 text-center rounded-3xl shadow-sm">
                      <p className="text-sm font-semibold text-[#1C1C1E]">Belum ada resep tersimpan</p>
                      <p className="text-xs text-[#AEAEB2] mt-1 leading-relaxed">
                        Simpan resep favoritmu saat sedang me-review detail masakan agar tersinkronisasi di Cloud Sync.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2.5: PROGRAM MEAL PLANS */}
              {activeTab === "program" && (
                <ProgramPage />
              )}

              {/* TAB 3: LOCATION-BASED TRADITIONAL GAST_ROUTE */}
              {activeTab === "location" && (
                <div className="flex flex-col gap-4">
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center px-1 gap-2">
                    <div className="flex flex-col gap-1">
                      <h2 className="text-xl font-bold font-sans tracking-tight flex items-center gap-1.5">
                        <Globe size={20} className="text-[#34C759]" /> Citarasa Nusantara
                      </h2>
                      <p className="text-xs text-[#AEAEB2] font-semibold tracking-wider uppercase mt-1">
                        EKSPLORASI KULINER & TEMPAT BELANJA NUSANTARA
                      </p>
                    </div>
                    {location && (
                      <button
                        onClick={() => {
                          localStorage.removeItem("dapurPintar_location");
                          setLocation(null);
                          setCoord(null);
                          setIsMapSelectionActive(true);
                          setGeoState("idle");
                        }}
                        className="flex items-center gap-1.5 text-sm font-bold text-[#34C759] hover:text-[#2eaf4e] px-3.5 py-2 bg-[#E8F8ED] hover:bg-[#d8f3df] rounded-xl transition-all cursor-pointer focus:outline-none"
                      >
                        <MapPin size={15} />
                        <span>Ubah Lokasi</span>
                      </button>
                    )}
                  </div>

                  {geoState === "idle" || geoState === "denied" || isMapSelectionActive ? (
                    <div className="bg-white border border-[#E5E5EA] rounded-3xl p-6 shadow-sm flex flex-col gap-5 select-none animate-fadeIn">
                      <div className="flex flex-col items-center justify-center text-center gap-3">
                        <div className="w-14 h-14 bg-[#E8F8ED] text-[#34C759] rounded-full flex items-center justify-center shadow-inner">
                          <MapPin size={28} />
                        </div>
                        <div className="space-y-1">
                          <h4 className="text-[18px] font-extrabold text-[#1C1C1E]">Pilih Lokasi Eksplorasi</h4>
                          <p className="text-xs text-[#6D6D72] max-w-sm leading-relaxed font-sans">
                            Pilih koordinat geografi Anda untuk menemukan warung legendaris, tempat belanja bahan segar, serta menu pusaka daerah terdekat.
                          </p>
                        </div>
                      </div>

                      {/* Manual City/Address Finder Search Autocomplete */}
                      <div className="relative w-full">
                        <div className="flex items-center bg-[#F2F2F7] rounded-2xl px-4 py-3.5 gap-2 border border-black/5 hover:border-black/15 transition-all focus-within:bg-white focus-within:ring-2 focus-within:ring-[#34C759]/20 focus-within:border-[#34C759]/60">
                          <Search size={18} className="text-[#8E8E93] shrink-0" />
                          <input 
                            type="text"
                            placeholder="Cari Kota/Kecamatan di Indonesia..."
                            value={mapsSearchQuery}
                            onChange={(e) => handleMapSearchChange(e.target.value)}
                            className="bg-transparent text-sm text-[#1C1C1E] focus:outline-none w-full font-bold placeholder-[#AEAEB2]"
                          />
                          {isAutocompleteLoading && (
                            <Loader2 size={16} className="animate-spin text-[#34C759]" />
                          )}
                        </div>

                        {/* Search Autocomplete Recommendations Dropdown */}
                        {mapsAutocompletePredictions.length > 0 && (
                          <div className="absolute top-[56px] left-0 right-0 bg-white border border-[#E5E5EA] rounded-2xl shadow-xl z-50 overflow-hidden divide-y divide-[#F2F2F7]">
                            {mapsAutocompletePredictions.map((pred, i) => (
                              <button
                                key={i}
                                onClick={() => handleSelectAutocompletePrediction(pred)}
                                className="w-full text-left px-4 py-3 text-xs font-semibold text-[#1C1C1E] hover:bg-[#F2F2F7] transition-all flex items-center gap-2"
                              >
                                <MapPin size={14} className="text-[#8E8E93]" />
                                <span className="truncate">{pred.description}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Map Picker View */}
                      <div className="flex flex-col gap-3">
                        <LocationMap 
                          mapsApiKey={mapsApiKey} 
                          coord={coord} 
                          onLocationChange={(lat, lng) => {
                            detectedCoordsRef.current = { lat, lng };
                            setCoord({ lat, lng });
                          }} 
                        />
                        <div className="text-center font-mono text-[10px] text-[#8E8E93] my-1 bg-[#F2F2F7] py-1.5 px-3 rounded-xl border border-black/5">
                          KOORDINAT PILIHAN: {coord ? `${coord.lat.toFixed(6)}, ${coord.lng.toFixed(6)}` : "Jakarta (Default)"}
                        </div>
                      </div>

                      <div className="w-full mt-3 flex flex-col gap-2.5">
                        <button 
                          onClick={detectGPS} 
                          className="w-full h-12 flex items-center justify-center gap-2 bg-[#34C759] hover:bg-[#2eaf4e] active:scale-[0.98] text-white rounded-xl text-sm font-bold shadow-sm transition-all focus:outline-none cursor-pointer"
                        >
                          <Compass size={18} className="animate-pulse shrink-0" />
                          <span>Deteksi via GPS</span>
                        </button>

                        <button 
                          onClick={() => handleConfirmLocation(coord?.lat ?? detectedCoordsRef.current?.lat, coord?.lng ?? detectedCoordsRef.current?.lng, undefined)} 
                          className="w-full h-12 flex items-center justify-center gap-2 bg-white hover:bg-[#F2F2F7] active:scale-[0.98] text-[#34C759] border border-[#34C759] rounded-xl text-sm font-bold shadow-xs transition-all focus:outline-none cursor-pointer"
                        >
                          <CheckCircle2 size={18} className="shrink-0" />
                          <span>Konfirmasi Lokasi Ini</span>
                        </button>
                      </div>

                      {regionalError && (
                        <div className="text-xs text-red-500 bg-red-100/50 py-2.5 px-4 rounded-2xl leading-relaxed text-center font-semibold">
                          {regionalError}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-col gap-4 animate-fadeIn">
                      {/* Selected Location Address Indicator (Small Header) */}
                      <div className="bg-[#F2F2F7] rounded-2xl p-3 flex justify-between items-center text-xs border border-black/5">
                        <div className="flex items-center gap-2 text-[#1C1C1E] min-w-0">
                          <MapPin size={15} className="text-[#34C759] shrink-0" />
                          <span className="font-bold truncate">{addressLabel || "Mendeteksi koordinat..."}</span>
                        </div>
                        <button 
                          onClick={() => { 
                            localStorage.removeItem("dapurPintar_location");
                            setLocation(null);
                            setCoord(null);
                            setIsMapSelectionActive(true);
                            setGeoState("idle");
                          }}
                          className="text-[#34C759] font-extrabold uppercase tracking-wider px-2.5 py-1 bg-white rounded-lg shadow-xs hover:bg-[#E8F8ED] focus:outline-none shrink-0 border border-black/5 cursor-pointer"
                        >
                          Ubah
                        </button>
                      </div>

                      {/* Segmented Sub-Tab Slider */}
                      <div className="flex bg-[#E5E5EA] p-1 rounded-2xl w-full select-none shadow-inner">
                        <button
                          onClick={() => setLocationMode("eating")}
                          className={`flex-1 py-1.5 px-3 text-xs font-extrabold rounded-xl transition-all cursor-pointer ${
                            locationMode === "eating"
                              ? "bg-white text-[#1C1C1E] shadow-sm"
                              : "text-[#8E8E93] hover:text-[#1C1C1E]"
                          }`}
                        >
                          Tempat Makan
                        </button>
                        <button
                          onClick={() => setLocationMode("ingredients")}
                          className={`flex-1 py-1.5 px-3 text-xs font-extrabold rounded-xl transition-all cursor-pointer ${
                            locationMode === "ingredients"
                              ? "bg-white text-[#1C1C1E] shadow-sm"
                              : "text-[#8E8E93] hover:text-[#1C1C1E]"
                          }`}
                        >
                          Beli Bahan
                        </button>
                        <button
                          onClick={() => setLocationMode("regional")}
                          className={`flex-1 py-1.5 px-3 text-xs font-extrabold rounded-xl transition-all cursor-pointer ${
                            locationMode === "regional"
                              ? "bg-white text-[#1C1C1E] shadow-sm"
                              : "text-[#8E8E93] hover:text-[#1C1C1E]"
                          }`}
                        >
                          Makanan Daerah
                        </button>
                      </div>

                      {/* SUB-TAB 1: Tempat Makan (Nearest Restaurants) */}
                      {locationMode === "eating" && (
                        <TempatMakanTab location={location} />
                      )}

                      {/* SUB-TAB 2: Beli Bahan (Nearest Grocery & Markets) */}
                      {locationMode === "ingredients" && (
                        <BeliBahanTab location={location} />
                      )}

                      {/* SUB-TAB 3: Makanan Daerah (Regional Food Recommendations) */}
                      {locationMode === "regional" && (
                        <MakananDaerahTab location={location} />
                      )}
                    </div>
                  )}
                </div>
              )}              {/* TAB 4: PROFILE SETTINGS & INFRA */}
              {activeTab === "profile" && (
                <div className="flex flex-col gap-4">
                  <div className="flex items-center gap-2.5 px-1">
                    <div className="w-10 h-10 bg-[#34C759] rounded-2xl flex items-center justify-center text-white shadow-md shadow-[#34C759]/25">
                      <ChefHat size={22} className="stroke-[2.5]" />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold font-sans tracking-tight text-[#1C1C1E] leading-none">DapurPintar</h2>
                      <p className="text-[10px] text-[#AEAEB2] font-extrabold tracking-wider uppercase mt-1 leading-none">
                        KONTROL AKUN DAN PREFERENSI DAPUR
                      </p>
                    </div>
                  </div>

                  <RedesignedProfile
                    user={user}
                    onLogout={handleLogout}
                    onLogin={handleLogin}
                    setActiveTab={setActiveTab}
                    setSelectedRecipe={setSelectedRecipe}
                    savedRecipes={savedRecipes}
                  />
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* 3. Mobile Bottom Tab Bar (<768px view) */}
      <footer className="h-[83px] bg-white border-t border-black/8 fixed bottom-0 left-0 right-0 z-50 flex justify-around items-start shrink-0 pt-2 shadow-inner shadow-sm/5 pb-ios-safe select-none md:hidden">
        {[
          { id: "home", label: "Beranda", icon: Compass },
          { id: "recipes", label: "Resep", icon: Bookmark },
          { id: "program", label: "Program", icon: Calendar },
          { id: "location", label: "Lokasi", icon: MapPin },
          { id: "profile", label: "Profil", icon: User }
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          const TabIcon = tab.icon;
          return (
            <button
              id={`tab-btn-${tab.id}`}
              key={tab.id}
              onClick={() => {
                setSelectedRecipe(null);
                setActiveTab(tab.id as TabType);
              }}
              className="flex flex-col items-center justify-center w-20 cursor-pointer h-12 focus:outline-none"
            >
              <TabIcon 
                size={23} 
                className={`${
                  isActive ? "text-[#34C759]" : "text-[#AEAEB2]"
                } transition-colors`} 
              />
              <span 
                className={`text-[11px] font-semibold mt-1 font-sans leading-none ${
                  isActive ? "text-[#34C759]" : "text-[#AEAEB2]"
                } transition-colors`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </footer>

      {/* Floating Photo Ingredient Upload FAB on Homepage (Revision 7) */}
      {activeTab === "home" && !selectedRecipe && (
        <motion.div 
          className="fixed bottom-[110px] right-5 z-40 md:right-10 md:bottom-10"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <button
            onClick={() => setShowPhotoSourcePicker(true)}
            className="flex items-center gap-2 bg-[#34C759] text-white font-extrabold text-[13px] px-5 py-3.5 rounded-full shadow-lg shadow-[#34C759]/30 border border-emerald-400 cursor-pointer focus:outline-none"
            id="fab-foto-bahan"
          >
            <Camera size={16} />
            <span>Foto Bahan</span>
          </button>
        </motion.div>
      )}

      {/* Full Screen Product Scanner Dialog Overlay */}
      <AnimatePresence>
        {showProductScanner && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/95 z-200 overflow-y-auto flex flex-col p-5 pb-safe"
          >
            {/* Header Area */}
            <div className="flex items-center justify-between mb-6 z-10 border-b border-white/10 pb-4 max-w-2xl w-full mx-auto">
              <button
                type="button"
                onClick={() => setShowProductScanner(false)}
                className="flex items-center gap-1 text-[#34C759] font-extrabold active:opacity-60 transition-colors focus:outline-none cursor-pointer"
              >
                <ChevronLeft size={22} className="stroke-[2.5]" />
                <span className="font-sans text-[15px]">Kembali</span>
              </button>
              <span className="text-sm font-extrabold text-white tracking-tight flex items-center gap-1.5 font-sans">
                <Sparkles size={14} className="text-[#34C759]" /> Lensa Produk Cerdas
              </span>
              <div className="w-16 hidden md:block" />
            </div>

            <div className="flex-1 max-w-xl w-full mx-auto flex flex-col gap-5">
              {/* Hidden inputs to trigger files */}
              <input
                type="file"
                ref={productCameraInputRef}
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={handleProductImageUpload}
              />
              <input
                type="file"
                ref={productGalleryInputRef}
                accept="image/*"
                className="hidden"
                onChange={handleProductImageUpload}
              />

              {/* No result uploaded yet state view */}
              {!scanProductResult && !isScanningProduct && (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-6 bg-white/5 rounded-3xl border border-white/10 gap-4.5 my-8">
                  <div className="w-16 h-16 bg-[#34C759]/10 text-[#34C759] border border-[#34C759]/20 rounded-2xl flex items-center justify-center animate-pulse">
                    <Camera size={28} />
                  </div>
                  <div>
                    <h3 className="text-white text-base font-bold leading-tight">Analisis Label Produk</h3>
                    <p className="text-xs text-gray-400 mt-1.5 leading-relaxed max-w-xs mx-auto">
                      Arahkan kamera ke tabel informasi gizi / komposisi kemasan produk untuk memindai risiko kesehatan serta skor produk harian.
                    </p>
                  </div>

                  <div className="flex flex-col gap-3 w-full max-w-xs mt-2">
                    <button
                      type="button"
                      onClick={() => productCameraInputRef.current?.click()}
                      className="w-full h-12 bg-[#34C759] text-white text-sm font-bold rounded-2xl flex items-center justify-center gap-2 cursor-pointer transition-all hover:bg-[#30B651] shadow-md shadow-[#34C759]/25"
                    >
                      <Camera size={16} />
                      <span>Ambil Foto Kemasan</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => productGalleryInputRef.current?.click()}
                      className="w-full h-11 bg-white/10 text-white text-xs font-bold rounded-2xl flex items-center justify-center gap-2 cursor-pointer transition-all hover:bg-white/15"
                    >
                      <Search size={14} />
                      <span>Pilih dari Galeri</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Scanning status */}
              {isScanningProduct && (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-6 gap-3.5 my-12">
                  <Loader2 size={40} className="animate-spin text-[#34C759]" />
                  <p className="text-sm font-extrabold text-white uppercase tracking-wider">
                    Memindai nilai gizi kemasan...
                  </p>
                  <p className="text-xs text-gray-400 max-w-xs">
                    Kecerdasan Buatan Google Gemini sedang melakukan ekspresi, kalkulasi, serta mendaftar saran alternatif.
                  </p>
                </div>
              )}

              {/* Scan Error state */}
              {scanProductError && (
                <div className="bg-red-500/10 text-red-400 border border-red-500/20 p-4 rounded-2xl text-xs font-semibold leading-relaxed mb-4 text-center">
                  {scanProductError}
                  <button
                    type="button"
                    onClick={() => { setScanProductError(null); setScanProductResult(null); }}
                    className="block text-xs text-white underline mx-auto mt-2 font-bold cursor-pointer"
                  >
                    Coba Ulangi
                  </button>
                </div>
              )}

              {/* Success Result View */}
              {scanProductResult && (
                <div className="flex flex-col gap-5 animate-fadeIn">
                  {/* Card 1: Top basic description */}
                  <div className="bg-white/5 rounded-3xl p-5 border border-white/10 flex items-center gap-4">
                    {scanProductImage && (
                      <img src={scanProductImage} alt="Product scanned" className="w-[72px] h-[72px] rounded-2xl object-cover shrink-0 border border-white/10" />
                    )}
                    <div className="min-w-0 flex-1">
                      <span className="text-[10px] bg-[#34C759]/10 text-[#30D158] font-black uppercase tracking-wider px-2 py-0.5 rounded-full select-none inline-block">
                        {scanProductResult.jenis || "Pangan"}
                      </span>
                      <h4 className="text-lg font-bold text-white truncate mt-1 leading-none">{scanProductResult.namaProduk}</h4>
                      <p className="text-xs text-gray-400 mt-2 font-mono">Porsi Saji: {scanProductResult.porsi || "Secukupnya"}</p>
                    </div>
                  </div>

                  {/* Card 2: circular Health score + Advisory text */}
                  <div className="bg-white/5 rounded-3xl p-5 border border-white/10 grid grid-cols-1 md:grid-cols-3 gap-5 items-center">
                    <div className="flex flex-col items-center text-center md:border-r md:border-white/10 md:pr-4">
                      {/* Health Score Gauge */}
                      <div className="relative w-24 h-24 flex items-center justify-center">
                        <svg className="w-24 h-24 transform -rotate-90">
                          <circle cx="48" cy="48" r="40" stroke="rgba(255,255,255,0.05)" strokeWidth="8" fill="transparent" />
                          <circle
                            cx="48"
                            cy="48"
                            r="40"
                            stroke={scanProductResult.skorKesehatan >= 7 ? "#34C759" : scanProductResult.skorKesehatan >= 5 ? "#FF9F0A" : "#FF3B30"}
                            strokeWidth="8"
                            fill="transparent"
                            strokeDasharray="251.2"
                            strokeDashoffset={251.2 - (251.2 * scanProductResult.skorKesehatan) / 10}
                            strokeLinecap="round"
                            className="transition-all duration-300"
                          />
                        </svg>
                        <div className="absolute flex flex-col items-center">
                          <span className="text-2xl font-black text-white">{scanProductResult.skorKesehatan}</span>
                          <span className="text-[8px] text-gray-400 font-bold uppercase leading-none">dari 10</span>
                        </div>
                      </div>
                      <span className="text-xs font-extrabold uppercase mt-2 text-white">SKOR KESEHATAN</span>
                    </div>

                    <div className="md:col-span-2">
                      <h5 className="text-xs text-[#30D158] font-extrabold uppercase tracking-wider mb-1">Analisis Bahaya Jangka Panjang</h5>
                      <p className="text-xs text-gray-300 leading-relaxed font-sans">{scanProductResult.analisisBahaya}</p>
                    </div>
                  </div>

                  {/* Card 3: colored warning pills panel */}
                  <div className="bg-white/5 rounded-3xl p-5 border border-white/10 space-y-3.5">
                    <h5 className="text-xs text-gray-400 font-extrabold uppercase tracking-wide">Indikator Kandungan Utama</h5>
                    <div className="flex flex-wrap gap-2.5">
                      {scanProductResult.indikatorKandungan?.map((item: any, id: number) => {
                        const styleMap: Record<string, string> = {
                          red: "bg-[#FF3B30]/10 text-[#FF453A] border-[#FF3B30]/25",
                          amber: "bg-[#FF9F0A]/10 text-[#FF9F0A] border-[#FF9F0A]/25",
                          green: "bg-[#34C759]/10 text-[#30D158] border-[#34C759]/25",
                          gray: "bg-white/10 text-gray-400 border-white/15"
                        };
                        return (
                          <div
                            key={id} 
                            className={`px-3 py-2 rounded-xl text-xs border flex items-center gap-2 shrink-0 ${styleMap[item.warna || "gray"]}`}
                          >
                            <span className="font-bold">{item.nutrisi}:</span>
                            <span className="font-mono font-extrabold">{item.jumlah}</span>
                            <span className="text-[10px] uppercase font-black tracking-wide border-l border-current pl-1.5 leading-none">
                              {item.level}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Card 4: Diet suitability list + Alternatif Sehat */}
                  <div className="bg-white/5 rounded-3xl p-5 border border-white/10 space-y-4">
                    <div>
                      <h5 className="text-xs text-[#30D158] font-extrabold uppercase tracking-wide mb-2.5">Kesesuaian Jenis Diet</h5>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        {scanProductResult.kesesuaianDiet && Object.entries(scanProductResult.kesesuaianDiet).map(([key, val]) => (
                          <div key={key} className="flex items-center gap-2 text-gray-300 font-medium font-sans">
                            <span className={val ? "text-[#30D158]" : "text-[#FF453A]"}>{val ? "✕" : "✗"}</span>
                            <span>{key}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="border-t border-white/10 pt-4">
                      <h5 className="text-xs text-amber-400 font-extrabold uppercase tracking-wide mb-1.5 flex items-center gap-1">
                        <Sparkles size={11} /> Alternatif Sehat Buatan Rumah
                      </h5>
                      <p className="text-xs text-gray-300 leading-relaxed font-sans">{scanProductResult.alternatifSehat}</p>
                    </div>
                  </div>

                  {/* Actions buttons bottom sheet */}
                  <div className="flex flex-col gap-3 py-4">
                    <button
                      type="button"
                      onClick={() => addScanProductToCalorieLog(scanProductResult)}
                      className="w-full h-12 bg-gradient-to-r from-[#34C759] to-[#30D158] text-white text-sm font-bold rounded-2xl flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-[#34C759]/25 hover:brightness-[103%]"
                    >
                      <Plus size={16} />
                      <span>Tambahkan ke Log Program</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => { setScanProductResult(null); setScanProductImage(null); }}
                      className="w-full h-11 bg-white/5 hover:bg-white/10 text-white text-xs font-bold rounded-2xl flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Camera size={13} />
                      <span>Ulangi Scan Baru</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Native Bottom Sheet component for Cooking Level Selection */}
      <AnimatePresence>
        {showCookingLevelSelector && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowCookingLevelSelector(false)}
              className="fixed inset-0 bg-black/40 z-[999] backdrop-blur-xs"
            />
            {/* Sheet */}
            <motion.div
              initial={{ translateY: "100%" }}
              animate={{ translateY: 0 }}
              exit={{ translateY: "100%" }}
              transition={{ duration: 0.28, ease: [0.25, 0.46, 0.45, 0.94] }}
              className="fixed bottom-0 left-0 right-0 max-w-2xl mx-auto bg-white rounded-t-[30px] shadow-2xl z-[1000] overflow-hidden pb-ios-safe"
            >
              <div className="flex flex-col w-full">
                {/* Drag Handle indicator */}
                <div className="w-full flex justify-center py-3">
                  <div className="w-9 h-1.5 bg-[#E5E5EA] rounded-full" />
                </div>
                
                {/* Scrollable Container */}
                <div className="px-6 pb-8 pt-2">
                  <h3 className="text-center text-[17px] font-extrabold text-[#1C1C1E] font-sans">
                    Pilih Level Koki Anda
                  </h3>
                  <p className="text-center text-xs text-[#8E8E93] max-w-xs mx-auto leading-relaxed mt-1 mb-6 font-sans">
                    Sesuaikan level kemahiran memasakmu untuk mendapatkan rekomendasi porsi resep masakan yang personal.
                  </p>

                  <div className="flex flex-col gap-3 font-sans">
                    {[
                      { l: "Pemula", d: "Baru belajar memasak resep dasar nusantara dengan bumbu minimal." },
                      { l: "Menengah", d: "Sudah mahir meramu aneka tumisan, presto, gulai, dan soto tradisional." },
                      { l: "Ahli", d: "Profesional dengan teknik tinggi, pandai memodifikasi kelezatan bumbu warisan leluhur." }
                    ].map((item) => (
                      <button
                        key={item.l}
                        onClick={() => handleUpdateCookingLevel(item.l)}
                        className={`w-full p-4 rounded-2xl border text-left flex flex-col gap-1 cursor-pointer transition-all focus:outline-none ${
                          (profileDoc?.cookingLevel || "Pemula") === item.l
                            ? "border-[#34C759] bg-[#E8F8ED] ring-1 ring-[#34C759]"
                            : "border-[#E5E5EA] hover:bg-gray-50 bg-white"
                        }`}
                      >
                        <span className="text-sm font-extrabold text-[#1C1C1E]">{item.l}</span>
                        <span className="text-xs text-[#6D6D72] leading-snug">{item.d}</span>
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={() => setShowCookingLevelSelector(false)}
                    className="w-full h-12 bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[#1C1C1E] font-bold text-sm tracking-wide rounded-2xl flex items-center justify-center mt-6 focus:outline-none cursor-pointer transition-colors"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Native Dialogue Alert for Unsaved Changes */}
      <AnimatePresence>
        {showUnsavedWarning && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/40 z-[1001] backdrop-blur-xs"
            />
            {/* Circular modal style dialogue standard for native alerts */}
            <div className="fixed inset-0 z-[1002] flex items-center justify-center p-6">
              <motion.div
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.92 }}
                className="w-full max-w-sm bg-white/90 backdrop-blur-xl rounded-[20px] shadow-2xl p-6 text-center border border-gray-150 flex flex-col font-sans"
              >
                <div className="w-12 h-12 rounded-full bg-[#FF3B30]/10 text-[#FF3B30] border border-[#FF3B30]/20 flex items-center justify-center mx-auto mb-4">
                  <span className="text-xl font-bold font-sans">!</span>
                </div>
                <h4 className="text-[17px] font-extrabold text-[#1C1C1E] leading-snug">Perubahan Belum Disimpan</h4>
                <p className="text-xs text-[#8E8E93] leading-relaxed mt-2 mb-6">
                  Apakah Anda yakin ingin membatalkan penyuntingan? Data baru Anda akan hilang nirkabel secara permanen.
                </p>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => {
                      // Discard changes
                      setIsProfileFormDirty(false);
                      setShowUnsavedWarning(false);
                      if (pendingBackAction === "profile") {
                        setProfileSubPage("profile");
                      } else {
                        // Any other screen
                        setProfileSubPage(null);
                      }
                      setPendingBackAction(null);
                    }}
                    className="h-11.5 rounded-xl border border-[#E5E5EA] bg-white text-[#FF3B30] font-bold text-xs hover:bg-[#FF3B30]/5 cursor-pointer focus:outline-none transition-colors"
                  >
                    Buang
                  </button>
                  <button
                    onClick={() => {
                      setShowUnsavedWarning(false);
                      setPendingBackAction(null);
                    }}
                    className="h-11.5 rounded-xl bg-[#34C759] text-white font-bold text-xs hover:bg-[#2db04e] cursor-pointer focus:outline-none transition-all shadow-sm"
                  >
                    Lanjutkan Edit
                  </button>
                </div>
              </motion.div>
            </div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
