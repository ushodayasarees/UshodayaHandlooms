import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendlyMessage = 'We encountered a temporary issue loading this view.';
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string; operationType?: string };
        if (parsed.error && parsed.operationType) {
          friendlyMessage = `Unable to complete ${parsed.operationType} request: ${parsed.error}`;
        }
      } catch {
        friendlyMessage = this.state.message || friendlyMessage;
      }

      return (
        <div className="min-h-screen bg-[#FAF6F0] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E8DDD0] p-8 text-center">
            <h2 className="font-serif text-3xl text-[#2A1810] mb-3">Something Went Wrong</h2>
            <p className="text-sm text-[#6E5A4F] leading-relaxed mb-6">{friendlyMessage}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 bg-[#2A1810] text-[#FAF6F0] text-sm font-medium tracking-wide hover:bg-[#3E2418] transition-colors cursor-pointer"
            >
              Reload Storefront
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
