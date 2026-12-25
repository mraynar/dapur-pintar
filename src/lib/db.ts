import { db } from "./firebase";
import { doc, setDoc, deleteDoc, getDoc, collection, getDocs, addDoc, serverTimestamp, query, orderBy } from "firebase/firestore";
import { User } from "firebase/auth";
import type { Recipe, MealPlans, UserProfileData } from "@/types/recipe";

export async function updateUserProfileDoc(user: User, data: Partial<UserProfileData>) {
  const ref = doc(db, "users", user.uid);
  await setDoc(ref, {
    ...data,
    updatedAt: serverTimestamp(),
  }, { merge: true });
}

export async function toggleFavorite(user: User, recipe: Recipe, isFavorited: boolean) {
  const ref = doc(db, "users", user.uid, "favorites", recipe.id);
  if (isFavorited) {
    await deleteDoc(ref);
  } else {
    await setDoc(ref, {
      recipeId: recipe.id,
      savedAt: serverTimestamp(),
      recipe: recipe,
    });
  }
}

export async function saveMealPlan(user: User, weekId: string, planData: MealPlans) {
  const ref = doc(db, "users", user.uid, "mealPlans", weekId);
  await setDoc(ref, {
    weekId,
    days: planData,
    updatedAt: serverTimestamp(),
  }, { merge: true });
}

export async function getMealPlan(user: User, weekId: string): Promise<MealPlans> {
  const ref = doc(db, "users", user.uid, "mealPlans", weekId);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    return (snap.data().days as MealPlans) || {};
  }
  return {};
}

export async function saveIngredient(user: User, ingredientName: string) {
  await addDoc(
    collection(db, "users", user.uid, "ingredients"),
    {
      name: ingredientName,
      addedAt: serverTimestamp(),
      source: "manual",
    }
  );
}

export async function getFavorites(user: User): Promise<Recipe[]> {
  const q = query(
    collection(db, "users", user.uid, "favorites"),
    orderBy("savedAt", "desc")
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => doc.data().recipe as Recipe);
}
