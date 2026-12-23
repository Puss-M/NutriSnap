"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useRouter, usePathname } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { getUser, isDemoMode, onAuthStateChange, signOut as authSignOut } from "@/lib/supabase";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  /** True while browsing the browser-local demo (no account, no network). */
  demo: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  demo: false,
  signOut: async () => {},
});

export function useAuth() {
  return useContext(AuthContext);
}

// Routes that do not require authentication
const publicRoutes = ["/login", "/signup"];

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [demo, setDemo] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // Demo visitors never touch Supabase — not even to check for a session.
    if (isDemoMode()) {
      // Defer past the effect body: avoids a synchronous cascading render.
      const timer = window.setTimeout(() => {
        setDemo(true);
        setLoading(false);
      }, 0);
      return () => window.clearTimeout(timer);
    }

    let active = true;
    let subscription: { unsubscribe: () => void } | undefined;

    getUser()
      .then((nextUser) => {
        if (!active) return;
        setUser(nextUser);
        setLoading(false);
      })
      .catch(() => {
        // Supabase unreachable: fall through to the login screen instead of hanging.
        if (active) setLoading(false);
      });

    try {
      const { data } = onAuthStateChange((_event, session) => {
        if (!active) return;
        setUser(session?.user ?? null);
        setLoading(false);
      });
      subscription = data.subscription;
    } catch {
      // Auth listener is best-effort; the initial getUser above already settled state.
    }

    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (loading) return;
    const isPublicRoute = publicRoutes.some((route) => pathname?.startsWith(route));
    if (!user && !demo && !isPublicRoute) {
      router.replace("/login");
    }
  }, [user, demo, loading, pathname, router]);

  const handleSignOut = async () => {
    await authSignOut();
    setUser(null);
    setDemo(false);
    router.replace("/login");
  };

  if (loading) {
    return (
      <div className="grid min-h-dvh place-items-center bg-canvas">
        <div
          className="h-7 w-7 animate-spin rounded-full border-2 border-line border-t-primary"
          aria-label="正在加载"
        />
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, loading, demo, signOut: handleSignOut }}>
      {children}
    </AuthContext.Provider>
  );
}
