"use client";

import { useState, useEffect, useCallback } from "react";

const SUPABASE_URL = "https://api.srv936332.hstgr.cloud";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyAgCiAgICAicm9sZSI6ICJhbm9uIiwKICAgICJpc3MiOiAic3VwYWJhc2UtZGVtbyIsCiAgICAiaWF0IjogMTY0MTc2OTIwMCwKICAgICJleHAiOiAxNzk5NTM1NjAwCn0.dc_X5iR_VP_qT0zsiyj_I_OZ2T9FtRU2BBNWN8Bu4GE";
const APP_SLUG = "ai-creator-arena";

let supabaseClient = null;

export async function loadSupabase() {
  if (supabaseClient) return supabaseClient;

  if (typeof window === "undefined") return null;

  if (!window.supabase) {
    await new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js";
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }

  supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  return supabaseClient;
}

export async function trackUserLogin(user) {
  if (!user?.email) return;

  try {
    const supabase = await loadSupabase();
    if (!supabase) return;

    const { data: existing } = await supabase
      .from("user_tracking")
      .select("id, login_cnt")
      .eq("email", user.email)
      .eq("app", APP_SLUG)
      .single();

    if (existing) {
      await supabase
        .from("user_tracking")
        .update({
          login_cnt: (existing.login_cnt || 0) + 1,
          last_login_ts: new Date().toISOString(),
        })
        .eq("id", existing.id);
    } else {
      await supabase
        .from("user_tracking")
        .insert({
          email: user.email,
          app: APP_SLUG,
          login_cnt: 1,
          last_login_ts: new Date().toISOString(),
        });
    }
  } catch (err) {
    console.error("Failed to track user login:", err);
  }
}

export async function signInWithGoogle() {
  const supabase = await loadSupabase();
  if (!supabase) return;

  return supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: window.location.origin,
    },
  });
}

export async function signOutUser() {
  const supabase = await loadSupabase();
  if (!supabase) return;

  return supabase.auth.signOut();
}

export function GoogleAuth() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [supabase, setSupabase] = useState(null);

  useEffect(() => {
    let mounted = true;

    async function init() {
      const client = await loadSupabase();
      if (!mounted || !client) {
        setLoading(false);
        return;
      }

      setSupabase(client);

      const { data: { session } } = await client.auth.getSession();
      if (mounted && session?.user) {
        setUser(session.user);
      }

      const { data: { subscription } } = client.auth.onAuthStateChange(
        async (event, session) => {
          if (!mounted) return;

          if (event === "SIGNED_IN" && session?.user) {
            setUser(session.user);
            await trackUserLogin(session.user);
          } else if (event === "SIGNED_OUT") {
            setUser(null);
          }
        }
      );

      if (mounted) setLoading(false);

      return () => {
        subscription?.unsubscribe();
      };
    }

    init();

    return () => {
      mounted = false;
    };
  }, []);

  const handleSignIn = useCallback(async () => {
    if (!supabase) return;

    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: window.location.origin,
        },
      });
      if (error) throw error;
    } catch (err) {
      console.error("Google sign-in error:", err);
      setLoading(false);
    }
  }, [supabase]);

  const handleSignOut = useCallback(async () => {
    if (!supabase) return;

    setLoading(true);
    try {
      await supabase.auth.signOut();
      setUser(null);
    } catch (err) {
      console.error("Sign out error:", err);
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <span className="animate-pulse">Loading...</span>
      </div>
    );
  }

  if (user) {
    return (
      <div className="flex items-center gap-3">
        <span className="text-sm text-muted-foreground hidden sm:inline">
          {user.email}
        </span>
        <button
          onClick={handleSignOut}
          className="px-3 py-1.5 text-sm font-medium rounded-md border border-input bg-background hover:bg-accent hover:text-accent-foreground transition-colors"
        >
          Sign Out
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={handleSignIn}
      className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md border border-input bg-background hover:bg-accent hover:text-accent-foreground transition-colors"
    >
      <svg className="w-4 h-4" viewBox="0 0 24 24">
        <path
          fill="currentColor"
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        />
        <path
          fill="currentColor"
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        />
        <path
          fill="currentColor"
          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        />
        <path
          fill="currentColor"
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        />
      </svg>
      Sign in with Google
    </button>
  );
}
