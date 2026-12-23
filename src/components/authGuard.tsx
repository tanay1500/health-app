"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Session } from "@supabase/supabase-js";
import { LogOut } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import BottomNav from "@/components/bottomNav";

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);

  const isLoginPage = pathname === "/login";

  useEffect(() => {
    let isMounted = true;

    // 1. Check for an existing session on initial load
    supabase.auth.getSession().then(({ data }) => {
      if (!isMounted) return;
      setSession(data.session);
      setChecking(false);
    });

    // 2. Stay in sync whenever you sign in or sign out
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setChecking(false);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (checking) return;

    if (!session && !isLoginPage) {
      router.replace("/login");
    } else if (session && isLoginPage) {
      router.replace("/");
    }
  }, [checking, session, isLoginPage, router]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.replace("/login");
  };

  // Hold rendering while checking session or redirecting
  if (checking || (!session && !isLoginPage) || (session && isLoginPage)) {
    return (
      <div className="mx-auto flex min-h-screen max-w-md items-center justify-center bg-slate-50 shadow-md">
        <p className="text-sm font-medium text-slate-500">
          Loading Health Quest...
        </p>
      </div>
    );
  }

  // Logged-out view (/login): clean shell with no bottom nav
  if (isLoginPage) {
    return (
      <div className="mx-auto min-h-screen max-w-md bg-slate-50 shadow-md">
        {children}
      </div>
    );
  }

  // Logged-in view: normal app shell + subtle Sign Out footer + BottomNav
  return (
    <>
      <div className="mx-auto min-h-screen max-w-md bg-slate-50 pb-24 shadow-md">
        {children}
        <footer className="mt-4 flex justify-center pb-4">
          <button
            onClick={handleSignOut}
            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-400 transition hover:bg-slate-200/60 hover:text-slate-600"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </button>
        </footer>
      </div>
      <BottomNav />
    </>
  );
}
