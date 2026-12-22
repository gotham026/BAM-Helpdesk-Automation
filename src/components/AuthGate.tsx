import React, { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { ShieldCheck, Lock, ArrowRight, AlertTriangle } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';

export const AuthGate: React.FC = () => {
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSignIn = async () => {
    setIsSigningIn(true);
    setError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      setError(err?.message || 'Google sign-in failed. Please try again.');
    } finally {
      setIsSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#e5e5e5] flex flex-col font-sans select-none">
      <div className="h-10 bg-[#4D5D94] border-b border-[#3e4c7d] px-4 flex items-center justify-between text-white">
        <span className="font-bold text-[13px] tracking-wide">BAM</span>
        <span className="text-[10px] font-mono bg-[#3a4773] border border-white/20 px-2 py-0.5 rounded-[2px] flex items-center gap-1">
          <ShieldCheck className="w-3 h-3 text-emerald-300" />
          AUTHENTICATED WORKSPACE
        </span>
      </div>

      <div className="flex-1 flex items-center justify-center p-6">
        <div className="bg-white border border-zinc-300 shadow-md max-w-md w-full overflow-hidden">
          <div className="bg-[#18181b] text-zinc-200 px-5 py-3 flex items-center gap-2 border-b border-zinc-800 font-mono text-[11px] font-bold uppercase tracking-wider">
            <Lock className="w-3.5 h-3.5 text-emerald-400" />
            <span>Operator Sign-In Required</span>
          </div>

          <div className="p-6 space-y-5">
            <div className="space-y-1.5">
              <h1 className="text-[16px] font-bold text-zinc-900">
                BAM AI Helpdesk Automation
              </h1>
              <p className="text-[12px] text-zinc-600 leading-relaxed">
                Sign in with your verified Google account to access persistent Firestore records,
                run Gemini ticket classification, and manage BAM 3 automation rules.
              </p>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-300 text-red-800 px-3 py-2 text-[11px] flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              onClick={handleSignIn}
              disabled={isSigningIn}
              className="w-full py-2.5 px-4 bg-[#4D5D94] hover:bg-[#3f4d7e] disabled:opacity-60 text-white font-bold text-[11.5px] uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <span>{isSigningIn ? 'Signing in...' : 'Sign in with Google'}</span>
              {!isSigningIn && <ArrowRight className="w-3.5 h-3.5" />}
            </button>

            <div className="text-[10px] font-mono text-zinc-500 border-t border-zinc-200 pt-3">
              Access is enforced by Firebase Auth verified-email security rules and bearer token checks on server API routes.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
