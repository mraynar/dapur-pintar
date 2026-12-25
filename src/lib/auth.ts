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

// LOGIN
export async function loginUser(email: string, password: string): Promise<User> {
  const userCredential = await signInWithEmailAndPassword(auth, email, password);
  return userCredential.user;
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
  await signOut(auth);
}

// AUTH STATE LISTENER
export function onAuthChange(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}
