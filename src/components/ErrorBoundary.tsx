import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  errorMessage: string | null;
  isQuotaError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      errorMessage: null,
      isQuotaError: false,
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const raw = error.message || 'An unexpected error occurred.';
    const isQuotaError = raw.toLowerCase().includes('quota exceeded');
    let friendly = raw;

    try {
      const parsed = JSON.parse(raw) as { error?: string; operationType?: string; path?: string };
      if (parsed && typeof parsed.error === 'string') {
        friendly = parsed.error;
      }
    } catch {
      // Keep plain message
    }

    return {
      errorMessage: friendly,
      isQuotaError,
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application error caught by ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.errorMessage) {
      return (
        <div className="min-h-screen w-full bg-surface-container-low flex items-center justify-center p-6">
          <div className="max-w-lg w-full rounded-md bg-surface border border-outline-variant shadow-sm p-8 flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-error-container text-on-error-container flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  error
                </span>
              </div>
              <div className="flex flex-col">
                <h1 className="font-headline text-[18px] font-semibold text-on-surface">
                  Something went wrong
                </h1>
                <p className="font-body text-[13px] text-on-surface-variant">
                  {this.state.isQuotaError
                    ? 'Daily Firestore free-tier quota was reached. Quota resets tomorrow (midnight Pacific).'
                    : 'DriveTidy encountered an unexpected data error.'}
                </p>
              </div>
            </div>

            <div className="rounded-lg bg-surface-container-low border border-outline-variant p-3">
              <p className="font-mono text-[12px] text-on-surface-variant break-words">
                {this.state.errorMessage}
              </p>
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 rounded-lg bg-primary text-on-primary hover:bg-primary-hover font-label text-[14px] font-medium cursor-pointer"
              >
                Reload DriveTidy
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
