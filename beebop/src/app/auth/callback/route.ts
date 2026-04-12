import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Handles Supabase email-confirmation / magic-link redirects.
// Exchanges the `code` query param for an authenticated session cookie,
// then forwards the user to the next URL (defaults to owner dashboard).
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/housing/owner";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/housing/owner/login?error=auth_callback_failed`);
}
