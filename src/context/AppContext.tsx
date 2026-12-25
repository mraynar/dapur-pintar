"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { type AppUser } from "@/lib/auth";
import {
  toggleFavorite,
  saveMealPlan,
  getFavorites,
  getMealPlan,
  saveIngredient,
  deactivateIngredient,
  updateUserProfileDoc,
  saveRecipeHistory,
  getRecipeHistory,
  saveVisionScan,
  getVisionScans,
  startCookingSession,
  completeCookingSession,
  getCookingSessions,
  getIngredientHistory,
  type RecipeHistoryEntry,
  type VisionScanEntry,
  type CookingSessionEntry,
  type IngredientHistoryEntry,
} from "@/lib/db";
import type { Recipe, MealPlans, UserProfileData } from "@/types/recipe";

interface AppContextType {
  user: AppUser | null;
  loading: boolean;
  ingredients: string[];
  locationContext: string;
  savedRecipes: Recipe[];
  mealPlans: MealPlans;
  recipeHistory: RecipeHistoryEntry[];
  visionScans: VisionScanEntry[];
  cookingSessions: CookingSessionEntry[];
  ingredientHistory: IngredientHistoryEntry[];
  activeCookingRecipe: Recipe | null;
  activeCookingStep: number;
  isCookingMode: boolean;
  addIngredient: (ingredient: string, source?: "manual" | "vision" | "voice") => void;
  removeIngredient: (ingredient: string) => void;
  clearIngredients: () => void;
  setIngredients: (ingredients: string[]) => void;
  setLocationContext: (loc: string) => void;
  updateProfile: (data: Partial<UserProfileData>) => Promise<void>;
  toggleSaveRecipe: (recipe: Recipe) => Promise<boolean>;
  updateMealPlan: (day: string, mealType: string, recipe: Recipe | null) => Promise<void>;
  recordRecipeHistory: (ingredients: string[], locationContext: string, recipes: Recipe[]) => Promise<void>;
  recordVisionScan: (detectedIngredients: string[]) => Promise<void>;
  startCooking: (recipe: Recipe) => void;
  setActiveCookingStep: (step: number) => void;
  exitCookingMode: (completed?: boolean) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

function getWeekId() {
  const date = new Date();
  const startDate = new Date(date.getFullYear(), 0, 1);
  const days = Math.floor((date.getTime() - startDate.getTime()) / (24 * 60 * 60 * 1000));
  const weekNumber = Math.ceil(days / 7);
  return `${date.getFullYear()}-W${weekNumber}`;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading: authLoading } = useAuth();

  const [loading, setLoading] = useState(true);
  const [ingredients, setIngredientsState] = useState<string[]>([]);
  const [locationContext, setLocationContextState] = useState<string>("DKI Jakarta");
  const [savedRecipes, setSavedRecipes] = useState<Recipe[]>([]);
  const [mealPlans, setMealPlans] = useState<MealPlans>({});
  const [recipeHistory, setRecipeHistory] = useState<RecipeHistoryEntry[]>([]);
  const [visionScans, setVisionScans] = useState<VisionScanEntry[]>([]);
  const [cookingSessions, setCookingSessions] = useState<CookingSessionEntry[]>([]);
  const [ingredientHistory, setIngredientHistory] = useState<IngredientHistoryEntry[]>([]);

  const [activeCookingRecipe, setActiveCookingRecipe] = useState<Recipe | null>(null);
  const [activeCookingStep, setActiveCookingStep] = useState<number>(0);
  const [isCookingMode, setIsCookingMode] = useState<boolean>(false);
  const [activeCookingSessionId, setActiveCookingSessionId] = useState<string | null>(null);

  useEffect(() => {
    const hydrateLocalCache = async () => {
      await Promise.resolve();
      if (typeof window !== "undefined") {
        const savedIngredients = localStorage.getItem("dapur_pintar_active_ingredients");
        if (savedIngredients) setIngredientsState(JSON.parse(savedIngredients) as string[]);

        const savedLocation = localStorage.getItem("dapur_pintar_active_location");
        if (savedLocation) setLocationContextState(JSON.parse(savedLocation) as string);
      }
    };
    hydrateLocalCache();
  }, []);

  useEffect(() => {
    if (authLoading) return;

    const syncUserData = async () => {
      if (user) {
        try {
          const [favs, meals, rHistory, vScans, cSessions, iHistory] = await Promise.all([
            getFavorites(user),
            getMealPlan(user, getWeekId()),
            getRecipeHistory(user),
            getVisionScans(user),
            getCookingSessions(user),
            getIngredientHistory(user),
          ]);
          setSavedRecipes(favs);
          setMealPlans(meals);
          setRecipeHistory(rHistory);
          setVisionScans(vScans);
          setCookingSessions(cSessions);
          setIngredientHistory(iHistory);
        } catch (error) {
          console.error("Failed to load user cloud data:", error);
        } finally {
          setLoading(false);
        }
      } else {
        await Promise.resolve();
        setSavedRecipes([]);
        setMealPlans({});
        setRecipeHistory([]);
        setVisionScans([]);
        setCookingSessions([]);
        setIngredientHistory([]);
        setLoading(false);
      }
    };
    syncUserData();
  }, [user, authLoading]);

  const setIngredients = (newIngredients: string[]) => {
    setIngredientsState(newIngredients);
    localStorage.setItem("dapur_pintar_active_ingredients", JSON.stringify(newIngredients));
  };

  const addIngredient = async (item: string, source: "manual" | "vision" | "voice" = "manual") => {
    const cleanItem = item.trim().toLowerCase();
    if (cleanItem && !ingredients.includes(cleanItem)) {
      const updated = [...ingredients, cleanItem];
      setIngredients(updated);
      if (user) {
        await saveIngredient(user, cleanItem, source);
        getIngredientHistory(user).then(setIngredientHistory).catch(() => {});
      }
    }
  };

  const removeIngredient = (item: string) => {
    const updated = ingredients.filter((i) => i !== item);
    setIngredients(updated);
    if (user) {
      deactivateIngredient(user, item).catch(() => {});
    }
  };

  const clearIngredients = () => setIngredients([]);

  const setLocationContext = useCallback((loc: string) => {
    setLocationContextState(loc);
    localStorage.setItem("dapur_pintar_active_location", JSON.stringify(loc));
  }, []);

  const updateProfile = async (data: Partial<UserProfileData>) => {
    if (!user) return;
    try {
      await updateUserProfileDoc(user, data);
    } catch (error) {
      console.error("Failed to update profile", error);
    }
  };

  const toggleSaveRecipe = async (recipe: Recipe): Promise<boolean> => {
    if (!user) return false;
    const isSaved = savedRecipes.some((r) => r.id === recipe.id);

    if (isSaved) {
      setSavedRecipes(savedRecipes.filter((r) => r.id !== recipe.id));
    } else {
      setSavedRecipes([{ ...recipe, savedAt: Date.now() }, ...savedRecipes]);
    }

    await toggleFavorite(user, recipe, isSaved);
    return !isSaved;
  };

  const updateMealPlan = async (day: string, mealType: string, recipe: Recipe | null) => {
    if (!user) return;
    const updatedPlans: MealPlans = { ...mealPlans };

    if (!updatedPlans[day]) updatedPlans[day] = {};
    else updatedPlans[day] = { ...updatedPlans[day] };
    if (recipe) updatedPlans[day][mealType] = recipe;
    else delete updatedPlans[day][mealType];

    setMealPlans(updatedPlans);
    await saveMealPlan(user, getWeekId(), updatedPlans);
  };

  const recordRecipeHistory = async (
    usedIngredients: string[],
    locContext: string,
    generatedRecipes: Recipe[]
  ) => {
    if (!user) return;
    await saveRecipeHistory(user, usedIngredients, locContext, generatedRecipes);
    getRecipeHistory(user).then(setRecipeHistory).catch(() => {});
  };

  const recordVisionScan = async (detectedIngredients: string[]) => {
    if (!user) return;
    await saveVisionScan(user, detectedIngredients);
    getVisionScans(user).then(setVisionScans).catch(() => {});
  };

  const startCooking = (recipe: Recipe) => {
    setActiveCookingRecipe(recipe);
    setActiveCookingStep(0);
    setIsCookingMode(true);
    if (user) {
      startCookingSession(user, recipe)
        .then((sessionId) => {
          setActiveCookingSessionId(sessionId);
          getCookingSessions(user).then(setCookingSessions).catch(() => {});
        })
        .catch(() => {});
    }
  };

  const exitCookingMode = (completed = false) => {
    if (activeCookingSessionId) {
      const stepsDone = completed
        ? activeCookingRecipe?.instructions?.length || activeCookingStep + 1
        : activeCookingStep;
      completeCookingSession(
        activeCookingSessionId,
        stepsDone,
        completed ? "completed" : "abandoned"
      )
        .then(() => {
          if (user) getCookingSessions(user).then(setCookingSessions).catch(() => {});
        })
        .catch(() => {});
      setActiveCookingSessionId(null);
    }
    setActiveCookingRecipe(null);
    setActiveCookingStep(0);
    setIsCookingMode(false);
  };

  return (
    <AppContext.Provider
      value={{
        user,
        loading: loading || authLoading,
        ingredients,
        locationContext,
        savedRecipes,
        mealPlans,
        recipeHistory,
        visionScans,
        cookingSessions,
        ingredientHistory,
        activeCookingRecipe,
        activeCookingStep,
        isCookingMode,
        addIngredient,
        removeIngredient,
        clearIngredients,
        setIngredients,
        setLocationContext,
        updateProfile,
        toggleSaveRecipe,
        updateMealPlan,
        recordRecipeHistory,
        recordVisionScan,
        startCooking,
        setActiveCookingStep,
        exitCookingMode,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
};
