import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

export interface SupabaseEnvConfig {
  url: string;
  anonKey: string;
}

/**
 * Safely reads and validates Supabase public environment variables.
 * Returns null if variables are missing or still set to template placeholders.
 */
export function getSupabaseConfig(
  env: Record<string, string | undefined> = {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  }
): SupabaseEnvConfig | null {
  const url = (env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  const anonKey = (env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim();

  if (!url || !anonKey) return null;
  if (
    url.includes("your-project-ref") ||
    anonKey.includes("your-supabase-anon")
  ) {
    return null;
  }

  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
  } catch {
    return null;
  }

  return { url, anonKey };
}

/**
 * Returns true only when valid NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY
 * are configured. Otherwise the app gracefully runs in Guest Mode (localStorage).
 */
export function isSupabaseConfigured(
  env?: Record<string, string | undefined>
): boolean {
  return getSupabaseConfig(env) !== null;
}

let cachedBrowserClient: SupabaseClient | null = null;

/**
 * Returns a singleton Supabase browser client, or null when Supabase env vars
 * are not configured (Guest Mode fallback).
 */
export function createSupabaseBrowserClient(): SupabaseClient | null {
  const config = getSupabaseConfig();
  if (!config) return null;

  if (!cachedBrowserClient) {
    cachedBrowserClient = createBrowserClient(config.url, config.anonKey);
  }

  return cachedBrowserClient;
}
