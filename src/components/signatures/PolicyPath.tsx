import React from 'react';
import { AutomationRule, TicketIntent, BamActionCode } from '../../types';
import { ShieldCheck, CheckCircle2, UserCheck, Play, ArrowDown, Settings } from 'lucide-react';

interface PolicyPathProps {
  rule: AutomationRule;
  onEditConfidence?: (val: number) => void;
  onToggleTripValidation?: (val: boolean) => void;
  onTogglePartValidation?: (val: boolean) => void;
  onToggleAutoApprove?: (val: boolean) => void;
  onToggleAutoExecute?: (val: boolean) => void;
  onChangeActionCode?: (val: BamActionCode) => void;
  editable?: boolean;
}

export const PolicyPath: React.FC<PolicyPathProps> = ({
  rule,
  onEditConfidence,
  onToggleTripValidation,
  onTogglePartValidation,
  onToggleAutoApprove,
  onToggleAutoExecute,
  onChangeActionCode,
  editable = false,
}) => {
  const confPercent = Math.round(rule.minimumConfidence * 100);

  return (
    <div className="bg-white border border-zinc-300 rounded-sm shadow-xs font-mono text-[11px] overflow-hidden">
      {/* HEADER */}
      <div className="px-4 py-2.5 bg-zinc-50 border-b border-zinc-200 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-3.5 h-3.5 text-purple-600" />
          <span className="font-bold text-zinc-900 uppercase tracking-wider text-[11px]">
            DECLARATIVE POLICY DEFINITION
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[9.5px] bg-zinc-200 text-zinc-700 px-2 py-0.5 rounded-xs font-bold uppercase">
            DSL: POLICY-LANG v2
          </span>
          <span className="text-[9.5px] bg-purple-50 text-purple-700 border border-purple-200 px-2 py-0.5 rounded-xs font-bold">
            EVALUATED REAL-TIME
          </span>
        </div>
      </div>

      {/* POLICY LOGIC CODE CONTAINER */}
      <div className="p-5 space-y-4 bg-[#fafafa]">
        
        {/* BLOCK 1: IF Intent */}
        <div className="space-y-1.5">
          <div className="text-[12px] font-bold text-blue-700 tracking-wider">IF</div>
          <div className="pl-4 py-2 px-3 bg-white border border-zinc-200 rounded-sm flex items-center justify-between shadow-2xs">
            <div className="flex items-center gap-2 text-[12px]">
              <span className="text-zinc-500 font-semibold">Intent</span>
              <span className="text-zinc-400 font-bold">=</span>
              <span className="font-bold text-purple-900 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                {rule.intent}
              </span>
            </div>
            <span className="text-[9.5px] text-zinc-400 font-medium uppercase">REQUIRED MATCH</span>
          </div>
        </div>

        {/* BLOCK 2: AND Confidence >= 92% */}
        <div className="space-y-1.5">
          <div className="text-[12px] font-bold text-blue-700 tracking-wider">AND</div>
          <div className="pl-4 py-2 px-3 bg-white border border-zinc-200 rounded-sm flex items-center justify-between shadow-2xs">
            <div className="flex items-center gap-2 text-[12px]">
              <span className="text-zinc-500 font-semibold">Confidence</span>
              <span className="text-zinc-400 font-bold">&gt;=</span>
              {editable ? (
                <div className="flex items-center gap-1 bg-zinc-50 border border-zinc-300 px-2 py-0.5 rounded shadow-inner">
                  <input
                    type="number"
                    min="50"
                    max="100"
                    value={confPercent}
                    onChange={(e) => onEditConfidence?.(Number(e.target.value) / 100)}
                    className="w-10 bg-transparent font-bold text-amber-700 outline-none text-right tabular-nums"
                  />
                  <span className="font-bold text-amber-700">%</span>
                </div>
              ) : (
                <span className="font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 tabular-nums">
                  {confPercent}%
                </span>
              )}
            </div>
            <span className="text-[9.5px] text-zinc-400 font-medium uppercase">AI THRESHOLD</span>
          </div>
        </div>

        {/* BLOCK 3: AND Trip.Status = ACTIVE */}
        <div className="space-y-1.5">
          <div className="text-[12px] font-bold text-blue-700 tracking-wider">AND</div>
          <div className="pl-4 py-2 px-3 bg-white border border-zinc-200 rounded-sm flex items-center justify-between shadow-2xs">
            <div className="flex items-center gap-2 text-[12px]">
              <span className="text-zinc-500 font-semibold">Trip.Status</span>
              <span className="text-zinc-400 font-bold">=</span>
              {editable ? (
                <button
                  type="button"
                  onClick={() => onToggleTripValidation?.(!rule.requireTripValidation)}
                  className={`font-bold px-2 py-0.5 rounded border cursor-pointer transition-colors ${
                    rule.requireTripValidation
                      ? 'bg-blue-50 text-blue-800 border-blue-200'
                      : 'bg-zinc-100 text-zinc-600 border-zinc-200'
                  }`}
                >
                  {rule.requireTripValidation ? 'ACTIVE' : 'ANY'}
                </button>
              ) : (
                <span className="font-bold text-blue-800 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                  {rule.requireTripValidation ? 'ACTIVE' : 'ANY'}
                </span>
              )}
            </div>
            <span className="text-[9.5px] text-zinc-400 font-medium uppercase">TELEMETRY CHECK</span>
          </div>
        </div>

        {/* BLOCK 4: AND Part.Available = TRUE */}
        <div className="space-y-1.5">
          <div className="text-[12px] font-bold text-blue-700 tracking-wider">AND</div>
          <div className="pl-4 py-2 px-3 bg-white border border-zinc-200 rounded-sm flex items-center justify-between shadow-2xs">
            <div className="flex items-center gap-2 text-[12px]">
              <span className="text-zinc-500 font-semibold">Part.Available</span>
              <span className="text-zinc-400 font-bold">=</span>
              {editable ? (
                <button
                  type="button"
                  onClick={() => onTogglePartValidation?.(!rule.requirePartValidation)}
                  className={`font-bold px-2 py-0.5 rounded border cursor-pointer transition-colors ${
                    rule.requirePartValidation
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-zinc-100 text-zinc-600 border-zinc-200'
                  }`}
                >
                  {rule.requirePartValidation ? 'TRUE' : 'IGNORE'}
                </button>
              ) : (
                <span className="font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  TRUE
                </span>
              )}
            </div>
            <span className="text-[9.5px] text-zinc-400 font-medium uppercase">INVENTORY CHECK</span>
          </div>
        </div>

        <div className="border-t border-dashed border-zinc-300 my-2" />

        {/* BLOCK 5: THEN AUTO APPROVE */}
        <div className="space-y-1.5">
          <div className="text-[12px] font-bold text-emerald-700 tracking-wider">THEN</div>
          <div className="pl-4 py-2.5 px-3 bg-emerald-50/60 border border-emerald-200 rounded-sm flex items-center justify-between shadow-2xs">
            <div className="flex items-center gap-3">
              {editable ? (
                <input
                  type="checkbox"
                  checked={rule.autoApprove}
                  onChange={(e) => onToggleAutoApprove?.(e.target.checked)}
                  className="w-3.5 h-3.5 accent-emerald-600 cursor-pointer"
                />
              ) : (
                <div className="w-2 h-2 rounded-full bg-emerald-600" />
              )}
              <span className="font-bold text-emerald-950 text-[12px]">AUTO APPROVE</span>
            </div>
            <span className="text-[9.5px] text-emerald-800 bg-emerald-100/70 px-2 py-0.5 rounded border border-emerald-200 font-bold">
              AUTONOMOUS SIGNATURE
            </span>
          </div>
        </div>

        {/* BLOCK 6: AND EXECUTE INSTALL_PART */}
        <div className="space-y-1.5">
          <div className="text-[12px] font-bold text-emerald-700 tracking-wider">AND</div>
          <div className="pl-4 py-2.5 px-3 bg-blue-50/60 border border-blue-200 rounded-sm flex items-center justify-between shadow-2xs">
            <div className="flex items-center gap-3">
              {editable ? (
                <input
                  type="checkbox"
                  checked={rule.autoExecute}
                  onChange={(e) => onToggleAutoExecute?.(e.target.checked)}
                  className="w-3.5 h-3.5 accent-blue-600 cursor-pointer"
                />
              ) : (
                <div className="w-2 h-2 rounded-full bg-blue-600" />
              )}
              <div className="flex items-center gap-2">
                <span className="font-bold text-blue-950 text-[12px]">EXECUTE</span>
                {editable && onChangeActionCode ? (
                  <select
                    value={rule.actionCode}
                    onChange={(e) => onChangeActionCode(e.target.value as BamActionCode)}
                    className="bg-white border border-blue-300 font-bold text-blue-900 text-[11px] px-2 py-0.5 rounded outline-none"
                  >
                    {Object.values(BamActionCode).map((act) => (
                      <option key={act} value={act}>
                        {act}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="font-bold text-blue-900 bg-white px-2 py-0.5 rounded border border-blue-200">
                    {rule.actionCode}
                  </span>
                )}
              </div>
            </div>
            <span className="text-[9.5px] text-blue-800 bg-blue-100/70 px-2 py-0.5 rounded border border-blue-200 font-bold">
              DISPATCH FLEET API
            </span>
          </div>
        </div>

        <div className="border-t border-dashed border-zinc-300 my-2" />

        {/* BLOCK 7: ELSE HUMAN REVIEW */}
        <div className="space-y-1.5">
          <div className="text-[12px] font-bold text-amber-700 tracking-wider">ELSE</div>
          <div className="pl-4 py-2.5 px-3 bg-amber-50/60 border border-amber-200 rounded-sm flex items-center justify-between shadow-2xs">
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-amber-600" />
              <span className="font-bold text-amber-950 text-[12px]">HUMAN REVIEW</span>
            </div>
            <span className="text-[9.5px] text-amber-800 bg-amber-100/70 px-2 py-0.5 rounded border border-amber-200 font-bold">
              FALLTHROUGH TO DECISION DESK
            </span>
          </div>
        </div>

      </div>
    </div>
  );
};
