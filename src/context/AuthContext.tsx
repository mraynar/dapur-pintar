"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { onAuthChange, getStoredDemoUser } from "@/lib/auth";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { User } from "firebase/auth";
import type { UserProfileData } from "@/types/recipe";

interface AuthContextType {
  user: User | null;
  userData: UserProfileData | null;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType>({ user: null, userData: null, loading: true });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [userData, setUserData] = useState<UserProfileData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const syncDemoOrGuest = () => {
      const demoUser = getStoredDemoUser();
      if (demoUser) {
        setUser(demoUser);
        setUserData({
          uid: demoUser.uid,
          name: demoUser.displayName || "Chef Demo",
          email: demoUser.email || "demo@dapurpintar.id",
          role: "Pemula",
          avatarId: "chef-budi",
          isOnboarded: true,
        });
      } else {
        setUser(null);
        setUserData(null);
      }
      setLoading(false);
    };

    const unsubscribe = onAuthChange(async (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);
        try {
          const docSnap = await getDoc(doc(db, "users", firebaseUser.uid));
          if (docSnap.exists()) {
            setUserData(docSnap.data() as UserProfileData);
          }
        } catch (error) {
          console.error("Error fetching user data from Firestore:", error);
        }
        setLoading(false);
      } else {
        syncDemoOrGuest();
      }
    });

    window.addEventListener("dapur-pintar-auth-change", syncDemoOrGuest);
    return () => {
      unsubscribe();
      window.removeEventListener("dapur-pintar-auth-change", syncDemoOrGuest);
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, userData, loading }}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
