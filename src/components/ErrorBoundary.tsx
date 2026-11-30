import { Component, ErrorInfo, ReactNode } from 'react';
import { RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Noe gikk galt.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0B0F17] text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-3xl bg-[#131A26] border border-slate-800 p-6 text-center space-y-4">
            <h1 className="text-lg font-bold text-white">
              Beklager, det oppstod en feil
            </h1>
            <p className="text-xs text-slate-400 leading-relaxed">
              Vi klarte ikke å fullføre handlingen mot nettskyen. Last inn siden på nytt for å prøve igjen.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[48px] w-full rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Last inn på nytt
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
