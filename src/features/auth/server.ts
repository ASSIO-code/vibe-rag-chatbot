import 'server-only';

import { redirect } from 'next/navigation';

import { canAccessAdminRoute, type UserRole } from '@/entities/auth';
import { createSupabaseServerClient } from '@/shared/supabase/server';

export interface UserSession {
  userId: string;
  email: string;
  role: UserRole;
  department: string | null;
}

export async function getCurrentUserSession(): Promise<UserSession | null> {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !(
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    )
  ) {
    return null;
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, department')
    .eq('id', user.id)
    .maybeSingle();

  const role: UserRole =
    profile?.role === 'admin' ? 'admin' : 'employee';

  return {
    userId: user.id,
    email: user.email ?? '',
    role,
    department: profile?.department ?? null,
  };
}

export async function requireAdminSession(): Promise<UserSession> {
  const session = await getCurrentUserSession();

  if (!session) {
    redirect('/login?next=/admin');
  }

  if (!canAccessAdminRoute(session.role)) {
    redirect('/?error=forbidden');
  }

  return session;
}
