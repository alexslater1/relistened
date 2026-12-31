import { createClient } from "@supabase/supabase-js";

// The key is meant to be public. The rules in db/migrations decide who can
// change anything.
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  { db: { schema: "relistened" } },
);
