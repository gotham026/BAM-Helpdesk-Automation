import React, { useState } from 'react';
import { SystemMode } from '../types';
import {
  Menu,
  Search,
  RefreshCw,
  AlertTriangle,
  Keyboard,
  User,
  ShieldCheck,
  CheckCircle2,
  Bell,
  HelpCircle,
} from 'lucide-react';
import { ConfirmModal } from './ConfirmModal';
import { useKeyboardShortcuts } from '../context/KeyboardShortcutContext';

interface HeaderProps {
  systemMode: SystemMode;
  onModeChange: (mode: SystemMode) => void;
  currentTab: string;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  onOpenSearch?: () => void;
  userEmail?: string;
  onSignOut?: () => void;
  isOnline?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  systemMode,
  onModeChange,
  onRefresh,
  isRefreshing = false,
  onOpenSearch,
  userEmail,
  onSignOut,
  isOnline = true,
}) => {
  const [showLiveConfirm, setShowLiveConfirm] = useState(false);
  const { openHelp } = useKeyboardShortcuts({}, []);

  const handleModeButtonClick = () => {
    if (systemMode !== SystemMode.LIVE) {
      setShowLiveConfirm(true);
    } else {
      onModeChange(SystemMode.DRY_RUN);
    }
  };

  return (
    <>
      <header className="h-10 bg-[#4D5D94] text-white flex items-center justify-between px-3 shrink-0 select-none shadow-xs border-b border-[#3e4c7d] font-sans text-[11px] z-30">
        {/* LEFT: MENU ICON & BAM BRANDING */}
        <div className="flex items-center gap-3">
          <button
            className="p-1 hover:bg-[#3f4d7e] rounded-none text-white/90 hover:text-white transition-colors cursor-pointer"
            title="BAM Navigation Menu"
          >
            <Menu className="w-4 h-4" />
          </button>

          <div className="flex items-baseline gap-2">
            <span className="font-bold text-[13px] tracking-wide text-white font-sans">
              BAM
            </span>
          </div>

          {/* SYSTEM MODE BADGE */}
          {systemMode === SystemMode.LIVE ? (
            <div className="flex items-center gap-1 bg-red-600 text-white font-bold text-[9.5px] px-2 py-0.5 rounded-[2px] shadow-xs tracking-wider animate-pulse ml-2">
              <AlertTriangle className="w-3 h-3" />
              <span>LIVE DISPATCH</span>
            </div>
          ) : systemMode === SystemMode.OFF ? (
            <div className="flex items-center gap-1 bg-zinc-700 text-zinc-200 font-semibold text-[9.5px] px-2 py-0.5 rounded-[2px] border border-white/20 ml-2">
              <span>AUTOMATION OFF</span>
            </div>
          ) : (
            <div className="flex items-center gap-1 bg-[#3a4773] text-blue-100 font-semibold text-[9.5px] px-2 py-0.5 rounded-[2px] border border-white/20 ml-2">
              <ShieldCheck className="w-3 h-3 text-emerald-300" />
              <span>DRY RUN (SIMULATED)</span>
            </div>
          )}
        </div>

        {/* CENTER: SEARCH UTILITY */}
        <div className="flex items-center">
          <button
            type="button"
            onClick={() => (onOpenSearch ? onOpenSearch() : document.getElementById('cmd-trigger')?.click())}
            className="flex items-center gap-2 bg-[#3c4a79] hover:bg-[#34406a] text-white/80 hover:text-white border border-[#5d6da7] px-3 py-1 rounded-[2px] text-[10.5px] transition-colors cursor-pointer shadow-inner w-64 justify-between"
          >
            <div className="flex items-center gap-1.5 truncate">
              <Search className="w-3 h-3 text-white/60 shrink-0" />
              <span className="truncate">Find Ticket, Trip, Part...</span>
            </div>
            <kbd className="bg-[#2e395d] text-white/70 px-1 py-0.2 rounded text-[8.5px] font-mono shrink-0">
              Ctrl+K
            </kbd>
          </button>
        </div>

        {/* RIGHT: SYSTEM CONTROLS & USER PROFILE */}
        <div className="flex items-center gap-2">
          {/* MODE TOGGLE BUTTON */}
          <button
            type="button"
            onClick={handleModeButtonClick}
            className={`px-2 py-0.5 rounded-[2px] text-[9.5px] font-bold uppercase transition-colors cursor-pointer border ${
              systemMode === SystemMode.LIVE
                ? 'bg-red-700 hover:bg-red-800 text-white border-red-500'
                : 'bg-[#3c4a79] hover:bg-[#34406a] text-white border-[#5d6da7]'
            }`}
            title="Toggle LIVE / DRY RUN mode"
          >
            {systemMode === SystemMode.LIVE ? 'MODE: LIVE' : systemMode === SystemMode.OFF ? 'MODE: OFF' : 'MODE: DRY RUN'}
          </button>

          {/* REFRESH BUTTON */}
          {onRefresh && (
            <button
              onClick={onRefresh}
              disabled={isRefreshing}
              className="p-1 hover:bg-[#3f4d7e] rounded-[2px] text-white/90 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
              title="Refresh Data"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>
          )}

          {/* KEYBOARD SHORTCUTS HELP */}
          <button
            type="button"
            onClick={openHelp}
            className="p-1 hover:bg-[#3f4d7e] rounded-[2px] text-white/90 hover:text-white transition-colors cursor-pointer"
            title="Keyboard Shortcuts Guide (?)"
          >
            <HelpCircle className="w-3.5 h-3.5" />
          </button>

          {/* ONLINE INDICATOR */}
          <div className="flex items-center gap-1 px-1.5 text-white/90 text-[10px]">
            <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-emerald-400' : 'bg-amber-400'}`}></span>
            <span className="font-semibold text-[10px]">{isOnline ? 'ONLINE' : 'OFFLINE'}</span>
          </div>

          <div className="h-4 w-px bg-white/20 mx-0.5" />

          {/* USER PROFILE */}
          <div className="flex items-center gap-1.5 px-1 py-0.5 text-white/90">
            <div className="w-5 h-5 rounded-full bg-[#3c4a79] border border-white/30 flex items-center justify-center text-[10px] font-bold">
              <User className="w-3 h-3 text-white" />
            </div>
            <span className="text-[10.5px] font-medium hidden sm:inline text-white/90">
              {userEmail || 'Signed in'}
            </span>
            {onSignOut && (
              <button
                type="button"
                onClick={onSignOut}
                className="ml-1 px-1.5 py-0.5 bg-[#3c4a79] hover:bg-[#2f3b62] border border-white/20 rounded-[2px] text-[9.5px] font-semibold cursor-pointer"
                title="Sign out"
              >
                Sign out
              </button>
            )}
          </div>
        </div>
      </header>

      {/* CONFIRM SWITCH TO LIVE WARNING MODAL */}
      <ConfirmModal
        isOpen={showLiveConfirm}
        title="ENGAGE LIVE OPERATIONS"
        description="Switching to LIVE mode permits the automation engine to send real write requests to your configured BAM 3 API endpoint. Ensure automation rules are tested in DRY RUN first."
        confirmLabel="ENGAGE LIVE DISPATCH"
        cancelLabel="KEEP SIMULATED"
        variant="danger"
        onConfirm={() => {
          onModeChange(SystemMode.LIVE);
        }}
        onCancel={() => setShowLiveConfirm(false)}
      />
    </>
  );
};
