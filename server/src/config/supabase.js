import { env } from "./env.js";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = env.supabaseUrl;
const supabaseKey = env.supabaseKey;

if (!supabaseUrl || !supabaseKey) {
  throw new Error("SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY must be set in the environment.");
}

const supabase = createClient(supabaseUrl, supabaseKey, 
{
    auth: {
        persistSession: false,
        autoRefreshToken: false,
    },
});

export default supabase;