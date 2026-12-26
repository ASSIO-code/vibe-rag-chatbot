export interface PublicEnv {
  supabaseUrl: string;
  supabaseAnonKey: string;
}

export function getPublicEnv(): PublicEnv {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl) {
    throw new Error('Missing required env var: NEXT_PUBLIC_SUPABASE_URL');
  }

  if (!supabaseAnonKey) {
    throw new Error('Missing required env var: NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY');
  }

  return { supabaseUrl, supabaseAnonKey };
}
