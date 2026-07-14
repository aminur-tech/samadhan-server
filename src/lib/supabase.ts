import { createClient } from "@supabase/supabase-js";
import { env } from "../config/env";

/**
 * Server-side Supabase client using the service role key.
 * Used ONLY for:
 *  - verifying user JWTs (auth.getUser(token))
 *  - issuing signed URLs for private Storage buckets
 *  - occasional admin tasks
 * Never expose this client or the service role key to the frontend.
 */
export const supabaseAdmin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});
