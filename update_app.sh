cat << 'INNER_EOF' > src/components/CommandPalette.tsx
import React, { useState, useEffect } from 'react';
import { Search, ChevronRight, Terminal } from 'lucide-react';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (tab: string) => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ isOpen, onClose, onNavigate }) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        isOpen ? onClose() : document.getElementById('cmd-trigger')?.click();
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const commands = [
    { id: 'tickets', label: 'Go to Tickets', category: 'Navigation', action: () => onNavigate('tickets') },
    { id: 'review', label: 'Open Review Queue', category: 'Navigation', action: () => onNavigate('human-review') },
    { id: 'rules', label: 'Go to Rules', category: 'Navigation', action: () => onNavigate('rules') },
    { id: 'failed', label: 'Show Failed Executions', category: 'Navigation', action: () => onNavigate('failed') },
    { id: 'settings', label: 'Open System Health', category: 'Navigation', action: () => onNavigate('settings') },
  ];

  const filtered = commands.filter(c => c.label.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="fixed inset-0 z-[100] bg-zinc-950/50 backdrop-blur-sm flex items-start justify-center pt-32 font-mono">
      <div className="bg-zinc-900 border border-zinc-700 rounded-sm shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col">
        <div className="flex items-center px-4 py-3 border-b border-zinc-800">
          <Terminal className="w-4 h-4 text-zinc-500 mr-3 shrink-0" />
          <input
            autoFocus
            type="text"
            placeholder="Search tickets, parts, trips, or type a command..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-transparent text-[13px] text-white focus:outline-none placeholder:text-zinc-600"
          />
          <div className="text-[9px] text-zinc-600 border border-zinc-700 px-1.5 py-0.5 rounded-sm">ESC</div>
        </div>
        
        <div className="max-h-[60vh] overflow-y-auto p-2">
          {filtered.length > 0 ? (
            <div>
              <div className="px-3 py-2 text-[9px] font-bold text-zinc-500 uppercase tracking-widest">Commands</div>
              {filtered.map((cmd, i) => (
                <button
                  key={cmd.id}
                  onClick={() => { cmd.action(); onClose(); setQuery(''); }}
                  className="w-full text-left px-3 py-2.5 hover:bg-zinc-800 rounded-sm text-[11px] text-zinc-300 flex items-center justify-between group transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <ChevronRight className="w-3 h-3 text-zinc-600 group-hover:text-blue-500" />
                    <span>{cmd.label}</span>
                  </div>
                  <span className="text-[9px] text-zinc-600 group-hover:text-zinc-400">{cmd.category}</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center text-[11px] text-zinc-500">No results found for "{query}"</div>
          )}
        </div>
      </div>
    </div>
  );
};
INNER_EOF
sh update_app.sh
