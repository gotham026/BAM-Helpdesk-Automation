import React, { Component } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  declare props: Readonly<Props>;
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'Unexpected application error.' };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendlyMessage = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.error) {
          friendlyMessage = `${parsed.operationType?.toUpperCase() || 'DB'} error on ${parsed.path || 'workspace'}: ${parsed.error}`;
        }
      } catch {
        // Keep original message
      }

      return (
        <div className="min-h-screen bg-[#e5e5e5] flex items-center justify-center p-6 font-mono">
          <div className="bg-white border border-red-400 max-w-lg w-full shadow-lg overflow-hidden">
            <div className="bg-red-700 text-white px-4 py-2 flex items-center gap-2 font-bold text-[11px] uppercase tracking-wider">
              <AlertTriangle className="w-4 h-4" />
              <span>Workspace Error</span>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-[12px] text-zinc-800 font-sans leading-relaxed break-words">
                {friendlyMessage}
              </p>
              <button
                onClick={() => window.location.reload()}
                className="px-3 py-1.5 bg-[#4D5D94] hover:bg-[#3f4d7e] text-white text-[10.5px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Reload Workspace
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
