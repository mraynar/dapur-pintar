import { createClient } from "@/utils/supabase/client";
import type { AppUser } from "@/lib/auth";
import type { Recipe, MealPlans, UserProfileData } from "@/types/recipe";

export interface RecipeHistoryEntry {
  id: string;
  ingredients: string[];
  location_context: string;
  recipes: Recipe[];
  created_at: string;
}

export interface VisionScanEntry {
  id: string;
  detected_ingredients: string[];
  created_at: string;
}

export interface CookingSessionEntry {
  id: string;
  recipe_id: string;
  recipe_title: string;
  total_steps: number;
  completed_steps: number;
  status: "in_progress" | "completed" | "abandoned";
  started_at: string;
  completed_at: string | null;
}

export interface IngredientHistoryEntry {
  id: string;
  name: string;
  source: "manual" | "vision" | "voice";
  is_active: boolean;
  added_at: string;
  removed_at: string | null;
}

export async function getUserProfile(userId: string): Promise<UserProfileData | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (error || !data) return null;

  return {
    uid: data.id,
    name: data.name,
    displayName: data.name,
    email: data.email,
    role: data.role,
    avatarId: data.avatar_id,
    avatarFrame: data.avatar_frame,
    cookingLevel: data.cooking_level,
    dietaryPreferences: data.dietary_preferences || [],
    favoriteCuisines: data.favorite_cuisines || [],
    isOnboarded: data.is_onboarded,
  };
}

export async function updateUserProfileDoc(user: AppUser, data: Partial<UserProfileData>) {
  const supabase = createClient();
  const { error } = await supabase.from("profiles").upsert({
    id: user.id,
    name: data.displayName || data.name || user.displayName || "User Dapur",
    email: user.email,
    avatar_id: data.avatarId,
    avatar_frame: data.avatarFrame,
    cooking_level: data.cookingLevel,
    dietary_preferences: data.dietaryPreferences,
    favorite_cuisines: data.favoriteCuisines,
    is_onboarded: data.isOnboarded,
    updated_at: new Date().toISOString(),
  });

  if (error) {
    console.warn("Supabase profiles update skipped:", error.message);
  }
}

export async function toggleFavorite(user: AppUser, recipe: Recipe, isFavorited: boolean) {
  const supabase = createClient();
  if (isFavorited) {
    const { error } = await supabase
      .from("favorites")
      .delete()
      .eq("user_id", user.id)
      .eq("recipe_id", recipe.id);
    if (error) console.warn("Supabase delete favorite skipped:", error.message);
  } else {
    const { error } = await supabase.from("favorites").upsert(
      {
        user_id: user.id,
        recipe_id: recipe.id,
        recipe,
        saved_at: new Date().toISOString(),
      },
      { onConflict: "user_id,recipe_id" }
    );
    if (error) console.warn("Supabase upsert favorite skipped:", error.message);
  }
}

export async function getFavorites(user: AppUser): Promise<Recipe[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("favorites")
    .select("recipe")
    .eq("user_id", user.id)
    .order("saved_at", { ascending: false });

  if (error || !data) return [];
  return data.map((row) => row.recipe as Recipe);
}

export async function saveMealPlan(user: AppUser, weekId: string, planData: MealPlans) {
  const supabase = createClient();
  const { error } = await supabase.from("meal_plans").upsert(
    {
      user_id: user.id,
      week_id: weekId,
      days: planData,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,week_id" }
  );
  if (error) console.warn("Supabase saveMealPlan skipped:", error.message);
}

export async function getMealPlan(user: AppUser, weekId: string): Promise<MealPlans> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("meal_plans")
    .select("days")
    .eq("user_id", user.id)
    .eq("week_id", weekId)
    .maybeSingle();

  if (error || !data) return {};
  return (data.days as MealPlans) || {};
}

export async function saveIngredient(
  user: AppUser,
  ingredientName: string,
  source: "manual" | "vision" | "voice" = "manual"
) {
  const supabase = createClient();
  const { error } = await supabase.from("ingredients").insert({
    user_id: user.id,
    name: ingredientName,
    source,
    is_active: true,
  });
  if (error) console.warn("Supabase saveIngredient skipped:", error.message);
}

export async function deactivateIngredient(user: AppUser, ingredientName: string) {
  const supabase = createClient();
  const { error } = await supabase
    .from("ingredients")
    .update({ is_active: false, removed_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .eq("name", ingredientName)
    .eq("is_active", true);
  if (error) console.warn("Supabase deactivateIngredient skipped:", error.message);
}

export async function getIngredientHistory(user: AppUser): Promise<IngredientHistoryEntry[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("ingredients")
    .select("*")
    .eq("user_id", user.id)
    .order("added_at", { ascending: false })
    .limit(30);

  if (error || !data) return [];
  return data as IngredientHistoryEntry[];
}

export async function saveRecipeHistory(
  user: AppUser,
  ingredients: string[],
  locationContext: string,
  recipes: Recipe[]
) {
  const supabase = createClient();
  const { error } = await supabase.from("recipe_history").insert({
    user_id: user.id,
    ingredients,
    location_context: locationContext,
    recipes,
  });
  if (error) console.warn("Supabase saveRecipeHistory skipped:", error.message);
}

export async function getRecipeHistory(user: AppUser): Promise<RecipeHistoryEntry[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("recipe_history")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error || !data) return [];
  return data as RecipeHistoryEntry[];
}

export async function saveVisionScan(user: AppUser, detectedIngredients: string[]) {
  const supabase = createClient();
  const { error } = await supabase.from("vision_scans").insert({
    user_id: user.id,
    detected_ingredients: detectedIngredients,
  });
  if (error) console.warn("Supabase saveVisionScan skipped:", error.message);
}

export async function getVisionScans(user: AppUser): Promise<VisionScanEntry[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("vision_scans")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error || !data) return [];
  return data as VisionScanEntry[];
}

export async function startCookingSession(user: AppUser, recipe: Recipe): Promise<string | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("cooking_sessions")
    .insert({
      user_id: user.id,
      recipe_id: recipe.id,
      recipe_title: recipe.title,
      total_steps: recipe.instructions?.length || 0,
      completed_steps: 0,
      status: "in_progress",
    })
    .select("id")
    .single();

  if (error || !data) return null;
  return data.id as string;
}

export async function completeCookingSession(
  sessionId: string,
  completedSteps: number,
  status: "completed" | "abandoned"
) {
  const supabase = createClient();
  const { error } = await supabase
    .from("cooking_sessions")
    .update({
      completed_steps: completedSteps,
      status,
      completed_at: new Date().toISOString(),
    })
    .eq("id", sessionId);

  if (error) console.warn("Supabase completeCookingSession skipped:", error.message);
}

export async function getCookingSessions(user: AppUser): Promise<CookingSessionEntry[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("cooking_sessions")
    .select("*")
    .eq("user_id", user.id)
    .order("started_at", { ascending: false })
    .limit(20);

  if (error || !data) return [];
  return data as CookingSessionEntry[];
}
