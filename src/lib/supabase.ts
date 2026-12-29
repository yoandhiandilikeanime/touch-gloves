import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

export const supabaseConfigured = Boolean(url && key);

function browserClient() {
  if (!url || !key || typeof window === "undefined") return { client: null, error: "" };

  try {
    return { client: createClient(url, key), error: "" };
  } catch {
    return { client: null, error: "Check the project URL and browser key in .env.local, then restart the app." };
  }
}

export const { client: supabase, error: supabaseSetupError } = browserClient();
