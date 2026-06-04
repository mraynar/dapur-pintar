import { initializeApp, getApp, getApps } from "firebase/app";
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut,
  User,
  setPersistence,
  browserLocalPersistence
} from "firebase/auth";
import { 
  getFirestore, 
  collection, 
  doc, 
  setDoc, 
  deleteDoc, 
  getDocs,
  query,
  where
} from "firebase/firestore";
import firebaseConfig from "../../firebase-applet-config.json";

const isFirebaseConfigured = !!(firebaseConfig.apiKey && firebaseConfig.projectId);

let app;
let auth: any = null;
let db: any = null;
let googleProvider: any = null;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid,
      email: auth?.currentUser?.email,
      emailVerified: auth?.currentUser?.emailVerified,
      isAnonymous: auth?.currentUser?.isAnonymous,
      tenantId: auth?.currentUser?.tenantId,
      providerInfo: auth?.currentUser?.providerData?.map((provider: any) => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

if (isFirebaseConfigured) {
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    auth = getAuth(app);
    // CRITICAL: The app will break without referencing the proper database ID:
    db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
    googleProvider = new GoogleAuthProvider();
    
    // Set local persistence
    setPersistence(auth, browserLocalPersistence).catch((err) => {
      console.warn("Firebase Auth persistence error:", err);
    });
  } catch (err) {
    console.error("Firebase initialization failed:", err);
  }
} else {
  console.log("Firebase is not fully configured yet. DapurPintar will run in seamless Local Storage fallback mode.");
}

export { auth, db, googleProvider, isFirebaseConfigured };

// Custom hook / helper interface for simulated Auth & Database
export interface Profile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
}

// Global local persistence helpers for saved recipes when Firebase is offline / local mode
export function getLocalSavedRecipes(): any[] {
  try {
    const saved = localStorage.getItem("dapurpintar_saved_recipes");
    return saved ? JSON.parse(saved) : [];
  } catch (e) {
    return [];
  }
}

export function saveLocalRecipe(recipe: any) {
  try {
    // 1. Maintain dapurpintar_saved_recipes
    const list = getLocalSavedRecipes();
    if (!list.some(r => r.id === recipe.id)) {
      list.push({ ...recipe, savedAt: new Date().toISOString() });
      localStorage.setItem("dapurpintar_saved_recipes", JSON.stringify(list));
    }

    // 2. Co-maintain dp_favorites
    const dpFavsRaw = localStorage.getItem("dp_favorites");
    const dpFavs = dpFavsRaw ? JSON.parse(dpFavsRaw) : [];
    if (!dpFavs.some((r: any) => r.id === recipe.id)) {
      dpFavs.push({
        id: recipe.id,
        name: recipe.nama,
        description: recipe.deskripsi,
        time: recipe.waktuMasak,
        calories: recipe.kalori,
        difficulty: recipe.kesulitan,
        image: recipe.gambar || "",
        ingredients: recipe.bahan || []
      });
      localStorage.setItem("dp_favorites", JSON.stringify(dpFavs));
    }
  } catch (e) {
    console.error(e);
  }
}

export function deleteLocalRecipe(recipeId: string) {
  try {
    // 1. Maintain dapurpintar_saved_recipes
    const list = getLocalSavedRecipes();
    const filtered = list.filter(r => r.id !== recipeId);
    localStorage.setItem("dapurpintar_saved_recipes", JSON.stringify(filtered));

    // 2. Co-maintain dp_favorites
    const dpFavsRaw = localStorage.getItem("dp_favorites");
    if (dpFavsRaw) {
      const dpFavs = JSON.parse(dpFavsRaw);
      const dpFiltered = dpFavs.filter((r: any) => r.id !== recipeId);
      localStorage.setItem("dp_favorites", JSON.stringify(dpFiltered));
    }
  } catch (e) {
    console.error(e);
  }
}
