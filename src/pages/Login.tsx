import { useState, type FormEvent } from 'react';
import { isAxiosError } from 'axios';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { consumeSessionExpiredFlag } from '../api/client';
import { useAuth } from '../hooks/useAuth';

const OFFICE_BG_URL =
  'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1920&q=80';

function getRedirectPath(state: unknown): string {
  if (typeof state === 'object' && state !== null && 'from' in state) {
    const from = (state as { from?: unknown }).from;
    if (typeof from === 'object' && from !== null && 'pathname' in from) {
      const pathname = (from as { pathname?: unknown }).pathname;
      if (typeof pathname === 'string' && pathname.startsWith('/') && pathname !== '/login') {
        return pathname;
      }
    }
  }
  return '/dashboard';
}

function extractApiErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    if (error.response?.status === 401) {
      return 'Invalid credentials';
    }
    const data: unknown = error.response?.data;
    if (typeof data === 'object' && data !== null) {
      const record = data as Record<string, unknown>;
      if (typeof record.message === 'string' && record.message.trim().length > 0) {
        return record.message;
      }
      if (typeof record.error === 'string' && record.error.trim().length > 0) {
        return record.error;
      }
    }
    if (typeof error.message === 'string' && error.message.trim().length > 0) {
      return error.message;
    }
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }

  return 'Unable to sign in. Please try again.';
}

export function Login(): JSX.Element {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sessionExpired] = useState<boolean>(() => consumeSessionExpiredFlag());

  const redirectTo = getRedirectPath(location.state);

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      await login({
        email: email.trim(),
        password,
      });
      navigate(redirectTo, { replace: true });
    } catch (error: unknown) {
      setPassword('');
      setErrorMessage(extractApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-slate-900 focus:shadow-lg"
      >
        Skip to main content
      </a>
      <img
        src={OFFICE_BG_URL}
        alt=""
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 h-full w-full object-cover grayscale"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-slate-950/55"
      />

      <main
        id="main-content"
        className="relative z-10 mx-auto flex min-h-screen w-full max-w-[1440px] flex-col items-center justify-center gap-8 px-4 py-8 min-[900px]:flex-row min-[900px]:items-center min-[900px]:justify-between min-[900px]:px-20"
      >
        <div className="text-center text-white min-[900px]:text-left">
          <h1 className="text-2xl font-bold leading-snug tracking-tight min-[900px]:text-[32px] min-[900px]:leading-[1.25]">
            <span className="block">Welcome to the</span>
            <span className="block">Crowd Management System</span>
          </h1>
        </div>

        <div className="w-full max-w-[380px] overflow-hidden rounded-[12px] bg-white shadow-2xl">
          <div className="relative flex h-[150px] items-center justify-center bg-gradient-to-br from-[#0e4b45] via-[#0d5952] to-[#083935] px-6">
            <svg
              aria-hidden="true"
              viewBox="0 0 380 150"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
              fill="none"
            >
              <path
                d="M-10 35 L75 18 L145 55 L220 20 L310 48 L390 15 M40 120 L115 82 L195 125 L275 78 L365 115 M75 18 L115 82 M145 55 L195 125 M220 20 L275 78 M310 48 L275 78"
                stroke="#99f6e4"
                strokeWidth="1"
              />
              <circle cx="75" cy="18" r="2.5" fill="#99f6e4" />
              <circle cx="145" cy="55" r="2.5" fill="#99f6e4" />
              <circle cx="220" cy="20" r="2.5" fill="#99f6e4" />
              <circle cx="310" cy="48" r="2.5" fill="#99f6e4" />
              <circle cx="115" cy="82" r="2.5" fill="#99f6e4" />
              <circle cx="195" cy="125" r="2.5" fill="#99f6e4" />
              <circle cx="275" cy="78" r="2.5" fill="#99f6e4" />
            </svg>

            <div className="relative flex items-center gap-2.5 text-white">
              <svg
                aria-hidden="true"
                viewBox="0 0 32 32"
                className="h-7 w-7 shrink-0"
                fill="none"
              >
                <path
                  d="M16 3C10.477 3 6 7.477 6 13c0 6.75 8.5 14.5 9.4 15.3a.9.9 0 0 0 1.2 0C17.5 27.5 26 19.75 26 13c0-5.523-4.477-10-10-10Z"
                  fill="currentColor"
                />
                <circle cx="16" cy="13" r="2.2" fill="#0d5952" />
                <path
                  d="M12.2 10.6a4.8 4.8 0 0 1 7.6 0M10.4 8.5a7.2 7.2 0 0 1 11.2 0"
                  stroke="#0d5952"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
              <span className="text-[22px] font-semibold tracking-tight">kloudspot</span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="p-6" noValidate>
            {sessionExpired ? (
              <p className="mb-4 text-center text-xs text-slate-500" role="status">
                Session expired
              </p>
            ) : null}

            <div className="space-y-4">
              <div className="relative h-[44px] w-full rounded-[6px] border border-slate-300 bg-white px-3 pt-4 pb-1 focus-within:border-[#009688]">
                <label
                  htmlFor="login-email"
                  className="pointer-events-none absolute top-1 left-3 text-[10px] leading-none text-slate-500"
                >
                  Log In *
                </label>
                <input
                  id="login-email"
                  name="email"
                  type="text"
                  inputMode="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-full w-full bg-transparent text-sm text-slate-900 outline-none"
                />
              </div>

              <div className="relative flex h-[44px] w-full items-center rounded-[6px] border border-slate-300 bg-white pr-9 pl-3 pt-4 pb-1 focus-within:border-[#009688]">
                <label
                  htmlFor="login-password"
                  className="pointer-events-none absolute top-1 left-3 text-[10px] leading-none text-slate-500"
                >
                  Password *
                </label>
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-full w-full bg-transparent text-sm text-slate-900 outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700 focus:outline-none"
                >
                  {showPassword ? (
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      className="h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                      <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      className="h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-5 flex h-[44px] w-full items-center justify-center gap-2 rounded-[6px] bg-[#009688] text-sm font-semibold text-white transition-colors hover:bg-[#00796b] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isSubmitting ? (
                <>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="h-4 w-4 animate-spin"
                    fill="none"
                  >
                    <circle
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="3"
                      className="opacity-25"
                    />
                    <path
                      d="M22 12a10 10 0 0 0-10-10"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                  </svg>
                  <span>Signing in...</span>
                </>
              ) : (
                'Login'
              )}
            </button>

            {errorMessage ? (
              <p className="mt-3 text-center text-sm text-red-600" role="alert">
                {errorMessage}
              </p>
            ) : null}
          </form>
        </div>
      </main>
    </div>
  );
}
