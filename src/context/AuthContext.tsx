"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { onAuthChange, type AppUser } from "@/lib/auth";
import { getUserProfile } from "@/lib/db";
import type { UserProfileData } from "@/types/recipe";

interface AuthContextType {
  user: AppUser | null;
  userData: UserProfileData | null;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  userData: null,
  loading: true,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [userData, setUserData] = useState<UserProfileData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthChange(async (authUser) => {
      if (authUser) {
        setUser(authUser);
        try {
          const profile = await getUserProfile(authUser.id);
          setUserData(
            profile ?? {
              uid: authUser.id,
              name: authUser.displayName || "User Dapur",
              displayName: authUser.displayName || "User Dapur",
              email: authUser.email || undefined,
              role: "Pemula",
              avatarId: authUser.photoURL || "chef-budi",
              isOnboarded: true,
            }
          );
        } catch (error) {
          console.error("Error fetching user data from Supabase:", error);
        }
      } else {
        setUser(null);
        setUserData(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={{ user, userData, loading }}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
