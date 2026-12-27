'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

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

function getSafeNextPath(nextPath: string | null): string {
  if (!nextPath) return '/';
  if (!nextPath.startsWith('/') || nextPath.startsWith('//') || nextPath.includes('\\')) {
    return '/';
  }
  return nextPath;
}

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mfaFactorId, setMfaFactorId] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState('');
  const [mfaQrCode, setMfaQrCode] = useState<string | null>(null);
  const [mfaSecret, setMfaSecret] = useState<string | null>(null);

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

      const { data: factorsData, error: factorsError } =
        await supabase.auth.mfa.listFactors();

      if (factorsError) {
        setErrorMessage(getFriendlyAuthError(factorsError.message));
        return;
      }

      const verifiedTotpFactor = factorsData?.totp?.find(
        (factor) => factor.status === 'verified',
      );

      if (verifiedTotpFactor) {
        setMfaFactorId(verifiedTotpFactor.id);
        setMfaCode('');
        setErrorMessage(null);
        setSuccessMessage(null);
        setMode('mfa');
        return;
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
        return;
      }

      setMfaFactorId(enrollData.id);
      setMfaQrCode(enrollData.totp.qr_code);
      setMfaSecret(enrollData.totp.secret);
      setMfaCode('');
      setErrorMessage(null);
      setSuccessMessage(null);
      setMode('mfa-enroll');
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
              disabled={isSubmitting}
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
