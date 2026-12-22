import React from 'react';
import {
  Activity,
  Layers,
  Database,
  UserCheck,
  ShieldCheck,
  Zap,
  PlayCircle,
  History,
  Server,
  AlertOctagon,
} from 'lucide-react';

interface SidebarProps {
  currentTab: string;
  onTabChange: (tab: string) => void;
  humanReviewCount: number;
  failedCount?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onTabChange,
  humanReviewCount,
  failedCount = 0,
}) => {
  const navItems = [
    { id: 'dashboard', label: 'OPERATIONS BOARD', icon: Activity },
    { id: 'tickets', label: 'TICKET WORKSPACE', icon: Database },
    { id: 'human-review', label: 'DECISION DESK', icon: UserCheck, count: humanReviewCount, countVariant: 'warning' },
    { id: 'rules', label: 'AUTOMATION POLICIES', icon: ShieldCheck },
    { id: 'executions', label: 'TRANSACTION LEDGER', icon: Zap },
    { id: 'failed', label: 'EXCEPTION RECOVERY', icon: AlertOctagon, count: failedCount, countVariant: 'danger' },
    { id: 'playground', label: 'INFERENCE SANDBOX', icon: PlayCircle },
    { id: 'audit', label: 'AUDIT TRACE', icon: History },
    { id: 'settings', label: 'SYSTEM STATUS', icon: Server },
  ];

  return (
    <aside className="fixed left-0 top-0 bottom-0 w-14 bg-[#111113] border-r border-zinc-800 flex flex-col items-center py-2.5 z-40 select-none">
      {/* BRAND EMBLEM */}
      <button
        onClick={() => onTabChange('dashboard')}
        className="w-9 h-9 rounded-sm bg-blue-600 text-white flex items-center justify-center font-mono font-bold text-[12px] tracking-tight mb-4 shadow-sm hover:bg-blue-500 transition-colors"
        title="BAM Operations Control"
      >
        BAM
      </button>

      {/* NAVIGATION ICONS */}
      <nav className="flex-1 w-full flex flex-col items-center gap-1 px-1.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <div key={item.id} className="relative group w-full flex justify-center">
              <button
                onClick={() => onTabChange(item.id)}
                className={`w-9 h-9 rounded-sm flex items-center justify-center transition-all relative ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-sm ring-1 ring-blue-400/50'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/70'
                }`}
                title={item.label}
              >
                <Icon className="w-4 h-4" />
                {item.count !== undefined && item.count > 0 && (
                  <span
                    className={`absolute -top-1 -right-1 min-w-[15px] h-3.5 text-[8.5px] font-mono font-bold px-1 rounded flex items-center justify-center shadow-xs tabular-nums ${
                      item.countVariant === 'danger'
                        ? 'bg-red-500 text-white'
                        : 'bg-amber-400 text-zinc-950'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>

              {/* CRISP FLOATING TOOLTIP */}
              <div className="absolute left-12 ml-2 px-2.5 py-1 bg-zinc-900 text-zinc-200 text-[10px] font-mono font-medium uppercase rounded-sm border border-zinc-700 whitespace-nowrap shadow-xl opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50">
                {item.label}
                {item.count !== undefined && item.count > 0 && ` (${item.count} PENDING)`}
              </div>
            </div>
          );
        })}
      </nav>

      {/* QUIET OPERATOR SYSTEM IDENTIFIER */}
      <div className="flex flex-col items-center gap-1 pt-2 border-t border-zinc-800/80 w-full text-zinc-500 font-mono text-[8px] font-bold">
        <span>OPS</span>
      </div>
    </aside>
  );
};
