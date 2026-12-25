import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  onAuthStateChanged,
  updateProfile,
  User
} from "firebase/auth";
import { auth, db } from "./firebase";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";

// REGISTER
export async function registerUser(name: string, email: string, password: string): Promise<User> {
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);
  const user = userCredential.user;

  await updateProfile(user, { displayName: name });

  // Create user document in Firestore
  await setDoc(doc(db, "users", user.uid), {
    uid: user.uid,
    name: name,
    email: email,
    createdAt: serverTimestamp(),
    role: "Pemula",
    location: null,
    favoriteRecipes: [],
    mealPlan: {},
  });

  return user;
}

export const DEMO_EMAIL = "demo@dapurpintar.id";
export const DEMO_PASSWORD = "DapurPintar2026!";
export const DEMO_USER_STORAGE_KEY = "dapur_pintar_demo_user";

export function getStoredDemoUser(): User | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(DEMO_USER_STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

// LOGIN
export async function loginUser(email: string, password: string): Promise<User> {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    return userCredential.user;
  } catch (err: unknown) {
    const code = (err as { code?: string }).code || "";
    const isDemoCreds = email.trim() === DEMO_EMAIL && password === DEMO_PASSWORD;
    const isKeyOrDemoFallback =
      isDemoCreds &&
      (code.includes("api-key-expired") ||
        code.includes("invalid-api-key") ||
        code === "auth/user-not-found" ||
        code === "auth/invalid-credential");

    if (isKeyOrDemoFallback && typeof window !== "undefined") {
      const demoUser = {
        uid: "demo-user-dapurpintar",
        email: DEMO_EMAIL,
        displayName: "Chef Demo",
        photoURL: "chef-budi",
      } as User;
      localStorage.setItem(DEMO_USER_STORAGE_KEY, JSON.stringify(demoUser));
      window.dispatchEvent(new Event("dapur-pintar-auth-change"));
      return demoUser;
    }
    throw err;
  }
}

// GOOGLE LOGIN
export async function loginWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  const userCredential = await signInWithPopup(auth, provider);
  const user = userCredential.user;

  // Create user doc if first time login
  const userDoc = await getDoc(doc(db, "users", user.uid));
  if (!userDoc.exists()) {
    await setDoc(doc(db, "users", user.uid), {
      uid: user.uid,
      name: user.displayName || "User Dapur",
      email: user.email,
      createdAt: serverTimestamp(),
      role: "Pemula",
      location: null,
      favoriteRecipes: [],
      mealPlan: {},
    });
  }

  return user;
}

// LOGOUT
export async function logoutUser(): Promise<void> {
  if (typeof window !== "undefined") {
    localStorage.removeItem(DEMO_USER_STORAGE_KEY);
    window.dispatchEvent(new Event("dapur-pintar-auth-change"));
  }
  await signOut(auth).catch(() => {});
}

// AUTH STATE LISTENER
export function onAuthChange(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}
