"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Zap } from "lucide-react";
import Cookies from "js-cookie";
import { api, setAuthCookies } from "@/lib/api";
import { useStore } from "@/store/useStore";

export default function LoginPage() {
  const router = useRouter();
  const { isAuthenticated, setUser } = useStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const hasCookies = !!(Cookies.get("access_token") || Cookies.get("refresh_token"));
    if (isAuthenticated && hasCookies) router.push("/dashboard");
  }, [isAuthenticated, router]);

  // Handle OAuth callback code in URL after Google redirect
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    if (!code) return;

    setLoading(true);
    api
      .post("/auth/google/callback", {
        code,
        redirect_uri: `${window.location.origin}/login`,
      })
      .then(async ({ data }) => {
        setAuthCookies(data.access_token, data.refresh_token);
        const me = await api.get("/auth/me");
        setUser(me.data);
        router.push("/dashboard");
      })
      .catch(() => setError("Authentication failed. Please try again."))
      .finally(() => setLoading(false));
  }, []);

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/auth/google/url");
      window.location.href = data.url;
    } catch {
      setError("Could not start Google login.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-dark-900 bg-grid-pattern bg-grid-pattern flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="flex items-center justify-center gap-3 mb-10">
          <div className="w-10 h-10 rounded-xl bg-accent/20 border border-accent/30 flex items-center justify-center">
            <Zap className="w-5 h-5 text-accent" />
          </div>
          <span className="text-2xl font-bold text-white">SaaS Dashboard</span>
        </div>

        <div className="card text-center">
          <h1 className="text-2xl font-bold text-white mb-2">Welcome back</h1>
          <p className="text-gray-400 mb-8 text-sm">Sign in to access your dashboard</p>

          {error && (
            <div className="mb-6 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
              {error}
            </div>
          )}

          <button
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-xl
                       bg-white text-gray-900 font-medium hover:bg-gray-100
                       active:scale-95 transition-all duration-150 disabled:opacity-60"
          >
            <GoogleIcon />
            {loading ? "Connecting..." : "Continue with Google"}
          </button>

          <p className="mt-6 text-xs text-gray-500">
            By signing in you agree to our Terms of Service and Privacy Policy.
          </p>
        </div>

        <p className="text-center mt-6 text-xs text-gray-600">
          100 free tokens on signup. No credit card required.
        </p>
      </div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18">
      <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.616z" />
      <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z" />
      <path fill="#FBBC05" d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z" />
      <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z" />
    </svg>
  );
}
