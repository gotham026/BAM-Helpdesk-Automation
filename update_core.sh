cat << 'INNER_EOF' > src/index.css
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;700&display=swap');
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  body {
    @apply bg-[#f4f4f5] text-zinc-900 font-sans antialiased;
    font-family: 'Inter', sans-serif;
  }
  .font-mono {
    font-family: 'JetBrains Mono', monospace;
  }
}

::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}
::-webkit-scrollbar-track {
  background: transparent;
}
::-webkit-scrollbar-thumb {
  background: #d4d4d8;
  border-radius: 3px;
}
::-webkit-scrollbar-thumb:hover {
  background: #a1a1aa;
}
INNER_EOF

cat << 'INNER_EOF' > src/components/Header.tsx
import React from 'react';
import { SystemMode } from '../types';
import { Search } from 'lucide-react';

interface HeaderProps {
  systemMode: SystemMode;
  onModeChange: (newMode: SystemMode) => void;
  currentTab: string;
}

export const Header: React.FC<HeaderProps> = ({ systemMode, onModeChange, currentTab }) => {
  return (
    <header className="h-12 bg-white border-b border-zinc-200 flex items-center justify-between px-6 shrink-0 w-full shadow-[0_1px_2px_rgba(0,0,0,0.02)] z-10">
      <div className="flex items-center gap-3 text-[11px] font-mono tracking-wider">
        <span className="font-bold text-zinc-900">BAM AUTOMATION</span>
        <span className="text-zinc-300">/</span>
        <span className="text-zinc-600 uppercase">{currentTab.replace('-', ' ')}</span>
      </div>

      <div className="flex items-center gap-6">
        <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 bg-zinc-50 rounded border border-zinc-200 text-[10px] font-mono text-zinc-500 cursor-text shadow-sm">
           <Search className="w-3 h-3 text-zinc-400" />
           <span>SEARCH OR COMMAND</span>
           <div className="flex items-center gap-1 ml-6 opacity-70">
             <span className="bg-white border border-zinc-200 rounded px-1">CTRL</span>
             <span className="bg-white border border-zinc-200 rounded px-1">K</span>
           </div>
        </div>

        <div className="flex items-center gap-4 text-[10px] font-mono border-l border-zinc-200 pl-6">
          <div className="flex items-center gap-2">
            <span className="text-zinc-400">ENV</span>
            <span className="px-1.5 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 rounded font-bold">DEV</span>
          </div>
          
          <div className="flex items-center gap-2">
            <span className="text-zinc-400">MODE</span>
            <select 
              value={systemMode} 
              onChange={(e) => onModeChange(e.target.value as SystemMode)}
              className={`px-1.5 py-0.5 border rounded font-bold outline-none cursor-pointer appearance-none ${
                systemMode === SystemMode.LIVE ? 'bg-red-50 text-red-700 border-red-200' :
                systemMode === SystemMode.DRY_RUN ? 'bg-amber-50 text-amber-700 border-amber-200' :
                'bg-zinc-100 text-zinc-700 border-zinc-300'
              }`}
            >
              <option value={SystemMode.OFF}>OFF</option>
              <option value={SystemMode.DRY_RUN}>DRY RUN</option>
              <option value={SystemMode.LIVE}>LIVE</option>
            </select>
          </div>

          <div className="w-6 h-6 rounded bg-zinc-900 text-white flex items-center justify-center ml-2 font-sans font-bold text-[10px] shadow-sm">
            EA
          </div>
        </div>
      </div>
    </header>
  );
};
INNER_EOF

cat << 'INNER_EOF' > src/components/Sidebar.tsx
import React from 'react';
import { LayoutDashboard, Ticket, UserCheck, Sliders, PlaySquare, FileText, Activity, Settings, AlertCircle, Cpu } from 'lucide-react';

interface SidebarProps {
  currentTab: string;
  onTabChange: (tab: string) => void;
  humanReviewCount: number;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentTab, onTabChange, humanReviewCount }) => {
  const topItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'tickets', label: 'Tickets', icon: Ticket },
    { id: 'human-review', label: 'Review Queue', icon: UserCheck, badge: humanReviewCount },
    { id: 'rules', label: 'Rules', icon: Sliders },
  ];
  const middleItems = [
    { id: 'executions', label: 'Executions', icon: Activity },
    { id: 'failed', label: 'Failed Jobs', icon: AlertCircle },
    { id: 'audit', label: 'Audit Trace', icon: FileText },
  ];
  const bottomItems = [
    { id: 'playground', label: 'AI Playground', icon: PlaySquare },
    { id: 'settings', label: 'System Health', icon: Settings },
  ];

  const renderItem = (item: any) => {
    const isActive = currentTab === item.id;
    const Icon = item.icon;
    return (
      <button
        key={item.id}
        onClick={() => onTabChange(item.id)}
        className={`w-full flex items-center gap-4 px-4 py-3 text-[11px] font-mono tracking-wide transition-colors relative group-hover:px-4 ${
          isActive ? 'text-white bg-zinc-800/80' : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900/50'
        }`}
        title={item.label}
      >
        {isActive && <div className="absolute left-0 top-0 bottom-0 w-[3px] bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.6)]" />}
        <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-400' : ''}`} strokeWidth={isActive ? 2.5 : 2} />
        <span className="opacity-0 group-hover:opacity-100 whitespace-nowrap transition-opacity duration-200">{item.label}</span>
        
        {item.badge !== undefined && item.badge > 0 && (
          <span className="absolute right-4 opacity-0 group-hover:opacity-100 bg-amber-500 text-zinc-950 px-1.5 py-0.5 rounded text-[9px] font-bold">
            {item.badge}
          </span>
        )}
        {item.badge !== undefined && item.badge > 0 && (
          <div className="absolute left-[26px] top-[10px] w-2 h-2 border-2 border-[#09090b] rounded-full bg-amber-500 group-hover:hidden" />
        )}
      </button>
    );
  };

  return (
    <aside className="w-14 hover:w-56 group bg-[#09090b] text-zinc-400 flex flex-col transition-all duration-300 z-50 shrink-0 border-r border-zinc-800 fixed left-0 top-0 h-screen overflow-hidden shadow-2xl">
      <div className="h-12 flex items-center justify-center group-hover:justify-start group-hover:px-4 border-b border-zinc-800/50 shrink-0 text-white">
        <div className="w-6 h-6 bg-blue-600 rounded flex items-center justify-center shrink-0 shadow-inner">
           <Cpu className="w-3.5 h-3.5" />
        </div>
        <span className="ml-3 font-bold text-xs tracking-widest opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">BAM CTRL</span>
      </div>

      <div className="flex-1 overflow-y-auto py-6 flex flex-col gap-6 no-scrollbar">
        <div>
          <div className="px-4 mb-2 text-[9px] font-bold text-zinc-600 uppercase tracking-widest opacity-0 group-hover:opacity-100 whitespace-nowrap transition-opacity">Operations</div>
          {topItems.map(renderItem)}
        </div>
        <div>
          <div className="px-4 mb-2 text-[9px] font-bold text-zinc-600 uppercase tracking-widest opacity-0 group-hover:opacity-100 whitespace-nowrap transition-opacity">Telemetry</div>
          {middleItems.map(renderItem)}
        </div>
        <div>
          <div className="px-4 mb-2 text-[9px] font-bold text-zinc-600 uppercase tracking-widest opacity-0 group-hover:opacity-100 whitespace-nowrap transition-opacity">Developer</div>
          {bottomItems.map(renderItem)}
        </div>
      </div>

      <div className="p-4 border-t border-zinc-800/80 bg-zinc-950/80 flex flex-col gap-2 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 overflow-hidden whitespace-nowrap">
         <div className="flex items-center justify-between text-[9px] font-mono">
            <span className="text-zinc-500">BAM API</span>
            <span className="text-emerald-500 font-bold">MOCK</span>
         </div>
         <div className="flex items-center justify-between text-[9px] font-mono">
            <span className="text-zinc-500">AI INFERENCE</span>
            <span className="text-emerald-500 font-bold">ONLINE</span>
         </div>
         <div className="flex items-center justify-between text-[9px] font-mono">
            <span className="text-zinc-500">WORKER Q</span>
            <span className="text-emerald-500 font-bold">RUNNING</span>
         </div>
      </div>
    </aside>
  );
};
INNER_EOF

cat << 'INNER_EOF' > src/App.tsx
import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { TicketsView } from './components/TicketsView';
import { TicketDetailModal } from './components/TicketDetailModal';
import { HumanReviewView } from './components/HumanReviewView';
import { RulesView } from './components/RulesView';
import { PlaygroundView } from './components/PlaygroundView';
import { AuditView } from './components/AuditView';
import { ExecutionsView } from './components/ExecutionsView';
import { FailedJobsView } from './components/FailedJobsView';
import { SettingsView } from './components/SettingsView';

import {
  SystemMode,
  DashboardStats,
  BamTicket,
  TicketProcessing,
  AiDecisionRecord,
  HumanReviewRecord,
  AutomationRule,
  AuditLogRecord,
  ActionExecutionRecord,
  TicketIntent,
} from './types';

export default function App() {
  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  const [systemMode, setSystemMode] = useState<SystemMode>(SystemMode.DRY_RUN);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [ticketsData, setTicketsData] = useState<{ ticket: BamTicket; processing: TicketProcessing | null; decision: AiDecisionRecord | null }[]>([]);
  const [humanReviews, setHumanReviews] = useState<HumanReviewRecord[]>([]);
  const [rules, setRules] = useState<AutomationRule[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [executions, setExecutions] = useState<ActionExecutionRecord[]>([]);
  const [failedJobs, setFailedJobs] = useState<TicketProcessing[]>([]);

  const [selectedTicketDetails, setSelectedTicketDetails] = useState<any>(null);

  const refreshAllData = async () => {
    try {
      const [statsRes, ticketsRes, modeRes, reviewsRes, rulesRes, auditRes, execRes, failedRes] = await Promise.all([
        fetch('/api/dashboard/stats').then((r) => r.json()),
        fetch('/api/tickets').then((r) => r.json()),
        fetch('/api/system/mode').then((r) => r.json()),
        fetch('/api/human-review').then((r) => r.json()),
        fetch('/api/rules').then((r) => r.json()),
        fetch('/api/audit-logs').then((r) => r.json()),
        fetch('/api/execution-history').then((r) => r.json()),
        fetch('/api/failed-jobs').then((r) => r.json()),
      ]);

      setStats(statsRes);
      setTicketsData(ticketsRes);
      setSystemMode(modeRes.mode);
      setHumanReviews(reviewsRes);
      setRules(rulesRes);
      setAuditLogs(auditRes);
      setExecutions(execRes);
      setFailedJobs(failedRes);
    } catch (err) {
      console.error('Failed to load system data:', err);
    }
  };

  useEffect(() => {
    refreshAllData();
  }, []);

  const handleModeChange = async (newMode: SystemMode) => {
    try {
      const res = await fetch('/api/system/mode', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: newMode }),
      }).then((r) => r.json());
      if (res.success) {
        setSystemMode(res.mode);
        refreshAllData();
      }
    } catch (err) { console.error(err); }
  };

  const handleProcessTicket = async (bamTicketId: number) => {
    try {
      await fetch('/api/tickets/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bamTicketId }),
      });
      await refreshAllData();
    } catch (err) { console.error(err); }
  };

  const handleSelectTicket = async (ticketId: number) => {
    try {
      const details = await fetch(`/api/tickets/${ticketId}`).then((r) => r.json());
      setSelectedTicketDetails(details);
    } catch (err) { console.error(err); }
  };

  const handleSubmitHumanReview = async (reviewId: number, action: 'APPROVED' | 'REJECTED' | 'CORRECTED', correctedIntent?: TicketIntent, notes?: string) => {
    try {
      await fetch('/api/human-review/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reviewId, action, correctedIntent, notes }),
      });
      refreshAllData();
    } catch (err) { console.error(err); }
  };

  const handleUpdateRule = async (updatedRule: AutomationRule) => {
    try {
      await fetch(`/api/rules/${updatedRule.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedRule),
      });
      refreshAllData();
    } catch (err) { console.error(err); }
  };

  const handleAnalyzePlayground = async (ticketText: string, tripId: string, partCode: string) => {
    return await fetch('/api/playground/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ticketText, tripId, partCode }),
    }).then((r) => r.json());
  };

  const pendingHumanReviewCount = humanReviews.filter((r) => r.status === 'PENDING').length;

  return (
    <div className="min-h-screen flex bg-[#f4f4f5] text-zinc-900 font-sans selection:bg-blue-200 selection:text-blue-900">
      <Sidebar currentTab={currentTab} onTabChange={setCurrentTab} humanReviewCount={pendingHumanReviewCount} />

      <div className="flex-1 flex flex-col ml-14 min-w-0 h-screen overflow-hidden bg-[#f4f4f5]">
        <Header systemMode={systemMode} onModeChange={handleModeChange} currentTab={currentTab} />

        <main className="flex-1 overflow-y-auto p-4 lg:p-6 relative">
          {currentTab === 'dashboard' && stats && (
            <DashboardView stats={stats} onNavigate={setCurrentTab} />
          )}

          {currentTab === 'tickets' && (
            <TicketsView
              ticketsData={ticketsData}
              onSelectTicket={handleSelectTicket}
              onProcessTicket={handleProcessTicket}
            />
          )}

          {currentTab === 'human-review' && (
            <HumanReviewView reviews={humanReviews} onSubmitAction={handleSubmitHumanReview} />
          )}

          {currentTab === 'rules' && <RulesView rules={rules} onUpdateRule={handleUpdateRule} />}
          {currentTab === 'playground' && <PlaygroundView onAnalyzeTicket={handleAnalyzePlayground} />}
          {currentTab === 'audit' && <AuditView logs={auditLogs} />}
          {currentTab === 'executions' && <ExecutionsView executions={executions} />}
          {currentTab === 'failed' && <FailedJobsView failedJobs={failedJobs} />}
          {currentTab === 'settings' && <SettingsView systemMode={systemMode} onModeChange={handleModeChange} />}
        </main>
      </div>

      {selectedTicketDetails && (
        <div className="fixed inset-0 z-[60] bg-[#f4f4f5] flex flex-col">
          <TicketDetailModal details={selectedTicketDetails} onClose={() => setSelectedTicketDetails(null)} />
        </div>
      )}
    </div>
  );
}
INNER_EOF

cat << 'INNER_EOF' > src/components/DashboardView.tsx
import React from 'react';
import { DashboardStats } from '../types';
import { Activity, Database, Server, Cpu, ArrowRight } from 'lucide-react';

export const DashboardView: React.FC<{ stats: DashboardStats, onNavigate: (tab:string)=>void }> = ({ stats, onNavigate }) => {
  return (
    <div className="max-w-[1400px] mx-auto space-y-6">
      {/* SYSTEM PULSE */}
      <div className="bg-white border border-zinc-200 flex flex-wrap items-center divide-x divide-zinc-200 text-[11px] font-mono shadow-sm rounded-sm">
        <div className="px-6 py-4 flex flex-col gap-1 min-w-[160px]">
          <span className="text-zinc-500 uppercase tracking-widest text-[9px] font-bold">Processed (24H)</span>
          <span className="font-bold text-zinc-900 text-xl tracking-tight">{stats.ticketsProcessedToday}</span>
        </div>
        <div className="px-6 py-4 flex flex-col gap-1 min-w-[160px]">
          <span className="text-zinc-500 uppercase tracking-widest text-[9px] font-bold">Automation %</span>
          <span className="font-bold text-emerald-600 text-xl tracking-tight">{stats.automationSuccessRate}%</span>
        </div>
        <div className="px-6 py-4 flex flex-col gap-1 min-w-[160px]">
          <span className="text-zinc-500 uppercase tracking-widest text-[9px] font-bold">Avg Confidence</span>
          <span className="font-bold text-blue-600 text-xl tracking-tight">{stats.averageAiConfidence}%</span>
        </div>
        <div className="px-6 py-4 flex flex-col gap-1 min-w-[160px]">
          <span className="text-zinc-500 uppercase tracking-widest text-[9px] font-bold">Review Queue</span>
          <span className="font-bold text-amber-600 text-xl tracking-tight">{stats.humanReviewPending}</span>
        </div>
        <div className="px-6 py-4 flex flex-col gap-1 min-w-[160px]">
          <span className="text-zinc-500 uppercase tracking-widest text-[9px] font-bold">Failed Actions</span>
          <span className="font-bold text-red-600 text-xl tracking-tight">{stats.failedExecutions}</span>
        </div>
        <div className="px-6 py-4 flex flex-col gap-1 min-w-[160px] flex-1">
          <span className="text-zinc-500 uppercase tracking-widest text-[9px] font-bold">Sys Latency</span>
          <span className="font-bold text-zinc-900 text-xl tracking-tight">{stats.averageProcessingTimeMs}ms</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LIVE OPERATIONS STREAM */}
        <div className="lg:col-span-2 flex flex-col h-[500px] bg-white border border-zinc-200 rounded-sm shadow-sm">
          <div className="px-4 py-3 border-b border-zinc-200 flex items-center justify-between bg-zinc-50/80">
            <h3 className="text-[10px] font-bold text-zinc-700 uppercase tracking-widest font-sans">Live Operations Stream</h3>
            <span className="flex items-center gap-2 text-[10px] font-mono text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200 font-bold">
              <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"/>
              STREAMING
            </span>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-zinc-100 p-2 text-[11px] font-mono">
            {stats.recentAuditLogs.slice(0, 15).map(log => (
              <div key={log.id} className="px-4 py-2.5 hover:bg-zinc-50 flex items-start gap-4 transition-colors">
                <span className="text-zinc-400 shrink-0 w-20">{new Date(log.timestamp).toLocaleTimeString([], {hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit'})}</span>
                <span className={`shrink-0 w-20 font-bold ${
                  log.actorType === 'AI' ? 'text-purple-600' :
                  log.actorType === 'SYSTEM' ? 'text-zinc-800' : 'text-blue-600'
                }`}>{log.actorType}</span>
                <span className="shrink-0 w-48 text-zinc-700 truncate" title={log.eventType}>{log.eventType}</span>
                <span className="text-zinc-500 truncate flex-1" title={log.description}>{log.description}</span>
              </div>
            ))}
          </div>
        </div>

        {/* TELEMETRY & HEALTH */}
        <div className="space-y-6">
          <div className="bg-white border border-zinc-200 rounded-sm shadow-sm flex flex-col">
            <div className="px-4 py-3 border-b border-zinc-200 bg-zinc-50/80">
              <h3 className="text-[10px] font-bold text-zinc-700 uppercase tracking-widest font-sans">System Health</h3>
            </div>
            <div className="p-4 space-y-4 font-mono text-[11px]">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2.5 text-zinc-600"><Server className="w-3.5 h-3.5"/> BAM REST API</div>
                <div className="text-emerald-600 font-bold">MOCK ONLINE</div>
              </div>
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2.5 text-zinc-600"><Database className="w-3.5 h-3.5"/> POSTGRES DB</div>
                <div className="text-emerald-600 font-bold">HEALTHY</div>
              </div>
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2.5 text-zinc-600"><Cpu className="w-3.5 h-3.5"/> AI PROVIDER</div>
                <div className="text-emerald-600 font-bold">{stats.averageProcessingTimeMs - 120 > 0 ? stats.averageProcessingTimeMs - 120 : 42}ms</div>
              </div>
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2.5 text-zinc-600"><Activity className="w-3.5 h-3.5"/> WORKER QUEUE</div>
                <div className="text-blue-600 font-bold">IDLE</div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-zinc-200 rounded-sm shadow-sm flex flex-col">
            <div className="px-4 py-3 border-b border-zinc-200 bg-zinc-50/80">
              <h3 className="text-[10px] font-bold text-zinc-700 uppercase tracking-widest font-sans">Operations Actions</h3>
            </div>
            <div className="p-2 space-y-1">
              <button onClick={() => onNavigate('tickets')} className="w-full text-left px-3 py-2.5 hover:bg-zinc-50 rounded text-[11px] font-medium text-zinc-700 flex justify-between items-center transition-colors">
                Review Pending Tickets <ArrowRight className="w-3.5 h-3.5 text-zinc-400"/>
              </button>
              <button onClick={() => onNavigate('human-review')} className="w-full text-left px-3 py-2.5 hover:bg-zinc-50 rounded text-[11px] font-medium text-zinc-700 flex justify-between items-center transition-colors">
                Open Human Review Queue <ArrowRight className="w-3.5 h-3.5 text-zinc-400"/>
              </button>
              <button onClick={() => onNavigate('rules')} className="w-full text-left px-3 py-2.5 hover:bg-zinc-50 rounded text-[11px] font-medium text-zinc-700 flex justify-between items-center transition-colors">
                Configure Policies <ArrowRight className="w-3.5 h-3.5 text-zinc-400"/>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
INNER_EOF
