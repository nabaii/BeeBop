"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function OwnerSignupPage() {
  const router = useRouter();
  const supabase = createClient();
  const [form, setForm] = useState({
    display_name: "",
    email: "",
    password: "",
    phone: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [confirmEmailSent, setConfirmEmailSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const { data, error: signUpError } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: {
        data: { full_name: form.display_name },
      },
    });

    if (signUpError) {
      setError(signUpError.message);
      setLoading(false);
      return;
    }

    // If Supabase is configured with email confirmation required, session will be null.
    // Persist owner profile via a server endpoint that accepts the auth cookie OR user id.
    if (data.session) {
      await fetch("/api/housing/owner/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          display_name: form.display_name,
          phone: form.phone || undefined,
        }),
      });
      router.push("/housing/owner");
      router.refresh();
      return;
    }

    // Email-confirmation flow — profile is created after first login.
    sessionStorage.setItem(
      "pending_owner_profile",
      JSON.stringify({ display_name: form.display_name, phone: form.phone })
    );
    setConfirmEmailSent(true);
    setLoading(false);
  }

  if (confirmEmailSent) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="w-full max-w-sm bg-white rounded-2xl border border-gray-200 p-6 shadow-sm text-center">
          <h1 className="text-lg font-semibold text-gray-900 mb-2">Check your email</h1>
          <p className="text-sm text-gray-600">
            We sent a confirmation link to <strong>{form.email}</strong>. Click it to
            activate your BeeBop owner account, then return here to sign in.
          </p>
          <Link
            href="/housing/owner/login"
            className="mt-4 inline-block text-sm font-medium text-housing-600 hover:text-housing-700"
          >
            Go to sign-in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <Link href="/housing" className="text-2xl font-bold text-brand-600">
            BeeBop
          </Link>
          <h1 className="mt-3 text-xl font-bold text-gray-900">List your property</h1>
          <p className="text-sm text-gray-500 mt-1">Create a BeeBop owner account</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-4"
        >
          {(["display_name", "email", "phone", "password"] as const).map((k) => (
            <div key={k}>
              <label className="block text-sm font-medium text-gray-700 mb-1.5 capitalize">
                {k === "display_name" ? "Display name" : k === "password" ? "Password" : k}
              </label>
              <input
                type={k === "password" ? "password" : k === "email" ? "email" : "text"}
                value={form[k]}
                onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-housing-400 focus:border-transparent"
                required={k !== "phone"}
              />
            </div>
          ))}

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-housing-500 hover:bg-housing-600 text-white font-medium py-2.5 rounded-lg text-sm transition-colors disabled:opacity-50"
          >
            {loading ? "Creating account…" : "Create account"}
          </button>

          <p className="text-xs text-gray-500 text-center">
            Already listing?{" "}
            <Link href="/housing/owner/login" className="text-housing-600 hover:text-housing-700 font-medium">
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
