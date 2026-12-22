cat << 'INNER_EOF' > src/components/Header.tsx
import React from 'react';
import { SystemMode } from '../types';
import { Search } from 'lucide-react';

interface HeaderProps {
  systemMode: SystemMode;
  onModeChange: (newMode: SystemMode) => void;
  currentTab: string;
  onOpenCommandPalette: () => void;
}

export const Header: React.FC<HeaderProps> = ({ systemMode, onModeChange, currentTab, onOpenCommandPalette }) => {
  return (
    <header className="h-10 bg-[#18181b] text-zinc-300 border-b border-zinc-800 flex items-center justify-between px-4 shrink-0 w-full z-10 select-none">
      <div className="flex items-center gap-4 text-[10px] font-mono tracking-widest">
        <div className="flex items-center gap-2">
          <span className="font-bold text-white">BAM</span>
          <span className="text-zinc-600">/</span>
          <span className="text-zinc-400">AUTOMATION</span>
          <span className="text-zinc-600">/</span>
          <span className="text-zinc-100">{currentTab.replace('-', ' ').toUpperCase()}</span>
        </div>
        
        <div className="w-px h-4 bg-zinc-700 mx-2" />

        <div className="flex items-center gap-6">
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
            <span className="text-emerald-400 font-bold">LIVE</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-zinc-500">WORKER</span>
            <span className="text-zinc-300">RUNNING</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-zinc-500">BAM</span>
            <span className="text-zinc-300">MOCK</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-zinc-500">AI</span>
            <span className="text-zinc-300">READY</span>
          </div>
          
          <div className="flex items-center gap-1.5">
            <span className="text-zinc-500">MODE</span>
            <select 
               value={systemMode} 
               onChange={(e) => onModeChange(e.target.value as SystemMode)}
               className={`bg-transparent outline-none cursor-pointer appearance-none font-bold ${
                 systemMode === SystemMode.LIVE ? 'text-red-400' :
                 systemMode === SystemMode.DRY_RUN ? 'text-amber-400' :
                 'text-zinc-400'
               }`}
            >
              <option value={SystemMode.OFF} className="bg-zinc-900 text-zinc-300">OFF</option>
              <option value={SystemMode.DRY_RUN} className="bg-zinc-900 text-amber-400">DRY RUN</option>
              <option value={SystemMode.LIVE} className="bg-zinc-900 text-red-400">LIVE</option>
            </select>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <button 
          onClick={onOpenCommandPalette}
          className="flex items-center gap-2 px-3 py-1 bg-zinc-800/50 hover:bg-zinc-800 border border-zinc-700 rounded-sm text-[10px] font-mono text-zinc-400 transition-colors"
        >
           <Search className="w-3 h-3 text-zinc-500" />
           <span>Search HD / Trip / Part</span>
           <div className="flex items-center gap-1 ml-4 opacity-70">
             <span className="bg-zinc-700 text-zinc-300 rounded-sm px-1.5 py-0.5 leading-none">CTRL</span>
             <span className="bg-zinc-700 text-zinc-300 rounded-sm px-1.5 py-0.5 leading-none">K</span>
           </div>
        </button>
      </div>
    </header>
  );
};
INNER_EOF
sh update_header.sh
