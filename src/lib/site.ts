/**
 * Resolves the canonical application base URL across Vercel Production,
 * Vercel Preview, custom deployments, and local development environments.
 */
export function getSiteUrl(
  env: Record<string, string | undefined> = {
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    VERCEL_PROJECT_PRODUCTION_URL: process.env.VERCEL_PROJECT_PRODUCTION_URL,
    VERCEL_URL: process.env.VERCEL_URL,
  }
): string {
  const explicit = (env.NEXT_PUBLIC_SITE_URL || "").trim().replace(/\/+$/, "");
  if (explicit) {
    return explicit.startsWith("http") ? explicit : `https://${explicit}`;
  }

  const prodDomain = (env.VERCEL_PROJECT_PRODUCTION_URL || "")
    .trim()
    .replace(/\/+$/, "");
  if (prodDomain) {
    return prodDomain.startsWith("http") ? prodDomain : `https://${prodDomain}`;
  }

  const previewDomain = (env.VERCEL_URL || "").trim().replace(/\/+$/, "");
  if (previewDomain) {
    return previewDomain.startsWith("http")
      ? previewDomain
      : `https://${previewDomain}`;
  }

  return "http://localhost:3000";
}
