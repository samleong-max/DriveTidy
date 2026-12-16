import type { User } from 'firebase/auth';

interface SignInScreenProps {
  onSignIn: () => void;
  isSigningIn: boolean;
  notice: string | null;
  pendingUser?: User | null;
}

function getInitials(user: User): string {
  const source = user.displayName || user.email || 'U';
  const parts = source.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function SignInScreen({
  onSignIn,
  isSigningIn,
  notice,
  pendingUser,
}: SignInScreenProps) {
  return (
    <main className="min-h-screen w-full bg-surface-container-low flex flex-col items-center justify-center p-6">
      <article className="w-full max-w-[480px] rounded-md bg-surface border border-outline-variant shadow-sm p-8 flex flex-col gap-6">
        <header className="flex flex-col items-center text-center gap-4">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center text-on-primary shadow-sm">
                <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                  inventory_2
                </span>
              </div>
              <span className="font-headline text-[18px] leading-[24px] font-semibold text-on-surface tracking-tight">
                DriveTidy
              </span>
            </div>

            <span className="material-symbols-outlined text-on-surface-variant text-[20px]" aria-hidden="true">
              sync_alt
            </span>

            <div
              className="w-10 h-10 rounded-lg bg-surface-container-low border border-outline-variant flex items-center justify-center"
              aria-label="Google Drive"
            >
              <svg className="w-6 h-6" viewBox="0 0 87.3 78" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                <path d="m6.6 66.85 3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3l13.75-23.8h-27.5c0 1.55.4 3.1 1.2 4.5z" fill="#0066da" />
                <path d="m43.65 25-13.75-23.8c-1.35.8-2.5 1.9-3.3 3.3l-25.4 44a9.06 9.06 0 0 0 -1.2 4.5h27.5z" fill="#00ac47" />
                <path d="m73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5h-27.502l5.852 11.5z" fill="#ea4335" />
                <path d="m43.65 25 13.75-23.8c-1.35-.8-2.9-1.2-4.5-1.2h-18.5c-1.6 0-3.15.45-4.5 1.2z" fill="#00832d" />
                <path d="m59.8 53h-32.3l-13.75 23.8c1.35.8 2.9 1.2 4.5 1.2h50.8c1.6 0 3.15-.45 4.5-1.2z" fill="#2684fc" />
                <path d="m73.4 26.5-12.7-22c-.8-1.4-1.95-2.5-3.3-3.3l-13.75 23.8 16.15 28h27.45c0-1.55-.4-3.1-1.2-4.5z" fill="#ffba00" />
              </svg>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-[24px] leading-[32px] tracking-[-0.25px] font-semibold text-on-surface text-balance">
              Connect your Google Drive to DriveTidy
            </h1>
            <p className="font-body text-[14px] leading-[20px] text-on-surface-variant text-pretty">
              Keep your team&apos;s Shared Drive organized like a clean warehouse.
            </p>
          </div>
        </header>

        {pendingUser && (
          <div className="flex items-center justify-center">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-sm bg-surface-container-low border border-outline-variant">
              <div className="w-6 h-6 rounded-full bg-primary text-on-primary flex items-center justify-center">
                <span className="font-label text-[11px] font-medium">{getInitials(pendingUser)}</span>
              </div>
              {pendingUser.displayName && (
                <span className="font-label text-[14px] font-medium text-on-surface">
                  {pendingUser.displayName}
                </span>
              )}
              {pendingUser.email && (
                <span className="font-body text-[12px] text-on-surface-variant">
                  {pendingUser.displayName ? `— ${pendingUser.email}` : pendingUser.email}
                </span>
              )}
            </div>
          </div>
        )}

        <section className="rounded-lg bg-surface-container-low border border-outline-variant p-4 flex flex-col gap-2">
          <h2 className="font-title text-[14px] leading-[20px] font-semibold text-on-surface">
            DriveTidy requests access to:
          </h2>
          <ul className="flex flex-col gap-2">
            <li className="flex items-start gap-2">
              <span
                className="material-symbols-outlined material-symbols-filled text-success text-[20px] shrink-0 mt-0.5"
                aria-hidden="true"
              >
                check_circle
              </span>
              <span className="font-body text-[14px] leading-[20px] text-on-surface">
                View unorganized files in your My Drive
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span
                className="material-symbols-outlined material-symbols-filled text-success text-[20px] shrink-0 mt-0.5"
                aria-hidden="true"
              >
                check_circle
              </span>
              <span className="font-body text-[14px] leading-[20px] text-on-surface">
                Move approved files and create dedicated folders in your Shared Drive.
              </span>
            </li>
          </ul>
        </section>

        <div className="flex items-center gap-2 px-2 text-on-surface-variant">
          <span className="material-symbols-outlined text-[18px] text-primary shrink-0" aria-hidden="true">
            verified_user
          </span>
          <p className="font-body text-[12px] leading-[16px] text-on-surface-variant">
            DriveTidy never moves or deletes files without your approval.
          </p>
        </div>

        {notice && (
          <div
            role="alert"
            className="rounded-lg bg-error-container border border-error/20 px-4 py-3 flex items-start gap-2 text-on-error-container"
          >
            <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5" aria-hidden="true">
              error
            </span>
            <span className="font-body text-[13px] leading-[18px]">{notice}</span>
          </div>
        )}

        <button
          type="button"
          onClick={onSignIn}
          disabled={isSigningIn}
          className="w-full min-h-[46px] inline-flex items-center justify-center gap-2.5 px-4 py-3 rounded-lg bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-70 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors duration-150 cursor-pointer"
        >
          <span className="w-5 h-5 rounded-full bg-surface flex items-center justify-center shrink-0" aria-hidden="true">
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                fill="#4285F4"
              />
              <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
              />
              <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                fill="#FBBC05"
              />
              <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                fill="#EA4335"
              />
            </svg>
          </span>
          <span className="font-label text-[14px] leading-[20px] font-medium whitespace-nowrap">
            {isSigningIn ? 'Connecting to Google Drive…' : 'Sign in with Google & Allow Drive Access'}
          </span>
        </button>
      </article>
    </main>
  );
}
