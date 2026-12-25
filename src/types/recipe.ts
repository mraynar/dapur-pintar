export interface RecipeNutrients {
  carbs: string;
  protein: string;
  fat: string;
}

export interface Recipe {
  id: string;
  title: string;
  description: string;
  prepTime: string;
  cookTime: string;
  difficulty: string;
  calories: number;
  nutrients?: RecipeNutrients;
  ingredientsNeeded: string[];
  instructions: string[];
  isRegionalSpecialty?: boolean;
  regionalContext?: string;
  savedAt?: number;
}

export type MealType = "breakfast" | "lunch" | "dinner";

export type MealDayPlan = Partial<Record<MealType, Recipe>> & Record<string, Recipe | undefined>;

export type MealPlans = Record<string, MealDayPlan>;

export interface LocationMarket {
  id: string;
  name: string;
  type: string;
  distance: string;
  address: string;
  specialty: string;
  priceTier: string;
  rating: number;
}

export interface LocationSupermarket {
  id: string;
  name: string;
  type: string;
  distance: string;
  address: string;
  availabilityHint: string;
  hours: string;
  rating: number;
}

export interface LocationData {
  latitude: number;
  longitude: number;
  city: string;
  region: string;
  cookingStyle: string;
  traditionalMarkets: LocationMarket[];
  supermarkets: LocationSupermarket[];
}

export interface UserProfileData {
  uid?: string;
  name?: string;
  displayName?: string;
  email?: string;
  role?: string;
  avatarId?: string;
  avatarFrame?: string;
  cookingLevel?: string;
  dietaryPreferences?: string[];
  favoriteCuisines?: string[];
  isOnboarded?: boolean;
}
