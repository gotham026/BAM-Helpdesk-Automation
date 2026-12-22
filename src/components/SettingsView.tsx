import React, { useEffect, useState, useCallback } from 'react';
import { SystemMode } from '../types';
import { Server, Radio, RefreshCw, Database, Zap, Cloud } from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { ConfirmModal } from './ConfirmModal';
import { apiFetch } from '../lib/apiClient';
import { testConnection, FIREBASE_PROJECT_ID, FIRESTORE_DATABASE_ID } from '../lib/firebase';
import { useToast } from '../context/ToastContext';

interface SettingsViewProps {
  systemMode: SystemMode;
  onModeChange: (mode: SystemMode) => void;
  onSyncBamTickets?: () => Promise<void>;
  onLoadDevSeed?: () => Promise<void>;
  onResetDevSeed?: () => Promise<void>;
}

interface HealthData {
  status: string;
  uptimeSec: number;
  port: number;
  geminiKeyConfigured: boolean;
  geminiModel: string;
  bamApiConfigured: boolean;
  bamApiKeyConfigured: boolean;
  firebaseAuthReady: boolean;
}

interface SystemConfigData {
  bamApi: {
    configured: boolean;
    origin: string | null;
    authKeyConfigured: boolean;
    timeoutMs: number;
    endpoints: Record<string, string>;
  };
  aiProvider: {
    provider: string;
    model: string;
    configured: boolean;
    status: string;
  };
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  systemMode,
  onModeChange,
  onSyncBamTickets,
  onLoadDevSeed,
  onResetDevSeed,
}) => {
  const [showLiveConfirm, setShowLiveConfirm] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [health, setHealth] = useState<HealthData | null>(null);
  const [config, setConfig] = useState<SystemConfigData | null>(null);
  const [firestoreOk, setFirestoreOk] = useState<boolean | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [bamTestResult, setBamTestResult] = useState<{
    connected: boolean;
    statusCode?: number;
    latencyMs?: number;
    error?: string | null;
  } | null>(null);
  const { showToast } = useToast();

  const checkLiveStatus = useCallback(async () => {
    setIsChecking(true);
    try {
      const [h, c, fsCheck] = await Promise.all([
        fetch('/api/health').then((r) => r.json()),
        apiFetch<SystemConfigData>('/api/system/config').catch(() => null),
        testConnection(),
      ]);
      setHealth(h);
      setConfig(c);
      setFirestoreOk(fsCheck.ok);
    } catch (err: any) {
      showToast(err?.message || 'Failed to check subsystem health', 'error');
    } finally {
      setIsChecking(false);
    }
  }, [showToast]);

  useEffect(() => {
    checkLiveStatus();
  }, [checkLiveStatus]);

  const handleTestBam = async () => {
    try {
      const res = await apiFetch('/api/bam/test-connection', { method: 'POST' });
      setBamTestResult(res);
      if (res.connected) {
        showToast(`BAM 3 API reachable (${res.latencyMs}ms)`, 'success');
      } else {
        showToast(res.error || 'BAM 3 API connection failed', 'error');
      }
    } catch (err: any) {
      setBamTestResult({ connected: false, error: err?.message || 'Connection failed' });
      showToast(err?.message || 'BAM 3 API connection failed', 'error');
    }
  };

  const serviceMatrix = [
    {
      component: 'AUTOMATION API SERVER',
      state: health?.status?.toUpperCase() || 'CHECKING',
      latency: health ? `up ${health.uptimeSec}s` : '—',
      activity: health ? `Port ${health.port} | Auth verifier: ${health.firebaseAuthReady ? 'ready' : 'unavailable'}` : 'Querying /api/health',
      health: health?.status === 'Healthy' ? 'VERIFIED' : 'WAITING',
    },
    {
      component: 'AI INFERENCE (GEMINI)',
      state: health?.geminiKeyConfigured ? 'CONFIGURED' : 'KEY MISSING',
      latency: '—',
      activity: `Model: ${config?.aiProvider?.model || health?.geminiModel || 'gemini-helium'}`,
      health: health?.geminiKeyConfigured ? 'VERIFIED' : 'WARNING',
    },
    {
      component: 'EXTERNAL BAM 3 API',
      state: config?.bamApi?.configured ? 'CONFIGURED' : 'UNCONFIGURED',
      latency: bamTestResult?.latencyMs ? `${bamTestResult.latencyMs}ms` : '—',
      activity: config?.bamApi?.configured
        ? `${config.bamApi.origin} (Key: ${config.bamApi.authKeyConfigured ? 'set' : 'none'})`
        : 'Set BAM_API_BASE_URL in server env',
      health: bamTestResult?.connected ? 'VERIFIED' : config?.bamApi?.configured ? 'WAITING' : 'WARNING',
    },
    {
      component: 'FIREBASE FIRESTORE DB',
      state: firestoreOk === true ? 'CONNECTED' : firestoreOk === false ? 'OFFLINE' : 'CHECKING',
      latency: '—',
      activity: `${FIREBASE_PROJECT_ID} / ${FIRESTORE_DATABASE_ID.slice(0, 28)}...`,
      health: firestoreOk === true ? 'VERIFIED' : firestoreOk === false ? 'FAILED' : 'WAITING',
    },
  ];

  const handleSelectMode = (targetMode: SystemMode) => {
    if (targetMode === SystemMode.LIVE && systemMode !== SystemMode.LIVE) {
      setShowLiveConfirm(true);
    } else {
      onModeChange(targetMode);
    }
  };

  return (
    <div className="h-full flex flex-col bg-[#e5e5e5] overflow-hidden font-mono text-[11px] select-none">
      {/* 1. TOP STRIP */}
      <div className="bg-[#18181b] border-b border-zinc-800 px-5 py-2 flex items-center justify-between shrink-0 shadow-xs text-zinc-300">
        <div className="flex items-center gap-3">
          <Server className="w-4 h-4 text-emerald-400" />
          <span className="font-bold text-white text-[12px] uppercase tracking-wider">
            SYSTEM STATUS &amp; INFRASTRUCTURE CONTROL
          </span>
        </div>

        <button
          onClick={checkLiveStatus}
          disabled={isChecking}
          className="flex items-center gap-1.5 px-2.5 py-1 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded-sm text-[10px] font-bold text-zinc-200 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3 h-3 ${isChecking ? 'animate-spin' : ''}`} />
          <span>RE-CHECK STATUS</span>
        </button>
      </div>

      {/* 2. BODY CONTENT */}
      <div className="flex-1 overflow-y-auto p-5 bg-[#f4f4f5] space-y-5">
        <div className="max-w-5xl mx-auto space-y-5">
          {/* SERVICE MONITORING MATRIX */}
          <div className="bg-white border border-zinc-300 rounded-sm shadow-xs overflow-hidden">
            <div className="px-4 py-2.5 bg-zinc-100 border-b border-zinc-200 flex items-center justify-between">
              <span className="font-bold text-zinc-800 text-[10px] uppercase tracking-wider">
                LIVE SUBSYSTEM STATUS MATRIX
              </span>
              <button
                onClick={handleTestBam}
                className="px-2.5 py-0.5 bg-[#4D5D94] hover:bg-[#3f4d7e] text-white text-[9.5px] font-bold uppercase rounded-[2px] cursor-pointer"
              >
                TEST BAM 3 CONNECTION
              </button>
            </div>

            <table className="w-full text-left font-mono text-[11px] border-collapse">
              <thead className="bg-zinc-50 text-[9px] text-zinc-500 uppercase tracking-widest border-b border-zinc-200">
                <tr>
                  <th className="py-2 px-4 font-bold border-r border-zinc-200">SUBSYSTEM</th>
                  <th className="py-2 px-4 font-bold border-r border-zinc-200">STATE</th>
                  <th className="py-2 px-4 font-bold border-r border-zinc-200 text-right">TELEMETRY</th>
                  <th className="py-2 px-4 font-bold border-r border-zinc-200">DETAIL</th>
                  <th className="py-2 px-4 font-bold text-right">HEALTH</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {serviceMatrix.map((item, idx) => (
                  <tr key={idx} className="hover:bg-zinc-50 transition-colors">
                    <td className="py-2.5 px-4 font-bold text-zinc-900 border-r border-zinc-200">
                      {item.component}
                    </td>
                    <td className="py-2.5 px-4 border-r border-zinc-200">
                      <span className="text-zinc-700 font-bold text-[10px]">{item.state}</span>
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-zinc-700 border-r border-zinc-200 tabular-nums">
                      {item.latency}
                    </td>
                    <td className="py-2.5 px-4 text-zinc-600 border-r border-zinc-200 text-[10.5px]">
                      {item.activity}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <StatusBadge status={item.health} size="sm" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* AUTOMATION GATE CONTROLLER */}
          <div className="bg-white border border-zinc-300 rounded-sm shadow-xs p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
              <div>
                <div className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest">
                  AUTOMATION GATE CONTROLLER (PERSISTED IN FIRESTORE)
                </div>
                <div className="font-bold text-zinc-900 text-[13px]">
                  EXECUTION PIPELINE MODE
                </div>
              </div>
              <span className="text-[10px] text-zinc-600 font-bold bg-zinc-100 px-2.5 py-1 rounded-sm border border-zinc-300">
                ACTIVE GATE: {systemMode}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div
                onClick={() => handleSelectMode(SystemMode.OFF)}
                className={`p-4 rounded-sm border cursor-pointer transition-all ${
                  systemMode === SystemMode.OFF
                    ? 'bg-zinc-900 text-white border-zinc-700 ring-2 ring-zinc-600 shadow-xs'
                    : 'bg-zinc-50 border-zinc-300 hover:border-zinc-400'
                }`}
              >
                <div className="font-bold text-[12px] mb-1.5">OFF (PAUSED)</div>
                <div className={`font-sans text-[11px] leading-relaxed ${systemMode === SystemMode.OFF ? 'text-zinc-300' : 'text-zinc-600'}`}>
                  Pauses automated processing and execution while keeping dashboard inspection available.
                </div>
              </div>

              <div
                onClick={() => handleSelectMode(SystemMode.DRY_RUN)}
                className={`p-4 rounded-sm border cursor-pointer transition-all ${
                  systemMode === SystemMode.DRY_RUN
                    ? 'bg-amber-50/90 border-amber-500 ring-2 ring-amber-400 shadow-xs'
                    : 'bg-zinc-50 border-zinc-300 hover:border-zinc-400'
                }`}
              >
                <div className="font-bold text-[12px] text-amber-900 mb-1.5">DRY RUN SIMULATION</div>
                <div className="text-zinc-600 font-sans text-[11px] leading-relaxed">
                  Runs real Gemini classification and logs proposed BAM 3 requests without calling external write endpoints.
                </div>
              </div>

              <div
                onClick={() => handleSelectMode(SystemMode.LIVE)}
                className={`p-4 rounded-sm border cursor-pointer transition-all ${
                  systemMode === SystemMode.LIVE
                    ? 'bg-red-950 text-white border-red-500 ring-2 ring-red-500 shadow-sm'
                    : 'bg-zinc-50 border-zinc-300 hover:border-zinc-400'
                }`}
              >
                <div className="font-bold text-[12px] text-red-500 mb-1.5">LIVE EXECUTOR</div>
                <div className={`font-sans text-[11px] leading-relaxed ${systemMode === SystemMode.LIVE ? 'text-zinc-300' : 'text-zinc-600'}`}>
                  Invokes your configured BAM_API_BASE_URL endpoints with idempotency keys for auto-approved tickets.
                </div>
              </div>
            </div>
          </div>

          {/* DATA SYNC & DEVELOPMENT FIXTURES */}
          <div className="bg-white border border-zinc-300 rounded-sm shadow-xs p-5 space-y-3">
            <div className="border-b border-zinc-200 pb-2">
              <div className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest">
                DATA SOURCES &amp; FIXTURE MANAGEMENT
              </div>
              <div className="font-bold text-zinc-900 text-[13px]">
                BAM 3 SYNC &amp; DEVELOPMENT SEED DATA
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {onSyncBamTickets && (
                <button
                  onClick={onSyncBamTickets}
                  className="px-3 py-1.5 bg-[#4D5D94] hover:bg-[#3f4d7e] text-white text-[10px] font-bold uppercase rounded-[2px] flex items-center gap-1.5 cursor-pointer"
                >
                  <Cloud className="w-3.5 h-3.5" />
                  Sync Live BAM 3 Tickets
                </button>
              )}
              {onLoadDevSeed && (
                <button
                  onClick={onLoadDevSeed}
                  className="px-3 py-1.5 bg-white hover:bg-zinc-100 text-zinc-800 border border-zinc-300 text-[10px] font-bold uppercase rounded-[2px] flex items-center gap-1.5 cursor-pointer"
                >
                  <Database className="w-3.5 h-3.5" />
                  Load Dev Seed Tickets
                </button>
              )}
              {onResetDevSeed && (
                <button
                  onClick={() => setShowResetConfirm(true)}
                  className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-300 text-[10px] font-bold uppercase rounded-[2px] flex items-center gap-1.5 cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5" />
                  Reset Dev Seed Fixtures
                </button>
              )}
            </div>
            <p className="text-[11px] font-sans text-zinc-500">
              Server secrets (<code>GEMINI_API_KEY</code>, <code>BAM_API_BASE_URL</code>, <code>BAM_API_KEY</code>) are managed outside the UI in AI Studio Secrets or Cloud Run Secret Manager.
            </p>
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={showLiveConfirm}
        title="ENGAGE LIVE EXECUTOR DISPATCH?"
        description="Enabling LIVE mode sends real write requests to your configured BAM 3 API endpoint for auto-approved tickets. Confirm BAM_API_BASE_URL and rules before proceeding."
        confirmLabel="ENGAGE LIVE EXECUTOR"
        cancelLabel="KEEP DRY RUN"
        variant="danger"
        onConfirm={() => onModeChange(SystemMode.LIVE)}
        onCancel={() => setShowLiveConfirm(false)}
      />

      <ConfirmModal
        isOpen={showResetConfirm}
        title="RESET DEVELOPMENT SEED FIXTURES?"
        description="This resets only tickets labeled DEV_SEED back to NEW and clears their processing/review artifacts. Real BAM_API tickets are never touched."
        confirmLabel="RESET DEV FIXTURES"
        cancelLabel="CANCEL"
        variant="warning"
        onConfirm={() => onResetDevSeed?.()}
        onCancel={() => setShowResetConfirm(false)}
      />
    </div>
  );
};
