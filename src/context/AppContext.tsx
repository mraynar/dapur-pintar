"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { updateProfile as firebaseUpdateProfile, User } from "firebase/auth";
import { useAuth } from "@/context/AuthContext";
import { toggleFavorite, saveMealPlan, getFavorites, getMealPlan, saveIngredient, updateUserProfileDoc } from "@/lib/db";
import type { Recipe, MealPlans, UserProfileData } from "@/types/recipe";

interface AppContextType {
  user: User | null;
  loading: boolean;
  ingredients: string[];
  locationContext: string;
  savedRecipes: Recipe[];
  mealPlans: MealPlans;
  activeCookingRecipe: Recipe | null;
  activeCookingStep: number;
  isCookingMode: boolean;
  addIngredient: (ingredient: string) => void;
  removeIngredient: (ingredient: string) => void;
  clearIngredients: () => void;
  setIngredients: (ingredients: string[]) => void;
  setLocationContext: (loc: string) => void;
  updateProfile: (data: Partial<UserProfileData>) => Promise<void>;
  toggleSaveRecipe: (recipe: Recipe) => Promise<boolean>;
  updateMealPlan: (day: string, mealType: string, recipe: Recipe | null) => Promise<void>;
  startCooking: (recipe: Recipe) => void;
  setActiveCookingStep: (step: number) => void;
  exitCookingMode: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

// Helper to get current ISO week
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
  
  const [activeCookingRecipe, setActiveCookingRecipe] = useState<Recipe | null>(null);
  const [activeCookingStep, setActiveCookingStep] = useState<number>(0);
  const [isCookingMode, setIsCookingMode] = useState<boolean>(false);

  // Sync state data on app startup from client local cache if available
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

  // Fetch Firestore Data when User Auth state is loaded
  useEffect(() => {
    if (authLoading) return;

    const syncUserData = async () => {
      if (user && !user.uid.startsWith("demo-")) {
        try {
          const favs = await getFavorites(user);
          setSavedRecipes(favs);

          const meals = await getMealPlan(user, getWeekId());
          setMealPlans(meals);
        } catch (error) {
          console.error("Failed to load user cloud data:", error);
        } finally {
          setLoading(false);
        }
      } else {
        await Promise.resolve();
        setSavedRecipes([]);
        setMealPlans({});
        setLoading(false);
      }
    };
    syncUserData();
  }, [user, authLoading]);

  const setIngredients = (newIngredients: string[]) => {
    setIngredientsState(newIngredients);
    localStorage.setItem("dapur_pintar_active_ingredients", JSON.stringify(newIngredients));
  };

  const addIngredient = async (item: string) => {
    const cleanItem = item.trim().toLowerCase();
    if (cleanItem && !ingredients.includes(cleanItem)) {
      const updated = [...ingredients, cleanItem];
      setIngredients(updated);
      if (user && !user.uid.startsWith("demo-")) {
        await saveIngredient(user, cleanItem);
      }
    }
  };

  const removeIngredient = (item: string) => {
    const updated = ingredients.filter(i => i !== item);
    setIngredients(updated);
  };

  const clearIngredients = () => setIngredients([]);

  const setLocationContext = useCallback((loc: string) => {
    setLocationContextState(loc);
    localStorage.setItem("dapur_pintar_active_location", JSON.stringify(loc));
  }, []);

  const updateProfile = async (data: Partial<UserProfileData>) => {
    if (!user) return;
    if (user.uid.startsWith("demo-")) return;
    try {
      await firebaseUpdateProfile(user, {
        displayName: data.displayName || user.displayName,
        photoURL: data.avatarId || user.photoURL,
      });
      await updateUserProfileDoc(user, data);
    } catch (error) {
      console.error("Failed to update profile", error);
    }
  };

  // Saved Recipes
  const toggleSaveRecipe = async (recipe: Recipe): Promise<boolean> => {
    if (!user) return false;
    const isSaved = savedRecipes.some(r => r.id === recipe.id);
    
    // Optimistic UI update
    if (isSaved) {
      setSavedRecipes(savedRecipes.filter(r => r.id !== recipe.id));
    } else {
      setSavedRecipes([{ ...recipe, savedAt: Date.now() }, ...savedRecipes]);
    }
    
    // Cloud sync
    if (!user.uid.startsWith("demo-")) {
      await toggleFavorite(user, recipe, isSaved);
    }
    return !isSaved;
  };

  // Meal Planner Operations
  const updateMealPlan = async (day: string, mealType: string, recipe: Recipe | null) => {
    if (!user) return;
    const updatedPlans: MealPlans = { ...mealPlans };
    
    if (!updatedPlans[day]) updatedPlans[day] = {};
    else updatedPlans[day] = { ...updatedPlans[day] };
    if (recipe) updatedPlans[day][mealType] = recipe;
    else delete updatedPlans[day][mealType];
    
    setMealPlans(updatedPlans);
    if (!user.uid.startsWith("demo-")) {
      await saveMealPlan(user, getWeekId(), updatedPlans);
    }
  };

  // Cooking Assistant Operations
  const startCooking = (recipe: Recipe) => {
    setActiveCookingRecipe(recipe);
    setActiveCookingStep(0);
    setIsCookingMode(true);
  };

  const exitCookingMode = () => {
    setActiveCookingRecipe(null);
    setActiveCookingStep(0);
    setIsCookingMode(false);
  };

  return (
    <AppContext.Provider value={{
      user, // Still provided for backward compatibility where useAuth() wasn't added yet
      loading: loading || authLoading,
      ingredients,
      locationContext,
      savedRecipes,
      mealPlans,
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
      startCooking,
      setActiveCookingStep,
      exitCookingMode
    }}>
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
