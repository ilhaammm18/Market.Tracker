import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * OAuth & Email Confirmation Callback Handler for @supabase/ssr.
 * Exchanges the authorization code for a persisted session cookie and redirects back.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const nextParam = searchParams.get("next") || "/";
  const safeNext = nextParam.startsWith("/") ? nextParam : "/";

  if (!code) {
    return NextResponse.redirect(`${origin}${safeNext}`);
  }

  const supabase = createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.redirect(`${origin}${safeNext}?auth=guest`);
  }

  try {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${safeNext}`);
    }
  } catch {
    // Fall through to error redirect below
  }

  return NextResponse.redirect(`${origin}${safeNext}?auth_error=callback_failed`);
}
