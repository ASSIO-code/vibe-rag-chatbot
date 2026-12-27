'use client';

import { Suspense, useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';

import { getSafeNextPath } from '@/entities/auth';
import { createSupabaseBrowserClient } from '@/shared/supabase/client';

type AuthMode =
  | 'login'
  | 'signup'
  | 'find-id'
  | 'forgot-password'
  | 'mfa'
  | 'mfa-enroll';

function getFriendlyAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('already registered') || lower.includes('already exists')) {
    return '이미 가입된 이메일입니다. 로그인으로 전환해 주세요.';
  }
  if (lower.includes('password should be at least')) {
    return '비밀번호는 최소 6자 이상이어야 합니다.';
  }
  if (lower.includes('invalid login credentials')) {
    return '이메일 또는 비밀번호가 올바르지 않습니다.';
  }
  if (lower.includes('email not confirmed')) {
    return '이메일 인증이 완료되지 않았습니다. 받은 편지함을 확인해 주세요.';
  }
  if (lower.includes('invalid totp code') || lower.includes('verification code')) {
    return 'OTP 인증 코드가 올바르지 않습니다. 다시 확인해 주세요.';
  }
  if (lower.includes('rate limit')) {
    return '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.';
  }
  return message;
}

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isMfaRedirect = searchParams.get('mode') === 'mfa';
  const initialError =
    searchParams.get('error') === 'oauth'
      ? '구글 로그인에 실패했습니다. 다시 시도해 주세요.'
      : null;

  const [mode, setMode] = useState<AuthMode>(isMfaRedirect ? 'mfa' : 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(initialError);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isOAuthLoading, setIsOAuthLoading] = useState(false);
  const [isMfaPreparing, setIsMfaPreparing] = useState(isMfaRedirect);
  const [mfaFactorId, setMfaFactorId] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState('');
  const [mfaQrCode, setMfaQrCode] = useState<string | null>(null);
  const [mfaSecret, setMfaSecret] = useState<string | null>(null);

  const startMfaStep = useCallback(
    async (
      supabase: ReturnType<typeof createSupabaseBrowserClient>,
    ): Promise<boolean> => {
      const { data: factorsData, error: factorsError } =
        await supabase.auth.mfa.listFactors();

      if (factorsError) {
        setErrorMessage(getFriendlyAuthError(factorsError.message));
        return false;
      }

      const verifiedTotpFactor = factorsData?.totp?.find(
        (factor) => factor.status === 'verified',
      );

      if (verifiedTotpFactor) {
        setMfaFactorId(verifiedTotpFactor.id);
        setMfaQrCode(null);
        setMfaSecret(null);
        setMfaCode('');
        setErrorMessage(null);
        setSuccessMessage(null);
        setMode('mfa');
        return true;
      }

      // Remove any stale unverified TOTP factors before enrolling a new one.
      const unverifiedTotpFactors =
        factorsData?.all?.filter(
          (factor) => factor.factor_type === 'totp' && factor.status !== 'verified',
        ) ?? [];

      for (const factor of unverifiedTotpFactors) {
        await supabase.auth.mfa.unenroll({ factorId: factor.id });
      }

      const { data: enrollData, error: enrollError } =
        await supabase.auth.mfa.enroll({
          factorType: 'totp',
          friendlyName: 'Google OTP',
        });

      if (enrollError || !enrollData) {
        setErrorMessage(
          enrollError
            ? getFriendlyAuthError(enrollError.message)
            : 'Google OTP 등록을 시작할 수 없습니다. Supabase MFA(TOTP) 설정을 확인해 주세요.',
        );
        return false;
      }

      setMfaFactorId(enrollData.id);
      setMfaQrCode(enrollData.totp.qr_code);
      setMfaSecret(enrollData.totp.secret);
      setMfaCode('');
      setErrorMessage(null);
      setSuccessMessage(null);
      setMode('mfa-enroll');
      return true;
    },
    [],
  );

  useEffect(() => {
    if (!isMfaRedirect) return;

    let cancelled = false;

    async function initOAuthMfa() {
      try {
        const supabase = createSupabaseBrowserClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (cancelled) return;

        if (!user) {
          setErrorMessage('로그인 세션을 찾을 수 없습니다. 다시 로그인해 주세요.');
          setMode('login');
          return;
        }

        const { data: aalData } =
          await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

        if (cancelled) return;

        if (aalData?.currentLevel === 'aal2') {
          router.push(getSafeNextPath(searchParams.get('next')));
          router.refresh();
          return;
        }

        const ok = await startMfaStep(supabase);
        if (!cancelled && !ok) {
          setMode('login');
        }
      } catch {
        if (!cancelled) {
          setErrorMessage('Supabase 환경변수가 설정되지 않았습니다. (.env.local 확인)');
          setMode('login');
        }
      } finally {
        if (!cancelled) {
          setIsMfaPreparing(false);
        }
      }
    }

    void initOAuthMfa();

    return () => {
      cancelled = true;
    };
  }, [isMfaRedirect, router, searchParams, startMfaStep]);

  async function handleGoogleLogin() {
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsOAuthLoading(true);

    try {
      const supabase = createSupabaseBrowserClient();
      const nextPath = getSafeNextPath(searchParams.get('next'));
      const callbackUrl = new URL('/auth/callback', window.location.origin);
      if (nextPath !== '/') {
        callbackUrl.searchParams.set('next', nextPath);
      }

      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: callbackUrl.toString(),
        },
      });

      if (error) {
        setErrorMessage(getFriendlyAuthError(error.message));
        setIsOAuthLoading(false);
      }
    } catch {
      setErrorMessage('Supabase 환경변수가 설정되지 않았습니다. (.env.local 확인)');
      setIsOAuthLoading(false);
    }
  }

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode);
    setErrorMessage(null);
    setSuccessMessage(null);
    setConfirmPassword('');
    setMfaCode('');
    if (nextMode !== 'mfa' && nextMode !== 'mfa-enroll') {
      setMfaFactorId(null);
      setMfaQrCode(null);
      setMfaSecret(null);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (mode === 'signup') {
      if (password.length < 6) {
        setErrorMessage('비밀번호는 최소 6자 이상이어야 합니다.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage('비밀번호가 일치하지 않습니다.');
        return;
      }
    }

    setIsSubmitting(true);

    try {
      const supabase = createSupabaseBrowserClient();

      if (mode === 'forgot-password') {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });

        if (error) {
          setErrorMessage(getFriendlyAuthError(error.message));
          return;
        }

        setSuccessMessage(
          '입력하신 이메일로 비밀번호 재설정 링크를 발송했습니다. 받은 편지함을 확인해 주세요.',
        );
        return;
      }

      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
        });

        if (error) {
          setErrorMessage(getFriendlyAuthError(error.message));
          return;
        }

        if (data.session) {
          const params = new URLSearchParams(window.location.search);
          router.push(getSafeNextPath(params.get('next')));
          router.refresh();
          return;
        }

        setSuccessMessage(
          '회원가입이 완료되었습니다. 이메일로 발송된 인증 링크를 확인한 뒤 로그인해 주세요.',
        );
        setPassword('');
        setConfirmPassword('');
        setMode('login');
        return;
      }

      if (mode === 'mfa' || mode === 'mfa-enroll') {
        const cleanCode = mfaCode.replace(/\s+/g, '');
        if (!/^\d{6}$/.test(cleanCode)) {
          setErrorMessage('구글 OTP 앱의 6자리 숫자 코드를 입력해 주세요.');
          return;
        }
        if (!mfaFactorId) {
          setErrorMessage('인증 정보를 찾을 수 없습니다. 다시 로그인해 주세요.');
          switchMode('login');
          return;
        }

        const { error } = await supabase.auth.mfa.challengeAndVerify({
          factorId: mfaFactorId,
          code: cleanCode,
        });

        if (error) {
          setErrorMessage(getFriendlyAuthError(error.message));
          return;
        }

        const params = new URLSearchParams(window.location.search);
        router.push(getSafeNextPath(params.get('next')));
        router.refresh();
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        setErrorMessage(getFriendlyAuthError(error.message));
        return;
      }

      await startMfaStep(supabase);
      return;
    } catch {
      setErrorMessage('Supabase 환경변수가 설정되지 않았습니다. (.env.local 확인)');
    } finally {
      setIsSubmitting(false);
    }
  }

  const isSignup = mode === 'signup';
  const isFindId = mode === 'find-id';
  const isForgotPassword = mode === 'forgot-password';
  const isMfa = mode === 'mfa';
  const isMfaEnroll = mode === 'mfa-enroll';
  const isMfaStep = isMfa || isMfaEnroll;
  const isRecoveryMode = isFindId || isForgotPassword || isMfaStep;

  async function handleCancelMfa() {
    try {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
    } catch {
      // Ignore sign-out errors and reset UI to login mode.
    }
    switchMode('login');
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-neutral-50 px-4">
      <div className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white p-8 shadow-sm">
        <div className="mb-6 text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
            Grounding Desk
          </p>
          <h1 className="mt-1 text-xl font-semibold text-neutral-900">
            {isMfaEnroll
              ? 'Google OTP 등록'
              : isMfa
                ? '2차 인증 (Google OTP)'
                : isFindId
                  ? '아이디(이메일) 찾기'
                  : isForgotPassword
                    ? '비밀번호 찾기'
                    : isSignup
                      ? '사내 계정 회원가입'
                      : '사내 계정 로그인'}
          </h1>
          <p className="mt-2 text-sm text-neutral-500">
            {isMfaEnroll
              ? '처음 로그인 시 Google OTP 앱으로 아래 QR 코드를 스캔한 뒤 6자리 코드를 입력해 주세요.'
              : isMfa
                ? 'Google OTP 앱에 표시된 6자리 인증 코드를 입력해 주세요.'
                : isFindId
                  ? '사내 계정은 가입 시 사용한 이메일을 아이디로 사용합니다.'
                  : isForgotPassword
                    ? '가입한 이메일을 입력하시면 비밀번호 재설정 링크를 보내드립니다.'
                    : isSignup
                      ? '이메일과 비밀번호로 새 계정을 등록합니다.'
                      : '지식 관리 기능은 관리자 권한이 필요합니다.'}
          </p>
        </div>

        {!isRecoveryMode ? (
          <div className="mb-5 grid grid-cols-2 rounded-lg bg-neutral-100 p-1">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`rounded-md py-1.5 text-sm font-medium transition ${
                !isSignup
                  ? 'bg-white text-neutral-900 shadow-sm'
                  : 'text-neutral-500 hover:text-neutral-900'
              }`}
            >
              로그인
            </button>
            <button
              type="button"
              onClick={() => switchMode('signup')}
              className={`rounded-md py-1.5 text-sm font-medium transition ${
                isSignup
                  ? 'bg-white text-neutral-900 shadow-sm'
                  : 'text-neutral-500 hover:text-neutral-900'
              }`}
            >
              회원가입
            </button>
          </div>
        ) : null}

        {isFindId ? (
          <div className="space-y-4">
            <div className="space-y-2 rounded-lg border border-neutral-200 bg-neutral-50 p-4 text-xs leading-relaxed text-neutral-600">
              <p>
                현재 시스템은 별도의 이름·사번 본인확인 정보를 저장하지 않아
                자동 아이디 조회를 지원하지 않습니다.
              </p>
              <p>
                가입 시 사용한 <span className="font-medium text-neutral-900">사내 이메일</span>로
                로그인하거나, 기억나지 않는 경우 관리자에게 문의해 주세요.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => switchMode('forgot-password')}
                className="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm font-medium text-neutral-700 transition hover:bg-neutral-50"
              >
                비밀번호 찾기
              </button>
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="rounded-lg bg-neutral-900 px-3 py-2 text-sm font-medium text-white transition hover:bg-neutral-800"
              >
                로그인하기
              </button>
            </div>
          </div>
        ) : isMfaStep ? (
          isMfaPreparing ? (
            <div className="py-6 text-center text-sm text-neutral-500">
              Google OTP 인증 정보를 확인하고 있습니다...
            </div>
          ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {isMfaEnroll && mfaQrCode ? (
              <div className="space-y-2 rounded-lg border border-neutral-200 bg-neutral-50 p-4 text-center">
                <img
                  src={mfaQrCode}
                  alt="Google OTP QR Code"
                  className="mx-auto h-40 w-40 rounded-md bg-white p-2"
                />
                {mfaSecret ? (
                  <p className="break-all text-[11px] text-neutral-500">
                    수동 입력 키:{' '}
                    <span className="font-mono font-medium text-neutral-800">
                      {mfaSecret}
                    </span>
                  </p>
                ) : null}
              </div>
            ) : null}

            <div>
              <label
                htmlFor="mfa-code"
                className="mb-1 block text-sm font-medium text-neutral-700"
              >
                인증 코드 (6자리)
              </label>
              <input
                id="mfa-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                maxLength={6}
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456"
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-center text-lg tracking-widest outline-none focus:border-neutral-900"
              />
            </div>

            {errorMessage ? (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
                {errorMessage}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={isSubmitting || mfaCode.length !== 6}
              className="w-full rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:opacity-50"
            >
              {isSubmitting
                ? '인증 중...'
                : isMfaEnroll
                  ? 'OTP 등록하고 로그인'
                  : '인증하고 로그인'}
            </button>

            <div className="pt-1 text-center text-xs text-neutral-500">
              <button
                type="button"
                onClick={handleCancelMfa}
                className="underline-offset-4 hover:text-neutral-900 hover:underline"
              >
                취소하고 로그인으로 돌아가기
              </button>
            </div>
          </form>
          )
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="mb-1 block text-sm font-medium text-neutral-700"
              >
                이메일
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900"
              />
            </div>

            {!isForgotPassword ? (
              <div>
                <label
                  htmlFor="password"
                  className="mb-1 block text-sm font-medium text-neutral-700"
                >
                  비밀번호
                </label>
                <input
                  id="password"
                  type="password"
                  required
                  minLength={isSignup ? 6 : undefined}
                  autoComplete={isSignup ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900"
                />
              </div>
            ) : null}

            {isSignup ? (
              <div>
                <label
                  htmlFor="confirm-password"
                  className="mb-1 block text-sm font-medium text-neutral-700"
                >
                  비밀번호 확인
                </label>
                <input
                  id="confirm-password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900"
                />
              </div>
            ) : null}

            {errorMessage ? (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
                {errorMessage}
              </p>
            ) : null}

            {successMessage ? (
              <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                {successMessage}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={isSubmitting || isOAuthLoading}
              className="w-full rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:opacity-50"
            >
              {isSubmitting
                ? isForgotPassword
                  ? '메일 발송 중...'
                  : isSignup
                    ? '가입 중...'
                    : '로그인 중...'
                : isForgotPassword
                  ? '재설정 링크 보내기'
                  : isSignup
                    ? '회원가입'
                    : '로그인'}
            </button>

            {!isRecoveryMode ? (
              <>
                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-neutral-200" />
                  <span className="mx-3 shrink-0 text-xs text-neutral-400">
                    또는
                  </span>
                  <div className="flex-grow border-t border-neutral-200" />
                </div>

                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={isSubmitting || isOAuthLoading}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-neutral-300 bg-white px-4 py-2.5 text-sm font-medium text-neutral-700 transition hover:bg-neutral-50 disabled:opacity-50"
                >
                  <svg
                    aria-hidden="true"
                    className="h-4 w-4"
                    viewBox="0 0 24 24"
                  >
                    <path
                      fill="#4285F4"
                      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                    />
                  </svg>
                  {isOAuthLoading ? 'Google로 이동 중...' : 'Google로 계속하기'}
                </button>
              </>
            ) : null}

            {mode === 'login' ? (
              <div className="flex items-center justify-center gap-3 pt-1 text-xs text-neutral-500">
                <button
                  type="button"
                  onClick={() => switchMode('find-id')}
                  className="underline-offset-4 hover:text-neutral-900 hover:underline"
                >
                  아이디 찾기
                </button>
                <span aria-hidden="true" className="text-neutral-300">
                  |
                </span>
                <button
                  type="button"
                  onClick={() => switchMode('forgot-password')}
                  className="underline-offset-4 hover:text-neutral-900 hover:underline"
                >
                  비밀번호 찾기
                </button>
              </div>
            ) : isForgotPassword ? (
              <div className="pt-1 text-center text-xs text-neutral-500">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="underline-offset-4 hover:text-neutral-900 hover:underline"
                >
                  로그인으로 돌아가기
                </button>
              </div>
            ) : null}
          </form>
        )}

        <div className="mt-6 text-center">
          <Link
            href="/"
            className="text-xs text-neutral-500 underline-offset-4 hover:underline"
          >
            채팅 화면으로 돌아가기
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-neutral-50 px-4 text-sm text-neutral-500">
          로그인 화면을 불러오고 있습니다...
        </main>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
