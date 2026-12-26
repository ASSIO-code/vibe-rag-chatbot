import 'server-only';

export interface ServerEnv {
  supabaseServiceRoleKey: string;
  geminiApiKey: string;
}

export function getServerEnv(): ServerEnv {
  const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const geminiApiKey = process.env.GEMINI_API_KEY;

  if (!supabaseServiceRoleKey) {
    throw new Error('Missing required env var: SUPABASE_SERVICE_ROLE_KEY');
  }

  if (!geminiApiKey) {
    throw new Error('Missing required env var: GEMINI_API_KEY');
  }

  return { supabaseServiceRoleKey, geminiApiKey };
}
