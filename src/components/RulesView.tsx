import React, { useState } from 'react';
import { AutomationRule, BamActionCode } from '../types';
import {
  Save,
  ShieldCheck,
  RotateCcw,
  AlertTriangle,
  Sliders,
  CheckCircle2,
  FileCode,
} from 'lucide-react';
import { PolicyPath } from './signatures/PolicyPath';
import { StatusBadge } from './StatusBadge';
import { ConfirmModal } from './ConfirmModal';
import { CopyButton } from './CopyButton';
import { useToast } from '../context/ToastContext';
import { useKeyboardShortcuts } from '../context/KeyboardShortcutContext';

interface RulesViewProps {
  rules: AutomationRule[];
  onUpdateRule: (updatedRule: AutomationRule) => Promise<void> | void;
  onInitializeRules?: () => Promise<void> | void;
  onSelectEntity?: (type: 'TRIP' | 'PART' | 'POLICY' | 'TICKET', id: string | number) => void;
}

export const RulesView: React.FC<RulesViewProps> = ({
  rules,
  onUpdateRule,
  onInitializeRules,
  onSelectEntity,
}) => {
  const [selectedRuleId, setSelectedRuleId] = useState<number>(rules[0]?.id || 1);
  const [editingRule, setEditingRule] = useState<AutomationRule | null>(rules[0] || null);
  const [originalRule, setOriginalRule] = useState<AutomationRule | null>(rules[0] || null);
  const [pendingSwitchRule, setPendingSwitchRule] = useState<AutomationRule | null>(null);
  const [showUnsavedConfirm, setShowUnsavedConfirm] = useState(false);
  const [showDisableConfirm, setShowDisableConfirm] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { showToast } = useToast();

  React.useEffect(() => {
    if (rules.length > 0 && !editingRule) {
      setSelectedRuleId(rules[0].id);
      setEditingRule({ ...rules[0] });
      setOriginalRule({ ...rules[0] });
    }
  }, [rules, editingRule]);

  const isDirty = JSON.stringify(editingRule) !== JSON.stringify(originalRule);

  const handleSelectRule = (rule: AutomationRule) => {
    if (isDirty) {
      setPendingSwitchRule(rule);
      setShowUnsavedConfirm(true);
      return;
    }
    applySelectRule(rule);
  };

  const applySelectRule = (rule: AutomationRule) => {
    setSelectedRuleId(rule.id);
    setEditingRule({ ...rule });
    setOriginalRule({ ...rule });
    onSelectEntity?.('POLICY', rule.id);
  };

  const handleDiscard = () => {
    if (originalRule) {
      setEditingRule({ ...originalRule });
      showToast('Unsaved changes discarded', 'info', 1500);
    }
  };

  const handleSave = async () => {
    if (!editingRule || isSaving) return;
    setIsSaving(true);
    try {
      await onUpdateRule(editingRule);
      setOriginalRule({ ...editingRule });
      showToast(`Policy "${editingRule.name}" saved to Firestore`, 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to save automation rule', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleEnable = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!editingRule) return;
    const willEnable = e.target.checked;
    if (!willEnable && editingRule.id === 1) {
      setShowDisableConfirm(true);
    } else {
      setEditingRule({ ...editingRule, enabled: willEnable });
    }
  };

  // Global keyboard shortcuts: J / ArrowDown (next policy), K / ArrowUp (prev policy), Enter (deploy/save), Escape (revert/dismiss)
  useKeyboardShortcuts(
    {
      id: 'rules-view-navigation',
      priority: 10,
      onNext: () => {
        if (rules.length === 0 || showUnsavedConfirm || showDisableConfirm) return;
        const curIdx = rules.findIndex((r) => r.id === selectedRuleId);
        const nextIdx = curIdx < rules.length - 1 ? curIdx + 1 : 0;
        handleSelectRule(rules[nextIdx]);
      },
      onPrev: () => {
        if (rules.length === 0 || showUnsavedConfirm || showDisableConfirm) return;
        const curIdx = rules.findIndex((r) => r.id === selectedRuleId);
        const prevIdx = curIdx > 0 ? curIdx - 1 : rules.length - 1;
        handleSelectRule(rules[prevIdx]);
      },
      onSelect: () => {
        if (isDirty && editingRule) {
          handleSave();
        }
      },
      onEscape: () => {
        if (showUnsavedConfirm) {
          setShowUnsavedConfirm(false);
          return true;
        }
        if (showDisableConfirm) {
          setShowDisableConfirm(false);
          return true;
        }
        if (isDirty) {
          handleDiscard();
          return true;
        }
        return false;
      },
    },
    [rules, selectedRuleId, isDirty, editingRule, showUnsavedConfirm, showDisableConfirm]
  );

  if (rules.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center bg-[#f4f4f5] p-6 font-mono text-[11px] space-y-3">
        <div className="text-zinc-800 font-bold text-[13px]">NO AUTOMATION RULES CONFIGURED</div>
        <p className="text-zinc-500 font-sans text-[12px] max-w-md text-center">
          Initialize the default automation policies in Firestore to enable AI confidence thresholds and validation gates.
        </p>
        {onInitializeRules && (
          <button
            onClick={onInitializeRules}
            className="px-4 py-2 bg-[#4D5D94] hover:bg-[#3f4d7e] text-white font-bold uppercase text-[10.5px] rounded-[2px] cursor-pointer"
          >
            Initialize Default Rules
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-[#e5e5e5] overflow-hidden font-mono text-[11px] select-none">
      
      {/* 1. TOP STRIP */}
      <div className="bg-[#18181b] border-b border-zinc-800 px-5 py-2 flex items-center justify-between shrink-0 shadow-xs text-zinc-300">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-4 h-4 text-purple-400" />
          <span className="font-bold text-white text-[12px] uppercase tracking-wider">
            AUTOMATION POLICIES REGISTRY &amp; LOGIC ENGINE
          </span>
          <span className="text-[10px] bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded-sm border border-zinc-700 font-bold tabular-nums">
            {rules.length} ACTIVE POLICIES
          </span>
          {isDirty && (
            <span className="text-[9.5px] bg-amber-950 text-amber-400 border border-amber-800 px-2 py-0.5 rounded-sm font-bold flex items-center gap-1 animate-pulse">
              <AlertTriangle className="w-3 h-3" /> UNSAVED CHANGES
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          {isDirty && (
            <button
              type="button"
              onClick={handleDiscard}
              className="px-2.5 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-sm text-[10px] font-bold tracking-wider flex items-center gap-1.5 transition-colors uppercase cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> REVERT
            </button>
          )}

          <button
            type="button"
            onClick={handleSave}
            disabled={!editingRule || !isDirty || isSaving}
            className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:pointer-events-none text-white rounded-sm text-[10px] font-bold tracking-wider flex items-center gap-1.5 shadow-xs transition-all uppercase cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" /> {isSaving ? 'SAVING...' : 'DEPLOY POLICY'}
          </button>
        </div>
      </div>

      {/* 2. SPLIT WORKSPACE: POLICY REGISTRY (LEFT) + LOGIC CANVAS (RIGHT) */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* LEFT: POLICY REGISTRY TABLE */}
        <div className="w-[360px] bg-white border-r border-zinc-300 flex flex-col shrink-0 shadow-xs">
          <div className="px-3.5 py-2 bg-zinc-100 border-b border-zinc-200 flex items-center justify-between text-[9.5px] text-zinc-500 uppercase font-semibold tracking-wider">
            <span>POLICY REGISTRY</span>
            <span>STATUS / PRIORITY</span>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-zinc-200">
            {rules.map((rule) => {
              const isSelected = selectedRuleId === rule.id;
              return (
                <div
                  key={rule.id}
                  onClick={() => handleSelectRule(rule)}
                  className={`p-3.5 cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-blue-50/80 border-l-[3px] border-l-blue-600'
                      : 'hover:bg-zinc-50 border-l-[3px] border-l-transparent'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-zinc-900 text-[11px]">{rule.name}</span>
                      <CopyButton text={`POL-${rule.id}`} iconOnly />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <StatusBadge status={rule.enabled ? 'VERIFIED' : 'DISABLED'} size="sm" />
                      <span className="text-[9px] bg-zinc-100 text-zinc-600 font-bold px-1.5 py-0.2 rounded-xs border border-zinc-200 tabular-nums">
                        P{rule.priority}
                      </span>
                    </div>
                  </div>

                  <div className="text-[10px] text-zinc-500 space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <span className="text-zinc-400">WHEN:</span>
                      <span className="font-bold text-purple-700">{rule.intent}</span>
                      <span className="text-zinc-400 tabular-nums">(&gt;={Math.round(rule.minimumConfidence * 100)}%)</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-zinc-400">THEN:</span>
                      <span className="font-bold text-blue-700">{rule.actionCode}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT: POLICY LOGIC CANVAS */}
        <div className="flex-1 bg-[#f4f4f5] p-5 overflow-y-auto flex justify-center">
          {editingRule ? (
            <div className="w-full max-w-2xl space-y-4">
              {/* POLICY HEADER CARD */}
              <div className="bg-white border border-zinc-300 p-3.5 rounded-sm shadow-xs flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2 text-[9px] font-bold text-zinc-400 uppercase tracking-widest">
                    <span>ACTIVE LOGIC CANVAS</span>
                    <CopyButton text={`POL-${editingRule.id}`} label="COPY POLICY ID" showToastOnCopy />
                  </div>
                  <div className="font-bold text-zinc-900 text-[13px] uppercase mt-0.5">
                    {editingRule.name} (POL-{editingRule.id})
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 cursor-pointer bg-zinc-50 border border-zinc-300 px-2.5 py-1 rounded-sm">
                    <input
                      type="checkbox"
                      checked={editingRule.enabled}
                      onChange={handleToggleEnable}
                      className="w-3.5 h-3.5 accent-emerald-600 cursor-pointer"
                    />
                    <span className="font-bold text-[10px] text-zinc-700">POLICY ENABLED</span>
                  </label>

                  <div className="flex items-center gap-1.5 bg-zinc-50 border border-zinc-300 px-2 py-1 rounded-sm">
                    <span className="text-[9px] text-zinc-400 uppercase font-semibold">PRIORITY:</span>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={editingRule.priority}
                      onChange={(e) =>
                        setEditingRule({ ...editingRule, priority: Number(e.target.value) })
                      }
                      className="w-10 bg-transparent font-bold text-zinc-900 outline-none text-right tabular-nums text-[11px]"
                    />
                  </div>
                </div>
              </div>

              {/* STRUCTURED POLICY LOGIC CANVAS (IF ... AND ... THEN ... ELSE ...) */}
              <PolicyPath
                rule={editingRule}
                editable={true}
                onEditConfidence={(conf) => setEditingRule({ ...editingRule, minimumConfidence: conf })}
                onToggleTripValidation={(val) =>
                  setEditingRule({ ...editingRule, requireTripValidation: val })
                }
                onTogglePartValidation={(val) =>
                  setEditingRule({ ...editingRule, requirePartValidation: val })
                }
                onToggleAutoApprove={(val) =>
                  setEditingRule({ ...editingRule, autoApprove: val })
                }
                onToggleAutoExecute={(val) =>
                  setEditingRule({ ...editingRule, autoExecute: val })
                }
                onChangeActionCode={(act) =>
                  setEditingRule({ ...editingRule, actionCode: act })
                }
              />
            </div>
          ) : (
            <div className="text-zinc-400 italic flex items-center justify-center h-full">
              SELECT A POLICY FROM THE REGISTRY
            </div>
          )}
        </div>

      </div>

      {/* CONFIRMATION FOR UNSAVED CHANGES */}
      <ConfirmModal
        isOpen={showUnsavedConfirm}
        title="DISCARD UNSAVED POLICY CHANGES?"
        description={`You have modified policy "${editingRule?.name}". Navigating away without deploying will permanently discard your rule edits.`}
        confirmLabel="DISCARD &amp; SWITCH"
        cancelLabel="KEEP EDITING"
        variant="warning"
        onConfirm={() => {
          setShowUnsavedConfirm(false);
          if (pendingSwitchRule) {
            applySelectRule(pendingSwitchRule);
            setPendingSwitchRule(null);
          }
        }}
        onCancel={() => {
          setShowUnsavedConfirm(false);
          setPendingSwitchRule(null);
        }}
      />

      {/* MEANINGFUL CONFIRMATION FOR DISABLING CRITICAL AUTOMATION RULE */}
      <ConfirmModal
        isOpen={showDisableConfirm}
        title="DISABLE CRITICAL AUTOMATION RULE?"
        description="Disabling POL-001 (PART-INSTALL-01) will halt all automated approvals for part installations. All subsequent tickets will default to manual human review."
        confirmLabel="DISABLE CRITICAL RULE"
        cancelLabel="KEEP ENABLED"
        variant="danger"
        onConfirm={() => {
          if (editingRule) setEditingRule({ ...editingRule, enabled: false });
          setShowDisableConfirm(false);
          showToast('Critical rule POL-001 disabled', 'warning');
        }}
        onCancel={() => setShowDisableConfirm(false)}
      />
    </div>
  );
};
