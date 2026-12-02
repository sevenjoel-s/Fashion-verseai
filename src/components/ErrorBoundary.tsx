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
    return { hasError: true, message: error.message || 'An unexpected application error occurred.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#060D24] text-white flex items-center justify-center p-6">
          <div className="max-w-lg w-full rounded-2xl border border-white/15 bg-[#0B1B4B]/80 p-8 space-y-4">
            <h1 className="text-xl font-display font-bold text-[#F4B400]">Fashion Verse AI Notice</h1>
            <p className="text-sm text-slate-300 break-words">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-lg bg-gradient-to-r from-[#F4B400] to-[#FFD54F] text-[#060D24] font-semibold text-sm cursor-pointer"
            >
              Reload Studio
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
