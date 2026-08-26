const requiredPublicEnv = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
};

export function getPublicEnv() {
  return requiredPublicEnv;
}

export function getAppTimezone() {
  return process.env.APP_TIMEZONE || "America/El_Salvador";
}

export function getAppUrl() {
  return process.env.APP_URL || "http://localhost:3000";
}

export function requireServerEnv(name: string) {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing environment variable: ${name}`);
  }

  return value;
}
