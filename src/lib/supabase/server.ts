import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getSupabaseConfig, isSupabaseConfigured } from "./client";

export { isSupabaseConfigured };

/**
 * Creates a cookie-aware Supabase server client for Next.js App Router
 * Server Components and Route Handlers. Returns null if Supabase is not configured.
 */
export function createSupabaseServerClient(): SupabaseClient | null {
  const config = getSupabaseConfig();
  if (!config) return null;

  const cookieStore = cookies();

  return createServerClient(config.url, config.anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(
        cookiesToSet: {
          name: string;
          value: string;
          options: CookieOptions;
        }[]
      ) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Called from a Server Component where setting cookies is not permitted.
          // Session refresh cookies are handled in Route Handlers / Middleware.
        }
      },
    },
  });
}
