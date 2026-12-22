cat << 'INNER_EOF' > src/components/Sidebar.tsx
import React from 'react';
import { 
  Activity, 
  Inbox, 
  UserCheck, 
  ShieldAlert, 
  TerminalSquare, 
  FileCode2,
  Settings,
  Database
} from 'lucide-react';

interface SidebarProps {
  currentTab: string;
  onTabChange: (tab: string) => void;
  humanReviewCount: number;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentTab, onTabChange, humanReviewCount }) => {
  const navItems = [
    { id: 'dashboard', icon: Activity, label: 'Pulse' },
    { id: 'tickets', icon: Inbox, label: 'Tickets' },
    { id: 'human-review', icon: UserCheck, label: 'Review', count: humanReviewCount },
    { id: 'rules', icon: ShieldAlert, label: 'Policy' },
    { id: 'playground', icon: FileCode2, label: 'Workbench' },
    { id: 'audit', icon: TerminalSquare, label: 'Trace' },
  ];

  return (
    <div className="w-14 bg-[#09090b] h-screen fixed left-0 top-0 flex flex-col items-center py-4 border-r border-zinc-800 shrink-0 z-50">
      <div className="w-8 h-8 bg-zinc-800 rounded flex items-center justify-center mb-8 shrink-0 border border-zinc-700 shadow-sm">
        <Database className="w-4 h-4 text-zinc-100" />
      </div>

      <nav className="flex flex-col gap-2 w-full px-2">
        {navItems.map(item => (
          <button
            key={item.id}
            onClick={() => onTabChange(item.id)}
            className={`w-10 h-10 rounded-sm flex items-center justify-center relative group transition-colors ${
              currentTab === item.id 
                ? 'bg-zinc-800 text-zinc-100 border border-zinc-700' 
                : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50'
            }`}
            title={item.label}
          >
            <item.icon className="w-4 h-4" />
            {item.count !== undefined && item.count > 0 && (
              <div className="absolute -top-1 -right-1 w-4 h-4 bg-amber-500 text-[9px] font-bold text-amber-950 flex items-center justify-center rounded-sm">
                {item.count > 9 ? '9+' : item.count}
              </div>
            )}
            
            <div className="absolute left-14 bg-zinc-800 text-zinc-100 text-[10px] font-bold px-2 py-1 rounded-sm opacity-0 pointer-events-none group-hover:opacity-100 whitespace-nowrap z-50 transition-opacity border border-zinc-700 font-mono tracking-widest">
              {item.label}
            </div>
          </button>
        ))}
      </nav>

      <div className="mt-auto w-full px-2">
        <button
          onClick={() => onTabChange('settings')}
          className={`w-10 h-10 rounded-sm flex items-center justify-center relative group transition-colors ${
            currentTab === 'settings'
              ? 'bg-zinc-800 text-zinc-100 border border-zinc-700' 
              : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50'
          }`}
          title="Settings"
        >
          <Settings className="w-4 h-4" />
          <div className="absolute left-14 bg-zinc-800 text-zinc-100 text-[10px] font-bold px-2 py-1 rounded-sm opacity-0 pointer-events-none group-hover:opacity-100 whitespace-nowrap z-50 transition-opacity border border-zinc-700 font-mono tracking-widest">
            SETTINGS
          </div>
        </button>
      </div>
    </div>
  );
};
INNER_EOF
sh update_sidebar.sh
