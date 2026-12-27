import { NextResponse } from 'next/server';

import { getSafeNextPath } from '@/entities/auth';
import { createSupabaseServerClient } from '@/shared/supabase/server';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const nextPath = getSafeNextPath(searchParams.get('next'));

  const forwardedHost = request.headers.get('x-forwarded-host');
  const isLocalEnv = process.env.NODE_ENV === 'development';
  const redirectBase =
    !isLocalEnv && forwardedHost ? `https://${forwardedHost}` : origin;

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      const { data: aalData } =
        await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

      if (aalData?.currentLevel === 'aal2') {
        return NextResponse.redirect(`${redirectBase}${nextPath}`);
      }

      const mfaUrl = new URL('/login', redirectBase);
      mfaUrl.searchParams.set('mode', 'mfa');
      if (nextPath !== '/') {
        mfaUrl.searchParams.set('next', nextPath);
      }
      return NextResponse.redirect(mfaUrl);
    }
  }

  const loginErrorUrl = new URL('/login', redirectBase);
  loginErrorUrl.searchParams.set('error', 'oauth');
  if (nextPath !== '/') {
    loginErrorUrl.searchParams.set('next', nextPath);
  }
  return NextResponse.redirect(loginErrorUrl);
}
