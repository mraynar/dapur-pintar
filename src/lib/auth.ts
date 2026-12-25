import { createClient } from "@/utils/supabase/client";
import type { User as SupabaseUser } from "@supabase/supabase-js";

export interface AppUser {
  id: string;
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}

function mapSupabaseUser(user: SupabaseUser | null): AppUser | null {
  if (!user) return null;
  const meta = user.user_metadata || {};
  return {
    id: user.id,
    uid: user.id,
    email: user.email ?? null,
    displayName: (meta.name as string) || (meta.full_name as string) || user.email?.split("@")[0] || "User Dapur",
    photoURL: (meta.avatar_id as string) || (meta.avatar_url as string) || "chef-budi",
  };
}

// REGISTER
export async function registerUser(name: string, email: string, password: string): Promise<AppUser> {
  const supabase = createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        name,
        full_name: name,
      },
    },
  });

  if (error) {
    throw error;
  }

  const mapped = mapSupabaseUser(data.user);
  if (!mapped) {
    throw new Error("Gagal membuat akun Supabase.");
  }

  // Ensure profile row exists if table is ready
  await supabase
    .from("profiles")
    .upsert({
      id: mapped.id,
      name,
      email,
      role: "Pemula",
    })
    .then(() => undefined, () => undefined);

  return mapped;
}

// LOGIN
export async function loginUser(email: string, password: string): Promise<AppUser> {
  const supabase = createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    throw error;
  }

  const mapped = mapSupabaseUser(data.user);
  if (!mapped) {
    throw new Error("Gagal masuk ke akun Supabase.");
  }
  return mapped;
}

// GOOGLE LOGIN
export async function loginWithGoogle(): Promise<void> {
  const supabase = createClient();
  const redirectTo =
    typeof window !== "undefined" ? `${window.location.origin}/home` : undefined;

  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo },
  });

  if (error) {
    throw error;
  }
}

// LOGOUT
export async function logoutUser(): Promise<void> {
  const supabase = createClient();
  await supabase.auth.signOut();
}

// AUTH STATE LISTENER
export function onAuthChange(callback: (user: AppUser | null) => void) {
  const supabase = createClient();

  supabase.auth.getUser().then(({ data }) => {
    callback(mapSupabaseUser(data.user));
  });

  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((_event, session) => {
    callback(mapSupabaseUser(session?.user ?? null));
  });

  return () => {
    subscription.unsubscribe();
  };
}
