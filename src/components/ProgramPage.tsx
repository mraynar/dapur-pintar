import React, { useState, useEffect, useRef } from "react";
import { 
  Calendar, 
  Flame, 
  Activity, 
  Sparkles, 
  TrendingUp, 
  Send, 
  Loader2, 
  Plus, 
  Trash2, 
  Camera, 
  CheckCircle, 
  Circle, 
  Info, 
  ChevronRight, 
  ChevronLeft,
  Utensils,
  BookOpen,
  User as UserIcon,
  Heart,
  AlertCircle
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import FloatingAssistant from "./FloatingAssistant";
import CameraModal from "./CameraModal";
import { auth, db } from "../lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";

interface Meal {
  type: string;
  name: string;
  calories: number;
  protein: string;
  carbs: string;
  fat: string;
}

interface DayPlan {
  day: number;
  meals: Meal[];
}

interface MealPlan {
  mealPlan: DayPlan[];
}

export default function ProgramPage() {
  // Authentication & Dynamic Hydration State
  const [user, setUser] = useState<any>(null);

  // 1. BMI & Body Metrics Input State
  const [height, setHeight] = useState<number | "">("");
  const [weight, setWeight] = useState<number | "">("");
  const [age, setAge] = useState<number | "">("");
  const [gender, setGender] = useState<"pria" | "wanita">("pria");
  const [activityLevel, setActivityLevel] = useState<string>("moderate");
  const [mode, setMode] = useState<"diet" | "maintain" | "bulking">("maintain");
  
  // BMI & Calorie Calculation Results State
  const [bmiResult, setBmiResult] = useState<{
    bmi: number;
    category: string;
    idealWeight: number;
    bmr: number;
    tdee: number;
    dietCal: number;
    maintainCal: number;
    bulkingCal: number;
  } | null>(null);

  // Onboarding Preference State
  const [hasPlan, setHasPlan] = useState(false);
  const [goal, setGoal] = useState("Hidup Sehat");
  const [calories, setCalories] = useState<number | "">("");
  const [duration, setDuration] = useState(7);
  const [mealsPerDay, setMealsPerDay] = useState(3);
  const [restrictions, setRestrictions] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorPlan, setErrorPlan] = useState<string | null>(null);

  // Backwards compatible references with state aliases:
  const [showForm, setShowForm] = useState(true);
  const targetCalories = calories.toString();
  const setTargetCalories = (val: string) => setCalories(val === "" ? "" : Number(val));

  // Active Plan States
  const [mealPlan, setMealPlan] = useState<any>(null);
  const [activeDay, setActiveDay] = useState(1);
  const [consumedMeals, setConsumedMeals] = useState<string[]>([]); // "day-mealindex" combinations
  
  // Calorie Tracker States
  const [dailyGoal, setDailyGoal] = useState(0);
  const [calorieLogs, setCalorieLogs] = useState<{ id: string; name: string; calories: number }[]>([]);
  const [newLogName, setNewLogName] = useState("");
  const [newLogCal, setNewLogCal] = useState<number | "">("");

  // Scan Meal Vision States (Revision C3)
  const [selectedPreviewImage, setSelectedPreviewImage] = useState<string | null>(null);
  const [selectedMimeType, setSelectedMimeType] = useState<string>("image/jpeg");
  const [isScanning, setIsScanning] = useState(false);
  const [scannedResult, setScannedResult] = useState<{ name: string; portion?: string; calories: number; protein: string; carbs: string; fat: string } | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  // New action sheet bottom sheet & live camera overlay states
  const [showProgramPhotoPicker, setShowProgramPhotoPicker] = useState(false);
  const [showProgramCamera, setShowProgramCamera] = useState(false);

  // Vision Inline Editable Fields (Revision C3)
  const [editName, setEditName] = useState("");
  const [editPortion, setEditPortion] = useState("");
  const [editCalories, setEditCalories] = useState<number | "">("");
  const [editProtein, setEditProtein] = useState("");
  const [editCarbs, setEditCarbs] = useState("");
  const [editFat, setEditFat] = useState("");

  // Chat Assistant States
  const [chatMessage, setChatMessage] = useState("");
  const [chatHistory, setChatHistory] = useState<{ sender: "user" | "ai"; text: string }[]>([
    { sender: "ai", text: "Halo! Saya pendamping program makanan sehat Anda. Ada yang bisa saya bantu terkait menu diet Anda hari ini?" }
  ]);
  const [isChatLoading, setIsChatLoading] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Calculate Mifflin & Broca Scientific Formula Metrics
  const calculateAndSetMetrics = (h: number, w: number, a: number, g: "pria" | "wanita", act: string) => {
    if (!h || !w || !a) return null;
    const bmi = w / ((h / 100) ** 2);
    let category = "Obesitas";
    if (bmi < 18.5) category = "Kekurangan Berat Badan";
    else if (bmi < 25) category = "Berat Badan Ideal";
    else if (bmi < 30) category = "Kelebihan Berat Badan";

    const idealWeight = g === "pria"
      ? (h - 100) - ((h - 100) * 0.1)
      : (h - 100) - ((h - 100) * 0.15);

    const bmr = g === "pria"
      ? (10 * w) + (6.25 * h) - (5 * a) + 5
      : (10 * w) + (6.25 * h) - (5 * a) - 161;

    const multipliers: Record<string, number> = {
      sedentary: 1.2,
      light: 1.375,
      moderate: 1.55,
      active: 1.725,
      veryActive: 1.9
    };
    const factor = multipliers[act] || 1.55;
    const tdee = bmr * factor;

    return {
      bmi: parseFloat(bmi.toFixed(1)),
      category,
      idealWeight: Math.round(idealWeight),
      bmr: Math.round(bmr),
      tdee: Math.round(tdee),
      dietCal: Math.round(tdee - 500),
      maintainCal: Math.round(tdee),
      bulkingCal: Math.round(tdee + 300)
    };
  };

  // Safe localStorage reading helper
  const safeGetStorage = (key: string, fallback: any = null) => {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch {
      localStorage.removeItem(key); // Clear corrupt data
      return fallback;
    }
  };

  const [pageReady, setPageReady] = useState(false);
  const [pageError, setPageError] = useState<string | null>(null);

  // Auth synchronization & hydration
  useEffect(() => {
    try {
      // Attempt to restore new meal plan keys first
      const newSavedPlan = safeGetStorage("dp_meal_plan", null);
      if (newSavedPlan && (newSavedPlan.days || newSavedPlan.mealPlan || newSavedPlan.length > 0)) {
        setMealPlan(newSavedPlan);
        setHasPlan(true);
        setShowForm(false);
      } else {
        const legacySavedPlan = safeGetStorage("dapurpintar_mealplan", null);
        if (legacySavedPlan) {
          setMealPlan(legacySavedPlan);
          setHasPlan(true);
          setShowForm(false);
        } else {
          setShowForm(true);
        }
      }

      const savedProgram = safeGetStorage("dp_program", null);
      if (savedProgram) {
        if (savedProgram.goal) setGoal(savedProgram.goal);
        if (savedProgram.targetCalories) setCalories(Number(savedProgram.targetCalories) || "");
        if (savedProgram.duration) setDuration(Number(savedProgram.duration) || 7);
        if (savedProgram.mealsPerDay) setMealsPerDay(Number(savedProgram.mealsPerDay) || 3);
        if (savedProgram.restrictions) setRestrictions(savedProgram.restrictions);
      }

      const savedMetrics = safeGetStorage("dapurpintar_body_metrics", null);
      if (savedMetrics) {
        setHeight(savedMetrics.height || 170);
        setWeight(savedMetrics.weight || 65);
        setAge(savedMetrics.age || 25);
        setGender(savedMetrics.gender || "pria");
        setActivityLevel(savedMetrics.activityLevel || "moderate");
        const computed = calculateAndSetMetrics(savedMetrics.height, savedMetrics.weight, savedMetrics.age, savedMetrics.gender, savedMetrics.activityLevel);
        if (computed) {
          setBmiResult(computed);
        }
      }

      const savedMode = localStorage.getItem("dapurpintar_mode");
      if (savedMode) {
        setMode(savedMode as any);
      }

      const savedConsumed = safeGetStorage("dapurpintar_consumed_meals", []);
      setConsumedMeals(savedConsumed);

      const savedGoal = localStorage.getItem("dapurpintar_daily_goal");
      if (savedGoal) {
        setDailyGoal(Number(savedGoal));
      }

      const savedLogs = safeGetStorage("dapurpintar_calorie_logs", []);
      setCalorieLogs(savedLogs);

      const savedGoalName = localStorage.getItem("dapurpintar_goal");
      if (savedGoalName) {
        setGoal(savedGoalName);
      }

      setPageReady(true);
    } catch (err: any) {
      console.error("Program page init error:", err);
      setPageError("Terjadi kesalahan saat memuat halaman harian. Ketuk untuk mencoba lagi.");
      setPageReady(true);
    }

    let unsubscribe = () => {};
    if (auth) {
      unsubscribe = onAuthStateChanged(auth, async (u) => {
        setUser(u);
        if (u && db) {
          try {
            const userDocRef = doc(db, "users", u.uid);
            const userSnap = await getDoc(userDocRef);
            if (userSnap.exists()) {
              const data = userSnap.data();
              if (data.bodyMetrics) {
                const metrics = data.bodyMetrics;
                setHeight(metrics.height || 170);
                setWeight(metrics.weight || 65);
                setAge(metrics.age || 25);
                setGender(metrics.gender || "pria");
                setActivityLevel(metrics.activityLevel || "moderate");
                const computed = calculateAndSetMetrics(metrics.height, metrics.weight, metrics.age, metrics.gender, metrics.activityLevel);
                if (computed) {
                  setBmiResult(computed);
                }
              }
              if (data.mode) {
                setMode(data.mode);
              }
            }
          } catch (e) {
            console.error(e);
          }
        }
      });
    }
    return () => unsubscribe();
  }, []);

  const saveToLocal = (key: string, data: any) => {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
      console.error(e);
    }
  };

  const syncMealLogsWithStorage = (logs: { id: string; name: string; calories: number }[]) => {
    saveToLocal("dapurpintar_calorie_logs", logs);
    
    // Map to dp_meal_log format
    const todayStr = new Date().toISOString().split("T")[0];
    const mapped = logs.map(log => {
      let source = "manual";
      let type = "Snack";
      
      if (log.id.startsWith("meal-")) {
        source = "plan";
        type = log.name.toLowerCase().includes("sarapan") ? "Breakfast" : (log.name.toLowerCase().includes("malam") ? "Dinner" : "Lunch");
      } else if (log.id.startsWith("scanned-")) {
        source = "vision";
        type = "Lunch";
      }
      
      return {
        date: todayStr,
        mealName: log.name,
        calories: log.calories,
        type,
        source
      };
    });
    
    saveToLocal("dp_meal_log", mapped);
  };

  // BMI Hitung Trigger
  const handleCalculateBMI = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!height || !weight || !age) return;

    const computed = calculateAndSetMetrics(Number(height), Number(weight), Number(age), gender, activityLevel);
    if (!computed) return;

    setBmiResult(computed);

    const metricsPayload = {
      height: Number(height),
      weight: Number(weight),
      age: Number(age),
      gender,
      activityLevel
    };
    saveToLocal("dapurpintar_body_metrics", metricsPayload);

    // Update active calorie target for tracker immediately
    const updatedCalories = mode === "diet" ? computed.dietCal : (mode === "bulking" ? computed.bulkingCal : computed.maintainCal);
    setCalories(updatedCalories);
    setDailyGoal(updatedCalories);
    saveToLocal("dapurpintar_daily_goal", updatedCalories);

    if (user && db) {
      try {
        const userDocRef = doc(db, "users", user.uid);
        await setDoc(userDocRef, {
          bodyMetrics: metricsPayload,
          mode: mode
        }, { merge: true });
      } catch (err) {
        console.error("Failed to save metrics to Firestore:", err);
      }
    }
  };

  // Dynamic Mode Toggle switch
  const handleModeChange = async (newMode: "diet" | "maintain" | "bulking") => {
    setMode(newMode);
    localStorage.setItem("dapurpintar_mode", newMode);

    if (bmiResult) {
      const updatedCalories = newMode === "diet" ? bmiResult.dietCal : (newMode === "bulking" ? bmiResult.bulkingCal : bmiResult.maintainCal);
      setCalories(updatedCalories);
      setDailyGoal(updatedCalories);
      localStorage.setItem("dapurpintar_daily_goal", String(updatedCalories));
    }

    if (user && db) {
      try {
        const userDocRef = doc(db, "users", user.uid);
        await setDoc(userDocRef, { mode: newMode }, { merge: true });
      } catch (err) {
        console.error("Firestore mode update failed:", err);
      }
    }
  };

  const handleGeneratePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsGenerating(true);
    setErrorPlan(null);

    const programData = { goal, targetCalories, duration, mealsPerDay, restrictions };
    localStorage.setItem("dp_program", JSON.stringify({ ...programData, createdAt: Date.now() }));

    try {
        let userProfileString = "";
        if (height && weight && age) {
          const bmiVal = (Number(weight) / ((Number(height) / 100) ** 2)).toFixed(1);
          userProfileString = `User profile: ${age} tahun, ${gender}, TB ${height}cm, BB ${weight}kg, BMI ${bmiVal} (${bmiResult?.category || "ideal"}), target kalori harian ${targetCalories} kkal, level aktivitas: ${activityLevel}, mode target: ${mode}. Buat rencana menu yang sangat personal dan selaras dengan kalori ini.`;
        }

        const res = await fetch("/api/generate-meal-plan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            goal,
            targetCalories,
            duration,
            mealsPerDay,
            restrictions,
            userProfile: userProfileString
          })
        });

        if (!res.ok) {
          throw new Error("Gagal menyusun program. Silakan coba lagi.");
        }

        const data = await res.json();
        if (!data || !data.days || data.days.length === 0) {
          throw new Error("Format Meal Plan AI tidak didukung.");
        }

        localStorage.setItem("dp_meal_plan", JSON.stringify(data));
        setMealPlan(data);
        setShowForm(false);
        setHasPlan(true);
        setActiveDay(1);
    } catch (err: any) {
      console.error(err);
      setErrorPlan(err.message || "Gagal membuat program. Coba sesuaikan preferensi Anda.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleResetPlan = () => {
    if (confirm("Apakah Anda yakin ingin menyusun ulang rencana program makan Anda?")) {
      setHasPlan(false);
      setMealPlan(null);
      setConsumedMeals([]);
      setCalorieLogs([]);
      setShowForm(true);
      localStorage.removeItem("dapurpintar_mealplan");
      localStorage.removeItem("dapurpintar_consumed_meals");
      localStorage.removeItem("dapurpintar_calorie_logs");
      localStorage.removeItem("dp_meal_log");
      localStorage.removeItem("dp_meal_plan");
      localStorage.removeItem("dp_program");
    }
  };

  const toggleMealConsumed = (day: number, mealIndex: number, caloriesOfMeal: number, mealName: string) => {
    const key = `${day}-${mealIndex}`;
    let updated;
    if (consumedMeals.includes(key)) {
      updated = consumedMeals.filter(k => k !== key);
      const matchIndex = calorieLogs.findIndex(log => log.name === `[Plan] ${mealName}`);
      if (matchIndex !== -1) {
        const updatedLogs = [...calorieLogs];
        updatedLogs.splice(matchIndex, 1);
        setCalorieLogs(updatedLogs);
        syncMealLogsWithStorage(updatedLogs);
      }
    } else {
      updated = [...consumedMeals, key];
      const newLog = {
        id: `meal-${day}-${mealIndex}-${Date.now()}`,
        name: `[Plan] ${mealName}`,
        calories: caloriesOfMeal
      };
      const updatedLogs = [...calorieLogs, newLog];
      setCalorieLogs(updatedLogs);
      syncMealLogsWithStorage(updatedLogs);
    }
    setConsumedMeals(updated);
    saveToLocal("dapurpintar_consumed_meals", updated);
  };

  const handleAddManualCalorie = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLogName.trim() || !newLogCal) return;

    const newLog = {
      id: `manual-${Date.now()}`,
      name: newLogName.trim(),
      calories: Number(newLogCal)
    };

    const updated = [...calorieLogs, newLog];
    setCalorieLogs(updated);
    syncMealLogsWithStorage(updated);
    setNewLogName("");
    setNewLogCal("");
  };

  const handleDeleteCalorieLog = (id: string) => {
    const updated = calorieLogs.filter(log => log.id !== id);
    setCalorieLogs(updated);
    syncMealLogsWithStorage(updated);
  };

  // Image Scan confirmation flow (Revision C3)
  const handleImageScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      alert("Gambar terlalu besar, maksimal 10MB.");
      return;
    }

    setScanError(null);
    setScannedResult(null);
    setSelectedMimeType(file.type || "image/jpeg");

    const reader = new FileReader();
    reader.onloadend = () => {
      setSelectedPreviewImage(reader.result?.toString() || null);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleScanConfirmation = async () => {
    if (!selectedPreviewImage) return;

    setScanError(null);
    setIsScanning(true);
    setScannedResult(null);

    try {
      const rawBase64 = selectedPreviewImage.split(",")[1];
      const cleanBase64 = rawBase64.replace(/\s/g, '');

      // Fetch from our secure server-side endpoint
      const response = await fetch("/api/estimate-calories-vision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          image: cleanBase64,
          mimeType: selectedMimeType || "image/jpeg"
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('API Error:', errorData);
        throw new Error(errorData.error || `API error ${response.status}`);
      }

      const parsedData = await response.json();

      if (parsedData.items && parsedData.items.length > 0) {
        const first = parsedData.items[0];
        setScannedResult({
          name: first.name || "Hidangan Hasil Foto",
          portion: first.portion || "1 piring",
          calories: first.calories || parsedData.totalCalories || 250,
          protein: String(first.protein || 10).replace(/[^0-9]/g, "") + "g",
          carbs: String(first.carbs || 30).replace(/[^0-9]/g, "") + "g",
          fat: String(first.fat || 8).replace(/[^0-9]/g, "") + "g"
        });
      } else if (parsedData.totalCalories !== undefined) {
        setScannedResult({
          name: "Hidangan Hasil Foto",
          portion: "1 porsi",
          calories: parsedData.totalCalories || 250,
          protein: "10g",
          carbs: "30g",
          fat: "8g"
        });
      } else {
        throw new Error('Tidak ada kandungan makanan terdeteksi.');
      }
    } catch (inner: any) {
      console.error("Food image analysis failure:", inner);
      setScanError(inner.message || "Gagal menganalisis gizi.");
    } finally {
      setIsScanning(false);
      setSelectedPreviewImage(null);
    }
  };

  useEffect(() => {
    if (scannedResult) {
      setEditName(scannedResult.name);
      setEditPortion(scannedResult.portion || "1 piring");
      setEditCalories(scannedResult.calories);
      setEditProtein(scannedResult.protein);
      setEditCarbs(scannedResult.carbs);
      setEditFat(scannedResult.fat);
    }
  }, [scannedResult]);

  const handleLogScannedResult = () => {
    const newLog = {
      id: `scanned-${Date.now()}`,
      name: `${editName} (${editPortion})`,
      calories: Number(editCalories) || 200
    };
    const updated = [...calorieLogs, newLog];
    setCalorieLogs(updated);
    syncMealLogsWithStorage(updated);
    setScannedResult(null);
  };

  const handleChatSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatMessage.trim()) return;

    const userText = chatMessage.trim();
    const updatedHistory = [...chatHistory, { sender: "user" as const, text: userText }];
    setChatHistory(updatedHistory);
    setChatMessage("");
    setIsChatLoading(true);

    try {
      const res = await fetch("/api/program-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userText,
          history: updatedHistory,
          context: {
            goal,
            targetCalories: dailyGoal,
            restrictions
          }
        })
      });

      if (!res.ok) throw new Error("Asisten sedang sibuk.");
      const data = await res.json();
      setChatHistory([...updatedHistory, { sender: "ai", text: data.reply || "Maaf, silakan ulangi." }]);
    } catch (err) {
      setChatHistory([...updatedHistory, { sender: "ai", text: "Maaf, koneksi asisten terputus. Silakan ajukan ulang pertanyaan Anda." }]);
    } finally {
      setIsChatLoading(false);
    }
  };

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory, isChatLoading]);

  // Daily nutrition aggregation targets & progress logs
  const totalConsumedCalories = calorieLogs.reduce((sum, item) => sum + item.calories, 0);
  const remainingCalories = Math.max(0, dailyGoal - totalConsumedCalories);
  const consumedPercentage = Math.min(100, Math.round((totalConsumedCalories / dailyGoal) * 100)) || 0;

  // Active Plan statistics safely guarded in case of null or wrapper object
  const daysListStats = mealPlan?.days || (Array.isArray(mealPlan) ? mealPlan : []);
  const currentDayPlan = daysListStats.find((d: any) => d.day === activeDay);
  const totalMealsInActiveDay = currentDayPlan?.meals?.length || 0;
  const consumedMealsInActiveDay = currentDayPlan?.meals?.filter((_, idx: number) => consumedMeals.includes(`${activeDay}-${idx}`)).length || 0;
  const currentDayProgressPercent = Math.round((consumedMealsInActiveDay / totalMealsInActiveDay) * 100) || 0;

  // Mode based dynamic macro structures
  const macroSplits = {
    diet: { protein: 0.35, carbs: 0.40, fat: 0.25 },
    maintain: { protein: 0.25, carbs: 0.50, fat: 0.25 },
    bulking: { protein: 0.30, carbs: 0.50, fat: 0.20 }
  };
  const activeSplit = macroSplits[mode] || macroSplits.maintain;

  const targetProtein = Math.round((dailyGoal * activeSplit.protein) / 4) || 120;
  const targetCarbs = Math.round((dailyGoal * activeSplit.carbs) / 4) || 250;
  const targetFat = Math.round((dailyGoal * activeSplit.fat) / 9) || 55;

  let consumedProtein = 0;
  let consumedCarbs = 0;
  let consumedFat = 0;

  if (currentDayPlan?.meals) {
    currentDayPlan.meals.forEach((meal, idx) => {
      if (consumedMeals.includes(`${activeDay}-${idx}`)) {
        const p = parseFloat(meal.protein?.replace(/[^0-9.]/g, "")) || 0;
        const c = parseFloat(meal.carbs?.replace(/[^0-9.]/g, "")) || 0;
        const f = parseFloat(meal.fat?.replace(/[^0-9.]/g, "")) || 0;
        consumedProtein += p;
        consumedCarbs += c;
        consumedFat += f;
      }
    });
  }

  consumedProtein = Math.round(consumedProtein);
  consumedCarbs = Math.round(consumedCarbs);
  consumedFat = Math.round(consumedFat);

  const proteinPercentage = Math.min(100, Math.round((consumedProtein / targetProtein) * 100)) || 0;
  const carbsPercentage = Math.min(100, Math.round((consumedCarbs / targetCarbs) * 100)) || 0;
  const fatPercentage = Math.min(100, Math.round((consumedFat / targetFat) * 100)) || 0;

  // Dynamic colors representing the calories track
  const modeColors = {
    diet: {
      primary: "#FF9500", // Soft Orange
      badge: "bg-orange-100 border-orange-150 text-orange-950",
      glowBg: "bg-orange-50/10"
    },
    maintain: {
      primary: "#34C759", // Leafy Green
      badge: "bg-green-100 border-green-150 text-green-950",
      glowBg: "bg-green-50/10"
    },
    bulking: {
      primary: "#007AFF", // Cobalt Blue
      badge: "bg-blue-100 border-blue-150 text-blue-950",
      glowBg: "bg-blue-50/10"
    }
  };

  const currentTheme = modeColors[mode] || modeColors.maintain;

  // Render guard — show spinner while initializing, NEVER blank
  if (!pageReady) {
    return (
      <div className="flex items-center justify-center h-64 bg-[#F2F2F7] min-h-[400px] rounded-3xl">
        <Loader2 size={36} className="animate-spin text-[#34C759]" strokeWidth={2.5} />
      </div>
    );
  }

  if (pageError) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4 px-8 text-center bg-[#F2F2F7] min-h-[400px] rounded-3xl">
        <AlertCircle size={40} className="text-red-400" />
        <p className="text-gray-600 text-sm font-sans">{pageError}</p>
        <button
          onClick={() => { setPageError(null); setPageReady(false); window.location.reload(); }}
          className="px-6 py-2 bg-[#34C759] text-white rounded-xl text-sm font-medium cursor-pointer"
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  return (
    <div id="program-page-root" className="w-full flex flex-col gap-6 select-none font-sans max-w-full sm:max-w-3xl lg:max-w-5xl mx-auto pb-12">
      
      {/* SECTION C1: Dynamic Body Metrics Calculator Card */}
      <div className="bg-white rounded-3xl border border-[#E5E5EA] shadow-sm p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-[#F2F2F7] pb-3">
          <div className="w-8 h-8 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600">
            <UserIcon size={18} />
          </div>
          <div>
            <h2 className="text-sm font-black text-[#1C1C1E] uppercase tracking-wider">Profil Tubuhmu</h2>
            <p className="text-[10px] text-[#AEAEB2] font-black uppercase mt-0.5 tracking-wider">BMI, BMR & Mifflins Energy</p>
          </div>
        </div>

        <form onSubmit={handleCalculateBMI} className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div>
            <label className="block text-[10px] font-bold text-[#AEAEB2] uppercase mb-1">TB (cm)</label>
            <input
              type="number"
              placeholder="170"
              value={height}
              onChange={(e) => setHeight(e.target.value !== "" ? Number(e.target.value) : "")}
              className="w-full text-xs font-bold bg-[#F2F2F7] rounded-xl px-3 py-2.5 text-[#1C1C1E] focus:outline-none focus:ring-2 focus:ring-green-400 placeholder-gray-400"
              required
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-[#AEAEB2] uppercase mb-1">BB (kg)</label>
            <input
              type="number"
              placeholder="65"
              value={weight}
              onChange={(e) => setWeight(e.target.value !== "" ? Number(e.target.value) : "")}
              className="w-full text-xs font-bold bg-[#F2F2F7] rounded-xl px-3 py-2.5 text-[#1C1C1E] focus:outline-none focus:ring-2 focus:ring-green-400 placeholder-gray-400"
              required
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-[#AEAEB2] uppercase mb-1">Usia (thn)</label>
            <input
              type="number"
              placeholder="25"
              value={age}
              onChange={(e) => setAge(e.target.value !== "" ? Number(e.target.value) : "")}
              className="w-full text-xs font-bold bg-[#F2F2F7] rounded-xl px-3 py-2.5 text-[#1C1C1E] focus:outline-none focus:ring-2 focus:ring-green-400 placeholder-gray-400"
              required
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-[#AEAEB2] uppercase mb-1">Kelamin</label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value as any)}
              className="w-full text-xs font-semibold bg-[#F2F2F7] rounded-xl px-2 py-2.5 text-[#1C1C1E] focus:outline-none focus:ring-2 focus:ring-green-400"
            >
              <option value="pria">Pria</option>
              <option value="wanita">Wanita</option>
            </select>
          </div>

          <div className="col-span-2">
            <label className="block text-[10px] font-bold text-[#AEAEB2] uppercase mb-1">Aktivitas Fisik</label>
            <select
              value={activityLevel}
              onChange={(e) => setActivityLevel(e.target.value)}
              className="w-full text-xs font-semibold bg-[#F2F2F7] rounded-xl px-3 py-2.5 text-[#1C1C1E] focus:outline-none focus:ring-2 focus:ring-green-400"
            >
              <option value="sedentary">Sedentary (Kerja Kantoran)</option>
              <option value="light">Ringan (Olahraga 1-3x/mgg)</option>
              <option value="moderate">Sedang (Olahraga 3-5x/mgg)</option>
              <option value="active">Aktif (Olahraga 6-7x/mgg)</option>
              <option value="veryActive">Sangat Aktif (Atlet/Fisik Berat)</option>
            </select>
          </div>

          <div className="col-span-2 flex items-end">
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#34C759] text-white text-xs font-bold shadow-md shadow-[#34C759]/20 hover:bg-[#2fb350] transition-colors cursor-pointer outline-none"
            >
              Hitung Profil Tubuh
            </button>
          </div>
        </form>

        {/* Display BMI and Mifflin Energy calculation outcomes */}
        {bmiResult && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-4 bg-slate-50 border border-[#E5E5EA] rounded-2xl space-y-4"
          >
            {/* BMI status scale gauge */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-[#353535]">
                <span>Indeks Massa Tubuh (BMI)</span>
                <span className="font-extrabold text-green-700">{bmiResult.bmi} — {bmiResult.category}</span>
              </div>
              <div className="relative w-full h-2.5 rounded-full bg-gradient-to-r from-blue-400 via-green-400 to-red-400">
                <div 
                  className="absolute -top-1 w-4 h-4 rounded-full bg-white border-2 border-slate-800 shadow-sm transition-all"
                  style={{ left: `${Math.min(95, Math.max(5, ((bmiResult.bmi - 15) / 20) * 100))}%` }}
                />
              </div>
              <p className="text-[10px] text-[#AEAEB2] font-semibold text-center italic">Berat ideal berdasarkan tinggimu: {bmiResult.idealWeight - 3} – {bmiResult.idealWeight + 3} kg (Rumus Broca)</p>
            </div>

            {/* Recommendations stack */}
            <div className="grid grid-cols-3 gap-2.5 text-center pt-2">
              <div className="bg-orange-50 border border-orange-100 p-2 rounded-xl">
                <span className="text-[9px] font-bold text-orange-800 uppercase block">Diet Defisit</span>
                <span className="text-xs font-black block text-orange-950 mt-0.5">{bmiResult.dietCal} kkal</span>
              </div>
              <div className="bg-green-50 border border-green-100 p-2 rounded-xl">
                <span className="text-[9px] font-bold text-green-800 uppercase block">Maintain</span>
                <span className="text-xs font-black block text-green-950 mt-0.5">{bmiResult.maintainCal} kkal</span>
              </div>
              <div className="bg-blue-50 border border-blue-100 p-2 rounded-xl">
                <span className="text-[9px] font-bold text-blue-800 uppercase block">Bulking Surplus</span>
                <span className="text-xs font-black block text-blue-950 mt-0.5">{bmiResult.bulkingCal} kkal</span>
              </div>
            </div>

            {/* Micro macro dynamic splits */}
            <div className="space-y-1.5 pt-1">
              <span className="text-[10px] text-slate-500 font-bold uppercase block tracking-wider text-center">Rekomendasi Makro Split ({mode.toUpperCase()} MODE)</span>
              <div className="w-full h-3 rounded-full flex overflow-hidden shadow-xs">
                <div style={{ width: `${activeSplit.protein * 100}%` }} className="bg-[#FF9F0A] h-full" title="Protein" />
                <div style={{ width: `${activeSplit.carbs * 100}%` }} className="bg-[#0A84FF] h-full" title="Karbohidrat" />
                <div style={{ width: `${activeSplit.fat * 100}%` }} className="bg-[#FF375F] h-full" title="Lemak" />
              </div>
              <div className="flex justify-between text-[10px] font-mono text-gray-500 font-semibold px-2">
                <span>P: {targetProtein}g ({Math.round(activeSplit.protein * 100)}%)</span>
                <span>K: {targetCarbs}g ({Math.round(activeSplit.carbs * 100)}%)</span>
                <span>L: {targetFat}g ({Math.round(activeSplit.fat * 100)}%)</span>
              </div>
            </div>
          </motion.div>
        )}
      </div>

      {/* SECTION C2: Target Mode Segment Toggles */}
      <div className="bg-white rounded-3xl border border-[#E5E5EA] shadow-sm p-4 text-center">
        <span className="text-[10px] text-[#AEAEB2] font-black uppercase tracking-wider block mb-2.5">Pilih Target Mode Kalori</span>
        <div className="grid grid-cols-3 gap-2 bg-[#F2F2F7] p-1.5 rounded-2xl border border-gray-100">
          <button
            onClick={() => handleModeChange("diet")}
            className={`py-2 px-3 rounded-xl transition-all flex flex-col items-center justify-center cursor-pointer outline-none ${
              mode === "diet" 
                ? "bg-amber-500 text-white shadow-soft font-black" 
                : "text-slate-600 hover:bg-slate-100 font-bold"
            }`}
          >
            <span className="text-xs">Diet</span>
            <span className="text-[9px] opacity-75 mt-0.5">Kurangi Lemak</span>
          </button>
          
          <button
            onClick={() => handleModeChange("maintain")}
            className={`py-2 px-3 rounded-xl transition-all flex flex-col items-center justify-center cursor-pointer outline-none ${
              mode === "maintain" 
                ? "bg-green-600 text-white shadow-soft font-black" 
                : "text-slate-600 hover:bg-slate-100 font-bold"
            }`}
          >
            <span className="text-xs">Maintain</span>
            <span className="text-[9px] opacity-75 mt-0.5">Jaga kestabilan</span>
          </button>

          <button
            onClick={() => handleModeChange("bulking")}
            className={`py-2 px-3 rounded-xl transition-all flex flex-col items-center justify-center cursor-pointer outline-none ${
              mode === "bulking" 
                ? "bg-blue-600 text-white shadow-soft font-black" 
                : "text-slate-600 hover:bg-slate-100 font-bold"
            }`}
          >
            <span className="text-xs">Bulking</span>
            <span className="text-[9px] opacity-75 mt-0.5">Sintesis Otot</span>
          </button>
        </div>
      </div>

      {/* 1. Daily Calorie Tracker Ring Interface with Dynamic Theme accents */}
      <div className="bg-white rounded-3xl border border-[#E5E5EA] shadow-sm p-5 space-y-6">
        <div className="flex items-center justify-between border-b border-[#F2F2F7] pb-3">
          <div className="flex items-center gap-2">
            <div 
              className="w-8 h-8 rounded-full flex items-center justify-center transition-colors"
              style={{ backgroundColor: `${currentTheme.primary}15`, color: currentTheme.primary }}
            >
              <Activity size={18} />
            </div>
            <div>
              <h2 className="text-sm font-black text-[#1C1C1E] uppercase tracking-wider">Ring Nutrisi & Kkal</h2>
              <p className="text-[10px] text-[#AEAEB2] font-black uppercase mt-0.5 tracking-wider">Modern Health Design System</p>
            </div>
          </div>
          <span className={`text-[9px] border px-2.5 py-1 rounded-full font-black uppercase tracking-wider select-none ${currentTheme.badge}`}>
            {goal} / {mode.toUpperCase()} MODE
          </span>
        </div>

        {/* Dashboard Grid Container */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
          {/* Fitness Double Activity Ring */}
          <div className="flex flex-col items-center justify-center relative bg-[#FAFAFC] rounded-2xl p-5 border border-[#F2F2F7]">
            <div className="relative w-36 h-36 flex items-center justify-center select-none">
              <svg className="w-36 h-36 transform -rotate-90">
                {/* Outer Activity Ring (Target Calories) */}
                <circle cx="72" cy="72" r="62" stroke={currentTheme.primary} strokeOpacity="0.08" strokeWidth="9" fill="transparent" />
                <circle
                  cx="72"
                  cy="72"
                  r="62"
                  stroke={currentTheme.primary}
                  strokeWidth="9"
                  fill="transparent"
                  strokeDasharray="389.5"
                  strokeDashoffset={389.5 - (389.5 * consumedPercentage) / 100}
                  className="transition-all duration-700 ease-out"
                  strokeLinecap="round"
                />

                {/* Inner Green Ring (Macros Completed) */}
                <circle cx="72" cy="72" r="50" stroke="#34C759" strokeOpacity="0.08" strokeWidth="9" fill="transparent" />
                <circle
                  cx="72"
                  cy="72"
                  r="50"
                  stroke="#34C759"
                  strokeWidth="9"
                  fill="transparent"
                  strokeDasharray="314.15"
                  strokeDashoffset={314.15 - (314.15 * Math.round((proteinPercentage + carbsPercentage + fatPercentage) / 3)) / 100}
                  className="transition-all duration-700 ease-out"
                  strokeLinecap="round"
                />
              </svg>
              
              <div className="absolute flex flex-col items-center justify-center text-center">
                <span className="text-[26px] font-black tracking-tight text-[#1C1C1E] font-sans">{totalConsumedCalories}</span>
                <span className="text-[8px] text-[#AEAEB2] font-black uppercase tracking-wider">KKAL MASUK</span>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-6 justify-between w-full border-t border-gray-100 pt-3 text-xs">
              <div className="text-center flex-1">
                <span className="text-[9px] text-[#AEAEB2] font-black uppercase">Target</span>
                <span className="block font-black text-sm text-[#1C1C1E] mt-0.5">{dailyGoal} kkal</span>
              </div>
              <div className="w-[1px] h-6 bg-gray-200" />
              <div className="text-center flex-1">
                <span className="text-[9px] text-[#AEAEB2] font-black uppercase">Sisa</span>
                <span className={`block font-black text-sm ${remainingCalories > 0 ? "text-[#34C759]" : "text-[#FF3B30]"} mt-0.5`}>
                  {remainingCalories} kkal
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <span className="text-[9px] text-[#AEAEB2] font-black uppercase tracking-wider block">Kecukupan Makro Hari Ini</span>
            
            {/* Protein Macro */}
            <div className="bg-[#FFF8F2] border border-[#FF9F0A]/10 rounded-2xl p-3 flex justify-between items-center select-none">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#FF9F0A]" />
                  <span className="text-xs font-black text-[#FF9F0A] uppercase tracking-wide">Protein</span>
                </div>
                <div className="flex items-baseline gap-1 font-mono leading-none">
                  <span className="text-sm font-black text-gray-800">{consumedProtein}g</span>
                  <span className="text-[10px] text-[#AEAEB2]">/ {targetProtein}g</span>
                </div>
              </div>
              <div className="text-right">
                <span className="text-xs font-black text-[#FF9F0A]">{proteinPercentage}%</span>
                <div className="w-16 h-1.5 bg-[#FF9F0A]/15 rounded-full mt-1 overflow-hidden">
                  <div className="h-full bg-[#FF9F0A] rounded-full transition-all duration-300" style={{ width: `${proteinPercentage}%` }} />
                </div>
              </div>
            </div>

            {/* Carbs Macro */}
            <div className="bg-[#F2F8FF] border border-[#0A84FF]/10 rounded-2xl p-3 flex justify-between items-center select-none">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#0A84FF]" />
                  <span className="text-xs font-black text-[#0A84FF] uppercase tracking-wide">Karbohidrat</span>
                </div>
                <div className="flex items-baseline gap-1 font-mono leading-none">
                  <span className="text-sm font-black text-gray-800">{consumedCarbs}g</span>
                  <span className="text-[10px] text-[#AEAEB2]">/ {targetCarbs}g</span>
                </div>
              </div>
              <div className="text-right">
                <span className="text-xs font-black text-[#0A84FF]">{carbsPercentage}%</span>
                <div className="w-16 h-1.5 bg-[#0A84FF]/15 rounded-full mt-1 overflow-hidden">
                  <div className="h-full bg-[#0A84FF] rounded-full transition-all duration-300" style={{ width: `${carbsPercentage}%` }} />
                </div>
              </div>
            </div>

            {/* Fat Macro */}
            <div className="bg-[#FFF2F5] border border-[#FF375F]/10 rounded-2xl p-3 flex justify-between items-center select-none">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#FF375F]" />
                  <span className="text-xs font-black text-[#FF375F] uppercase tracking-wide">Lemak</span>
                </div>
                <div className="flex items-baseline gap-1 font-mono leading-none">
                  <span className="text-sm font-black text-gray-800">{consumedFat}g</span>
                  <span className="text-[10px] text-[#AEAEB2]">/ {targetFat}g</span>
                </div>
              </div>
              <div className="text-right">
                <span className="text-xs font-black text-[#FF375F]">{fatPercentage}%</span>
                <div className="w-16 h-1.5 bg-[#FF375F]/15 rounded-full mt-1 overflow-hidden">
                  <div className="h-full bg-[#FF375F] rounded-full transition-all duration-300" style={{ width: `${fatPercentage}%` }} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* manual log items list */}
        <div className="border-t border-[#F2F2F7] pt-4.5 space-y-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-[#AEAEB2] font-black uppercase tracking-wider">Input Makanan Manual</span>
          </div>

          <form onSubmit={handleAddManualCalorie} className="flex gap-2 select-none">
            <input
              type="text"
              placeholder="Contoh: Apel, Roti Bakar..."
              value={newLogName}
              onChange={(e) => setNewLogName(e.target.value)}
              className="flex-1 text-xs bg-[#F2F2F7] border border-transparent rounded-xl px-3.5 py-3 text-[#1C1C1E] focus:outline-none focus:ring-2 focus:ring-green-400 focus:bg-white placeholder-[#AEAEB2] font-semibold transition-all"
            />
            <input
              type="number"
              placeholder="kkal"
              value={newLogCal}
              onChange={(e) => setNewLogCal(e.target.value !== "" ? Number(e.target.value) : "")}
              className="w-20 text-xs bg-[#F2F2F7] border border-transparent rounded-xl px-2.5 py-3 text-[#1C1C1E] font-mono font-bold focus:outline-none focus:ring-2 focus:ring-green-400 focus:bg-white placeholder-[#AEAEB2] text-center transition-all"
            />
            <motion.button
              type="submit"
              whileTap={{ scale: 0.95 }}
              style={{ backgroundColor: currentTheme.primary }}
              className="text-white px-4 rounded-xl flex items-center justify-center hover:brightness-105 disabled:opacity-40 transition-all cursor-pointer focus:outline-none"
              disabled={!newLogName.trim() || !newLogCal}
            >
              <Plus size={16} />
            </motion.button>
          </form>

          {/* Logs scrollable list */}
          <div className="max-h-36 overflow-y-auto divide-y divide-[#F2F2F7] pr-1.5 scrollbar-thin select-text">
            {calorieLogs.length === 0 ? (
              <p className="text-[11px] text-[#AEAEB2] italic text-center py-2">Belum ada makanan dicatat hari ini.</p>
            ) : (
              calorieLogs.map((log) => (
                <div key={log.id} className="flex items-center justify-between py-1.5 text-xs font-sans animate-fade-in">
                  <span className="font-semibold text-[#1C1C1E] truncate max-w-[170px]">{log.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-[#8E8E93]">{log.calories} kkal</span>
                    <button 
                      onClick={() => handleDeleteCalorieLog(log.id)}
                      className="text-[#AEAEB2] hover:text-[#FF3B30] p-1 rounded-md transition-colors cursor-pointer focus:outline-none"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* SECTION C3: Photo Product/Food Photo Calorie Estimator (Vision) */}
      <div className="bg-white rounded-3xl border border-[#E5E5EA] shadow-sm p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-[#34C759]">
              <Camera size={18} />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#1C1C1E] leading-none">Estimasi Kalori Foto</h2>
              <p className="text-[11px] text-[#AEAEB2] font-semibold tracking-wide uppercase mt-1">
                Gunakan lensa kamera untuk me-log instan
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowProgramPhotoPicker(true)}
            className="bg-gradient-to-r from-[#31B057] to-[#34C759] hover:scale-101 text-white text-xs font-bold py-2.5 px-3.5 rounded-xl flex items-center gap-1.5 cursor-pointer shadow-md shadow-[#34C759]/20"
          >
            <Camera size={13} />
            <span>Kamera Scan</span>
          </button>
          
          <input
            type="file"
            ref={cameraInputRef}
            accept="image/*"
            onChange={handleImageScan}
            className="hidden"
          />
        </div>

        {/* Global Action Selector Bottom Sheet & Live Camera for Program page - Revision 3 */}
        <CameraModal
          isOpen={showProgramCamera}
          onClose={() => setShowProgramCamera(false)}
          onCapture={(base64, mimeType) => {
            setSelectedMimeType(mimeType);
            setSelectedPreviewImage(`data:${mimeType};base64,${base64}`);
          }}
        />

        <AnimatePresence>
          {showProgramPhotoPicker && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.45 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowProgramPhotoPicker(false)}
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
                  <span className="text-[17px] font-bold text-[#1C1C1E] font-sans">Ambil Foto Hidangan</span>
                  <button 
                    type="button"
                    onClick={() => setShowProgramPhotoPicker(false)} 
                    className="text-sm font-semibold text-[#8E8E93] hover:text-[#1C1C1E] cursor-pointer font-sans"
                  >
                    Batal
                  </button>
                </div>

                <div className="flex flex-col gap-3 mt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setShowProgramCamera(true);
                      setShowProgramPhotoPicker(false);
                    }}
                    className="w-full h-12 bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[#1C1C1E] text-sm font-bold rounded-2xl flex items-center justify-center gap-2 cursor-pointer transition-all font-sans"
                  >
                    <Camera size={18} className="text-[#34C759]" />
                    <span>Ambil Foto Sekarang</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      cameraInputRef.current?.click();
                      setShowProgramPhotoPicker(false);
                    }}
                    className="w-full h-12 bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[#1C1C1E] text-sm font-bold rounded-2xl flex items-center justify-center gap-2 cursor-pointer transition-all font-sans"
                  >
                    <Camera size={18} className="text-[#34C759]" />
                    <span>Pilih dari Galeri</span>
                  </button>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* Dynamic Scan Picture Dialog Preview screen */}
        <AnimatePresence>
          {selectedPreviewImage && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col items-center gap-3"
            >
              <img 
                src={selectedPreviewImage} 
                alt="Scan preview" 
                className="max-h-48 rounded-xl object-cover border border-white shadow-md w-full"
              />
              <div className="flex gap-2 w-full">
                <button
                  type="button"
                  onClick={() => setSelectedPreviewImage(null)}
                  className="flex-1 py-2 text-xs font-bold text-slate-500 bg-white border border-[#E5E5EA] rounded-xl cursor-pointer"
                >
                  Ambil Ulang
                </button>
                <button
                  type="button"
                  onClick={handleScanConfirmation}
                  className="flex-1 py-2 text-xs font-bold text-white bg-[#34C759] rounded-xl cursor-pointer"
                >
                  Gunakan Foto Ini
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {isScanning && (
          <div className="flex items-center justify-center gap-2.5 py-6 bg-slate-50 border border-dashed border-slate-200 rounded-2xl">
            <Loader2 size={20} className="animate-spin text-[#34C759]" />
            <span className="text-xs font-bold text-[#6D6D72] uppercase tracking-wider">Lensa AI sedang menganalisis hidangan...</span>
          </div>
        )}

        {scanError && (
          <div className="bg-red-50 text-red-500 border border-red-100 p-3.5 rounded-2xl text-xs font-medium">
            {scanError}
          </div>
        )}

        {/* Scanned food Vision Outcome — FULLY EDITABLE BEFORE LOGGING (Revision C3) */}
        <AnimatePresence>
          {scannedResult && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="bg-[#E8F8ED] border border-[#A8E6BC]/35 rounded-2xl p-4 space-y-4 overflow-hidden"
            >
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-extrabold uppercase text-[#1E7A34] tracking-wider block">Dukungan Lensa AI (Ubah sebelum log)</span>
                
                {/* Editable items panel */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 mt-3">
                  <div className="col-span-2">
                    <label className="block text-[8px] font-bold text-emerald-800 uppercase mb-1">Nama Makanan</label>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full text-xs font-bold bg-white border border-[#A8E6BC] rounded-lg px-2 py-1.5 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[8px] font-bold text-emerald-800 uppercase mb-1">Porsi</label>
                    <input
                      type="text"
                      value={editPortion}
                      onChange={(e) => setEditPortion(e.target.value)}
                      className="w-full text-xs font-bold bg-white border border-[#A8E6BC] rounded-lg px-2 py-1.5 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[8px] font-bold text-emerald-800 uppercase mb-1">Kkal</label>
                    <input
                      type="number"
                      value={editCalories}
                      onChange={(e) => setEditCalories(e.target.value !== "" ? Number(e.target.value) : "")}
                      className="w-full text-xs font-bold bg-white border border-[#A8E6BC] rounded-lg px-2 py-1.5 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[8px] font-bold text-emerald-800 uppercase mb-1">P (g)</label>
                    <input
                      type="text"
                      value={editProtein}
                      onChange={(e) => setEditProtein(e.target.value)}
                      className="w-full text-xs font-bold bg-white border border-[#A8E6BC] rounded-lg px-2 py-1.5 focus:outline-none animate-pulse-once"
                    />
                  </div>
                  <div>
                    <label className="block text-[8px] font-bold text-emerald-800 uppercase mb-1">K (g)</label>
                    <input
                      type="text"
                      value={editCarbs}
                      onChange={(e) => setEditCarbs(e.target.value)}
                      className="w-full text-xs font-bold bg-white border border-[#A8E6BC] rounded-lg px-2 py-1.5 focus:outline-none animate-pulse-once"
                    />
                  </div>
                  <div>
                    <label className="block text-[8px] font-bold text-emerald-800 uppercase mb-1">L (g)</label>
                    <input
                      type="text"
                      value={editFat}
                      onChange={(e) => setEditFat(e.target.value)}
                      className="w-full text-xs font-bold bg-white border border-[#A8E6BC] rounded-lg px-2 py-1.5 focus:outline-none animate-pulse-once"
                    />
                  </div>
                  <div className="col-span-1 flex items-end">
                    <button
                      type="button"
                      onClick={handleLogScannedResult}
                      className="w-full bg-[#34C759] hover:bg-[#30B651] text-white text-xs font-semibold py-1.5 rounded-lg cursor-pointer transition-colors shrink-0"
                    >
                      Log ke Tracker
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* 3. Daily Meal Plans Onboarding vs Core Layout UI */}
      {showForm || !mealPlan ? (
        /* ONBOARDING PREFERENCE SETUP FORM */
        <div className="bg-white rounded-3xl border border-[#E5E5EA] shadow-sm p-6">
          <div className="text-center max-w-sm mx-auto mb-6">
            <div className="w-12 h-12 rounded-2xl bg-[#E8F8ED] text-[#34C759] flex items-center justify-center mx-auto mb-3 shadow-sm">
              <Calendar size={24} />
            </div>
            <h3 className="text-lg font-extrabold text-[#1C1C1E] tracking-tight">Atur Rencana Makan dengan AI</h3>
            <p className="text-xs text-[#AEAEB2] mt-1.5 leading-relaxed font-sans">
              DapurPintar akan menyusun rancangan menu nutrisi harian personal dan seimbang secara instan menggunakan kecerdasan buatan.
            </p>
          </div>

          <form onSubmit={handleGeneratePlan} className="space-y-5">
            {/* Section A: Tujuan */}
            <div>
              <label className="block text-xs font-bold text-[#AEAEB2] uppercase tracking-wider mb-2">Tujuan Rencana Makan</label>
              <div className="flex flex-wrap gap-2">
                {["Diet Sehat", "Bulking", "Berat Badan Ideal", "Hidup Sehat"].map((opt) => {
                  const isActive = goal === opt;
                  return (
                    <button
                      type="button"
                      key={opt}
                      onClick={() => setGoal(opt)}
                      style={{
                        padding: '10px 16px',
                        borderRadius: '20px',
                        border: '1px solid #e5e7eb',
                        fontSize: '13px',
                        fontWeight: isActive ? 600 : 500,
                        background: isActive ? '#16a34a' : 'white',
                        color: isActive ? 'white' : '#4b5563',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease-in-out'
                      }}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Section B: Target Kalori */}
            <div>
              <label className="block text-xs font-bold text-[#AEAEB2] uppercase tracking-wider mb-2">Target Kalori Harian (kkal)</label>
              <input
                type="number"
                min="800"
                max="5000"
                value={calories}
                onChange={(e) => setCalories(e.target.value === "" ? "" : Number(e.target.value))}
                style={{
                  width: '100%',
                  border: '1px solid #e5e7eb',
                  borderRadius: '12px',
                  padding: '12px',
                  fontSize: '15px',
                  outline: 'none',
                  background: '#f9fafb'
                }}
                placeholder="contoh: 1800"
              />
            </div>

            {/* Section C: Durasi */}
            <div>
              <label className="block text-xs font-bold text-[#AEAEB2] uppercase tracking-wider mb-2">Durasi Rencana</label>
              <div className="flex flex-wrap gap-2">
                {["7 Hari", "30 Hari", "3 Bulan"].map((opt) => {
                  const isMatch = duration === (opt.startsWith("7") ? 7 : opt.startsWith("30") ? 30 : 90);
                  return (
                    <button
                      type="button"
                      key={opt}
                      onClick={() => setDuration(opt.startsWith("7") ? 7 : opt.startsWith("30") ? 30 : 90)}
                      style={{
                        padding: '10px 16px',
                        borderRadius: '20px',
                        border: '1px solid #e5e7eb',
                        fontSize: '13px',
                        fontWeight: isMatch ? 600 : 500,
                        background: isMatch ? '#16a34a' : 'white',
                        color: isMatch ? 'white' : '#4b5563',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease-in-out'
                      }}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Section D: Frekuensi Makan/Hari */}
            <div>
              <label className="block text-xs font-bold text-[#AEAEB2] uppercase tracking-wider mb-2">Frekuensi Makan Harian</label>
              <div className="flex flex-wrap gap-2">
                {["2x", "3x", "4x"].map((opt) => {
                  const isMatch = mealsPerDay.toString().includes(opt.split("x")[0]) || mealsPerDay === Number(opt.split("x")[0]);
                  return (
                    <button
                      type="button"
                      key={opt}
                      onClick={() => setMealsPerDay(Number(opt.split("x")[0]))}
                      style={{
                        padding: '10px 16px',
                        borderRadius: '20px',
                        border: '1px solid #e5e7eb',
                        fontSize: '13px',
                        fontWeight: isMatch ? 600 : 500,
                        background: isMatch ? '#16a34a' : 'white',
                        color: isMatch ? 'white' : '#4b5563',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease-in-out'
                      }}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Section E: Pantangan */}
            <div>
              <label className="block text-xs font-bold text-[#AEAEB2] uppercase tracking-wider mb-2">Pantangan / Alergi (Opsional)</label>
              <input
                type="text"
                value={restrictions}
                onChange={(e) => setRestrictions(e.target.value)}
                style={{
                  width: '100%',
                  border: '1px solid #e5e7eb',
                  borderRadius: '12px',
                  padding: '12px',
                  fontSize: '14px',
                  outline: 'none',
                  background: '#f9fafb'
                }}
                placeholder="contoh: tidak suka pedas, alergi kacang"
              />
            </div>

            {errorPlan && (
              <div className="bg-red-50 text-red-500 border border-red-100 p-3 rounded-xl text-xs font-semibold leading-relaxed">
                {errorPlan}
              </div>
            )}

            <button
              type="submit"
              disabled={isGenerating || !goal || !calories || !duration || !mealsPerDay}
              className="w-full h-12 rounded-xl bg-gradient-to-r from-[#34C759] to-[#30D158] text-[#FFF] text-sm font-bold flex items-center justify-center gap-1.5 transition-all shadow-md shadow-[#34C759]/25 hover:brightness-[103%] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isGenerating ? (
                <>
                  <Loader2 size={16} className="animate-spin text-white" />
                  <span>Sedang menyusun program makan...</span>
                </>
              ) : (
                <>
                  <Sparkles size={16} className="text-white animate-pulse" />
                  <span>Susun Program dengan AI</span>
                </>
              )}
            </button>
          </form>
        </div>
      ) : (
        /* MEAL PLAN INTERACTIVE SCHEDULE INTERFACE */
        <div className="bg-white rounded-3xl border border-[#E5E5EA] shadow-sm p-5 flex flex-col gap-4">
          {(() => {
            const daysList = mealPlan?.days || (Array.isArray(mealPlan) ? mealPlan : []);
            const currentDayPlan = daysList.find((d: any) => d.day === activeDay) || daysList[0];
            const totalDayCaloriesComputed = currentDayPlan 
              ? [...(currentDayPlan.meals || []), ...(currentDayPlan.drinks || [])].reduce((acc: number, m: any) => acc + (Number(m.calories) || 0), 0)
              : 0;
            const progressPercent = targetCalories 
              ? Math.min(100, Math.round((totalDayCaloriesComputed / Number(targetCalories)) * 100))
              : 0;

            return (
              <>
                <div className="flex items-center justify-between border-b border-gray-150 pb-3">
                  <div className="flex items-center gap-2">
                    <Calendar size={18} className="text-[#34C759]" />
                    <div className="flex flex-col">
                      <span className="text-[11px] font-extrabold uppercase text-[#AEAEB2] leading-none tracking-wider">PROGRAM AKTIF</span>
                      <span className="text-base font-extrabold text-[#1C1C1E] mt-0.5 font-sans leading-none">Rencana Makan: {goal}</span>
                    </div>
                  </div>
                  
                  <button
                    onClick={handleResetPlan}
                    className="text-[#8E8E93] hover:text-[#FF3B30] text-xs font-bold uppercase tracking-wider focus:outline-none cursor-pointer"
                  >
                    Edit Program
                  </button>
                </div>

                {/* Symmetrical Day Carousel Scroller */}
                <div className="flex gap-2 pb-1 overflow-x-auto scrollbar-none">
                  {daysList.map((dayPlan: any) => {
                    const isActive = dayPlan.day === activeDay;
                    const completedDayMeals = dayPlan.meals?.filter((_: any, idx: number) => consumedMeals.includes(`${dayPlan.day}-${idx}`)).length || 0;
                    const totalDayMeals = dayPlan.meals?.length || 0;
                    const dayDone = completedDayMeals === totalDayMeals;

                    return (
                      <button
                        key={dayPlan.day}
                        onClick={() => setActiveDay(dayPlan.day)}
                        className={`px-4.5 py-3 rounded-2xl border text-center shrink-0 min-w-20 transition-all cursor-pointer font-sans focus:outline-none ${
                          isActive 
                            ? "bg-[#34C759] border-transparent text-white font-extrabold shadow-sm shadow-[#34C759]/20" 
                            : dayDone
                            ? "bg-[#F2F2F7] border-gray-100 text-[#AEAEB2] font-semibold"
                            : "bg-white border-gray-200 text-[#1C1C1E] font-bold hover:bg-gray-50"
                        }`}
                      >
                        <span className="text-[13px] block">Hari</span>
                        <span className="text-base font-mono mt-0.5 block">{dayPlan.day}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Active day Progress Tracker bar */}
                <div className="flex items-center justify-between text-xs font-sans mt-0.5">
                  <p className="text-[#AEAEB2] font-bold uppercase tracking-wider">HARI {activeDay}: {totalDayCaloriesComputed} KKAL DIKONSUMSI</p>
                  <p className="font-extrabold text-[#34C759]">{progressPercent}%</p>
                </div>
                <div className="w-full h-2 bg-[#F2F2F7] rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-[#34C759] to-[#30D158] rounded-full transition-all duration-300"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>

                {/* Day Meal cards list splayed layout */}
                <div className="flex flex-col gap-3.5 mt-1 select-text">
                  {currentDayPlan?.meals?.map((meal: any, mealIdx: number) => {
                    const isChecked = consumedMeals.includes(`${activeDay}-${mealIdx}`);
                    return (
                      <div
                        key={mealIdx}
                        onClick={() => toggleMealConsumed(activeDay, mealIdx, meal.calories || 0, meal.name)}
                        className={`flex items-center justify-between border rounded-2.5xl p-4 transition-all duration-200 cursor-pointer select-none ${
                          isChecked
                            ? "bg-[#34C759]/5 border-[#34C759]/20 opacity-70"
                            : "bg-white border-[#E5E5EA] hover:border-gray-300 hover:shadow-xs"
                        }`}
                      >
                        <div className="flex items-center gap-3.5 min-w-0 flex-1">
                          {isChecked ? (
                            <CheckCircle size={20} className="text-[#34C759] shrink-0" />
                          ) : (
                            <Circle size={20} className="text-[#AEAEB2] shrink-0 hover:text-gray-400" />
                          )}

                          <div className="min-w-0 flex-1 font-sans">
                            <span className="text-[10px] font-black uppercase tracking-wider block text-[#AEAEB2]">
                              {meal.type || "Makan"}
                            </span>
                            
                            <h4 className={`text-sm font-bold mt-0.5 truncate leading-tight ${
                              isChecked ? "line-through text-[#8E8E93]" : "text-[#1C1C1E]"
                            }`}>
                              {meal.name}
                            </h4>

                            <div className="flex flex-wrap gap-1 mt-1.5">
                              {meal.protein && (
                                <span className="text-[9px] bg-red-50 text-red-600 px-2 py-0.5 rounded font-mono font-medium">P: {meal.protein}</span>
                              )}
                              {meal.carbs && (
                                <span className="text-[9px] bg-blue-50 text-blue-600 px-2 py-0.5 rounded font-mono font-medium">K: {meal.carbs}</span>
                              )}
                              {meal.fat && (
                                <span className="text-[9px] bg-amber-50 text-amber-600 px-2 py-0.5 rounded font-mono font-medium">L: {meal.fat}</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-col items-end shrink-0 pl-3">
                          <span className="text-sm font-mono font-black text-[#1C1C1E]">
                            {meal.calories}
                          </span>
                          <span className="text-[9px] text-[#AEAEB2] font-extrabold uppercase mt-0.5">KKAL</span>
                        </div>
                      </div>
                    );
                  })}

                  {/* Drinks (Representation of minor items underneath meals) */}
                  {currentDayPlan?.drinks && currentDayPlan.drinks.length > 0 && (
                    <div className="mt-2.5 pt-2 border-t border-gray-100">
                      <h5 className="text-[10px] font-black tracking-wider uppercase text-[#AEAEB2] mb-2 px-1">Minuman</h5>
                      <div className="flex flex-col gap-2">
                        {currentDayPlan.drinks.map((drink: any, drinkIdx: number) => {
                          const isDrinkChecked = consumedMeals.includes(`${activeDay}-drink-${drinkIdx}`);
                          return (
                            <div
                              key={`drink-${drinkIdx}`}
                              onClick={() => toggleMealConsumed(activeDay, drinkIdx + 100, drink.calories || 0, drink.name)}
                              className={`flex items-center justify-between border rounded-xl p-3.5 transition-all duration-150 cursor-pointer ${
                                isDrinkChecked ? "bg-[#34C759]/5 border-[#34C759]/10 opacity-65" : "bg-[#F9FAF9] border-[#E5E5EA] hover:border-gray-200"
                              }`}
                            >
                              <div className="flex items-center gap-3.5 min-w-0 flex-1">
                                {isDrinkChecked ? (
                                  <CheckCircle size={16} className="text-[#34C759] shrink-0" />
                                ) : (
                                  <Circle size={16} className="text-[#AEAEB2] shrink-0" />
                                )}
                                <div className="min-w-0 flex-1">
                                  <span className="text-[8px] font-extrabold uppercase text-[#1e7a34] block">Minuman Sehat</span>
                                  <span className={`text-xs font-bold block truncate mt-0.5 ${isDrinkChecked ? "line-through text-gray-400" : "text-[#1C1C1E]"}`}>{drink.name}</span>
                                </div>
                              </div>
                              <span className="text-xs font-mono font-semibold text-gray-600 shrink-0 pl-2">{drink.calories} kkal</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </>
            );
          })()}
        </div>
      )}

      {/* Floating assistant with synced contexts */}
      <FloatingAssistant
        contextType="program"
        programContext={{
          goal,
          targetCalories: dailyGoal,
          restrictions,
          mealPlan,
        }}
        onScanFoodClick={() => setShowProgramPhotoPicker(true)}
      />

    </div>
  );
}
