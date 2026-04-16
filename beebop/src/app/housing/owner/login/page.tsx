"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function OwnerLoginPage() {
  const router = useRouter();
  const supabase = createClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (signInError) {
      setError(signInError.message);
      setLoading(false);
      return;
    }

    router.push("/housing/owner");
    router.refresh();
  }

  async function handleSkip() {
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/housing/owner/dev-skip", { method: "POST" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error ?? "Skip failed.");
        setLoading(false);
        return;
      }
      router.push("/housing/owner");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Skip failed.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <Link href="/housing" className="text-2xl font-bold text-brand-600">
            BeeBop
          </Link>
          <h1 className="mt-3 text-xl font-bold text-gray-900">Owner sign-in</h1>
          <p className="text-sm text-gray-500 mt-1">List and manage your properties</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-4"
        >
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-housing-400 focus:border-transparent"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-housing-400 focus:border-transparent"
              required
            />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-housing-500 hover:bg-housing-600 text-white font-medium py-2.5 rounded-lg text-sm transition-colors disabled:opacity-50"
          >
            {loading ? "Signing in…" : "Sign in"}
          </button>

          <p className="text-xs text-gray-500 text-center">
            New landlord?{" "}
            <Link href="/housing/owner/signup" className="text-housing-600 hover:text-housing-700 font-medium">
              Create an owner account
            </Link>
          </p>

          <div className="pt-2 border-t border-gray-100">
            <button
              type="button"
              onClick={handleSkip}
              disabled={loading}
              className="w-full text-xs text-gray-500 hover:text-gray-700 underline transition-colors disabled:opacity-50"
            >
              Skip for now (dev)
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
