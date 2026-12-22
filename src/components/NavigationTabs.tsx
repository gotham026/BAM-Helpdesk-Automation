import React from 'react';
import {
  ListFilter,
  FileText,
  Cpu,
  UserCheck,
  ShieldCheck,
  Activity,
  History,
  Settings,
  AlertTriangle,
} from 'lucide-react';

interface NavigationTabsProps {
  currentTab: string;
  onTabChange: (tab: string) => void;
  humanReviewCount?: number;
  failedCount?: number;
}

export const NavigationTabs: React.FC<NavigationTabsProps> = ({
  currentTab,
  onTabChange,
  humanReviewCount = 0,
  failedCount = 0,
}) => {
  const tabs = [
    { id: 'tickets', label: 'Tickets List', icon: ListFilter },
    { id: 'details', label: 'Ticket Details', icon: FileText },
    { id: 'playground', label: 'AI Analysis', icon: Cpu },
    {
      id: 'human-review',
      label: 'Human Review',
      icon: UserCheck,
      badge: humanReviewCount,
      badgeColor: 'bg-amber-500 text-white',
    },
    { id: 'rules', label: 'Automation Rules', icon: ShieldCheck },
    { id: 'executions', label: 'Execution History', icon: Activity },
    { id: 'audit', label: 'Audit Trail', icon: History },
    {
      id: 'failed',
      label: 'Exceptions',
      icon: AlertTriangle,
      badge: failedCount,
      badgeColor: 'bg-rose-500 text-white',
    },
    { id: 'settings', label: 'System Settings', icon: Settings },
  ];

  return (
    <nav className="bg-[#e9ecf2] border-b border-zinc-300 px-3 pt-1 flex items-center gap-0.5 overflow-x-auto shrink-0 select-none font-sans text-[11px]">
      {tabs.map((tab) => {
        const isActive = currentTab === tab.id;
        const Icon = tab.icon;

        return (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 border-t border-x rounded-t-[2px] transition-colors cursor-pointer whitespace-nowrap text-[11px] font-sans -mb-[1px] ${
              isActive
                ? 'bg-white text-[#4D5D94] font-bold border-zinc-300 border-b-2 border-b-[#4D5D94] shadow-2xs z-10'
                : 'text-zinc-600 hover:text-zinc-900 border-transparent hover:bg-[#dfe3ea] font-medium'
            }`}
          >
            <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#4D5D94]' : 'text-zinc-500'}`} />
            <span>{tab.label}</span>

            {tab.badge !== undefined && tab.badge > 0 && (
              <span
                className={`ml-1 text-[9px] font-bold px-1.5 py-0.2 rounded-[2px] leading-tight ${
                  tab.badgeColor || 'bg-[#4D5D94] text-white'
                }`}
              >
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
};
