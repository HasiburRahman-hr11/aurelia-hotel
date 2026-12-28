export function getSupabaseUrl(): string | undefined {
  return process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
}

export function getSupabaseAnonKey(): string | undefined {
  return process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
}

export function isSupabaseConfigured(): boolean {
  const configured = Boolean(
    getSupabaseUrl() &&
      getSupabaseAnonKey() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY
  );

  // Never fall back to a filesystem database inside a serverless production runtime.
  if (!configured && process.env.NODE_ENV === "production") {
    throw new Error(
      "Supabase is not fully configured. Set SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL), SUPABASE_ANON_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY), and SUPABASE_SERVICE_ROLE_KEY."
    );
  }

  return configured;
}

export function isStripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

export function getAppUrl(): string {
  return (
    process.env.APP_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "http://localhost:3000"
  ).replace(/\/$/, "");
}

export function getSessionSecret(): string {
  const secret = process.env.AURELIA_SESSION_SECRET;
  if (process.env.NODE_ENV === "production" && !secret) {
    throw new Error("AURELIA_SESSION_SECRET must be configured in production.");
  }
  return secret || "aurelia-dev-session-secret-change-in-production";
}
