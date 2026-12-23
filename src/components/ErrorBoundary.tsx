import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    let readable = 'Something went wrong while loading this view.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed && typeof parsed.error === 'string') {
        if (parsed.error.toLowerCase().includes('permission')) {
          readable =
            'You do not have permission to perform this action with the current account.';
        } else if (parsed.error.toLowerCase().includes('quota')) {
          readable = 'Database quota limit reached for today. Please try again tomorrow.';
        } else {
          readable = parsed.error;
        }
      }
    } catch {
      if (error.message && error.message.length < 220) {
        readable = error.message;
      }
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Guide Path ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#090E17] flex items-center justify-center px-6 py-16">
          <div className="max-w-md w-full bg-[#0F1623] border border-[#232E42] rounded-lg p-8">
            <h2 className="text-2xl font-display font-medium text-[#F8FAFC] mb-3">
              Unable to load view
            </h2>
            <p className="text-sm text-[#CBD5E1] leading-relaxed mb-6">{this.state.message}</p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="px-4 py-2 text-sm font-medium text-[#090E17] bg-[#F8FAFC] rounded-md hover:bg-slate-200 transition-colors cursor-pointer"
            >
              Try again
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
