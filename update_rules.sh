cat << 'INNER_EOF' > src/components/RulesView.tsx
import React, { useState } from 'react';
import { AutomationRule } from '../types';
import { Save, ShieldCheck } from 'lucide-react';

interface RulesViewProps {
  rules: AutomationRule[];
  onUpdateRule: (updatedRule: AutomationRule) => void;
}

export const RulesView: React.FC<RulesViewProps> = ({ rules, onUpdateRule }) => {
  const [editingRule, setEditingRule] = useState<AutomationRule | null>(rules[0] || null);

  return (
    <div className="h-full flex flex-col bg-[#e5e5e5] border border-zinc-200">
      <div className="flex-1 overflow-hidden flex divide-x divide-zinc-300 w-full">
        
        {/* LEFT: POLICY LIST */}
        <div className="w-[300px] flex flex-col bg-[#fcfcfc] shrink-0">
          <div className="px-4 py-3 border-b border-zinc-200 bg-white flex items-center justify-between">
             <div className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest">Active Policies</div>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-zinc-200">
            {rules.map(rule => (
              <div 
                key={rule.id}
                onClick={() => setEditingRule(rule)}
                className={`p-4 cursor-pointer transition-colors border-l-[3px] ${editingRule?.id === rule.id ? 'bg-blue-50/50 border-blue-500' : 'hover:bg-zinc-50 border-transparent'}`}
              >
                <div className="flex items-center justify-between mb-1.5 font-mono">
                   <div className="font-bold text-[11px] text-zinc-900">{rule.name}</div>
                   <div className={`w-2 h-2 rounded-full ${rule.enabled ? 'bg-emerald-500' : 'bg-zinc-300'}`} />
                </div>
                <div className="text-[10px] font-mono text-zinc-500 uppercase">{rule.intent}</div>
              </div>
            ))}
          </div>
        </div>

        {/* CENTER: RULE DESIGNER */}
        <div className="flex-1 bg-[#f4f4f5] p-8 overflow-y-auto flex flex-col items-center">
           {editingRule ? (
             <div className="w-full max-w-2xl">
                <div className="flex items-center justify-between mb-8">
                  <div>
                    <h2 className="text-lg font-bold text-zinc-900 font-mono tracking-tight">{editingRule.name}</h2>
                    <div className="text-[11px] text-zinc-500 font-mono">POLICY ID: {editingRule.id}</div>
                  </div>
                  <button onClick={() => onUpdateRule(editingRule)} className="px-6 py-2 bg-zinc-900 hover:bg-zinc-800 text-white rounded-sm text-[10px] font-bold tracking-widest flex items-center gap-2 transition-colors">
                    <Save className="w-3.5 h-3.5"/> DEPLOY POLICY
                  </button>
                </div>

                {/* VISUAL BUILDER */}
                <div className="bg-white border border-zinc-200 shadow-sm p-6 rounded-sm font-mono text-[12px] text-zinc-800 space-y-4">
                   
                   <div className="flex items-center gap-4">
                     <div className="w-12 font-bold text-zinc-400">WHEN</div>
                     <div className="flex-1 flex items-center gap-2 bg-zinc-50 px-3 py-2 border border-zinc-200 rounded-sm">
                       <span className="text-zinc-500">Intent</span>
                       <span className="font-bold text-zinc-400">==</span>
                       <strong className="text-purple-600">{editingRule.intent}</strong>
                     </div>
                   </div>

                   <div className="flex items-center gap-4">
                     <div className="w-12 font-bold text-zinc-400 text-right">AND</div>
                     <div className="flex-1 flex items-center gap-2 bg-zinc-50 px-3 py-2 border border-zinc-200 rounded-sm">
                       <span className="text-zinc-500">Confidence</span>
                       <span className="font-bold text-zinc-400">&gt;=</span>
                       <div className="flex items-center gap-1">
                         <input 
                           type="number" 
                           min="0" max="100" 
                           value={Math.round(editingRule.minimumConfidence * 100)}
                           onChange={(e) => setEditingRule({...editingRule, minimumConfidence: Number(e.target.value)/100})}
                           className="w-14 bg-white border border-zinc-300 rounded-sm px-1 py-0.5 outline-none focus:border-blue-500 text-center font-bold text-amber-600"
                         />
                         <span className="font-bold text-amber-600">%</span>
                       </div>
                     </div>
                   </div>

                   <div className="flex items-center gap-4">
                     <div className="w-12 font-bold text-zinc-400 text-right">AND</div>
                     <div className="flex-1 flex items-center gap-2 bg-zinc-50 px-3 py-2 border border-zinc-200 rounded-sm">
                       <span className="text-zinc-500">Trip.Validated</span>
                       <span className="font-bold text-zinc-400">==</span>
                       <select
                         className="bg-white border border-zinc-300 rounded-sm px-2 py-0.5 outline-none focus:border-blue-500 font-bold text-blue-600"
                         value={editingRule.requireTripValidation ? 'TRUE' : 'FALSE'}
                         onChange={(e) => setEditingRule({...editingRule, requireTripValidation: e.target.value === 'TRUE'})}
                       >
                         <option value="TRUE">TRUE</option>
                         <option value="FALSE">FALSE</option>
                       </select>
                     </div>
                   </div>

                   <div className="flex items-center gap-4">
                     <div className="w-12 font-bold text-zinc-400 text-right">AND</div>
                     <div className="flex-1 flex items-center gap-2 bg-zinc-50 px-3 py-2 border border-zinc-200 rounded-sm">
                       <span className="text-zinc-500">Part.Exists</span>
                       <span className="font-bold text-zinc-400">==</span>
                       <span className="font-bold text-blue-600">TRUE</span>
                     </div>
                   </div>

                   <div className="w-full h-px bg-zinc-100 my-4" />

                   <div className="flex items-start gap-4">
                     <div className="w-12 font-bold text-emerald-600 mt-2">THEN</div>
                     <div className="flex-1 space-y-3">
                       <label className="flex items-center gap-3 bg-emerald-50/50 border border-emerald-200/50 px-3 py-2 rounded-sm cursor-pointer hover:bg-emerald-50 transition-colors">
                         <input type="checkbox" checked={editingRule.autoApprove} onChange={e => setEditingRule({...editingRule, autoApprove: e.target.checked})} className="accent-emerald-600 w-4 h-4"/>
                         <span className="font-bold text-emerald-700">AUTO_APPROVE</span>
                       </label>
                       <label className="flex items-center gap-3 bg-emerald-50/50 border border-emerald-200/50 px-3 py-2 rounded-sm cursor-pointer hover:bg-emerald-50 transition-colors">
                         <input type="checkbox" checked={editingRule.autoExecute} onChange={e => setEditingRule({...editingRule, autoExecute: e.target.checked})} className="accent-emerald-600 w-4 h-4"/>
                         <div className="flex gap-2">
                           <span className="font-bold text-emerald-700">EXECUTE</span>
                           <span className="text-zinc-600">{editingRule.actionCode}</span>
                         </div>
                       </label>
                     </div>
                   </div>

                   <div className="w-full h-px bg-zinc-100 my-4" />

                   <div className="flex items-center gap-4">
                     <div className="w-12 font-bold text-amber-600">ELSE</div>
                     <div className="flex-1 bg-amber-50 border border-amber-200 px-3 py-2 rounded-sm text-amber-700 font-bold">
                       HUMAN_REVIEW
                     </div>
                   </div>
                </div>
             </div>
           ) : (
             <div className="h-full flex items-center justify-center text-[11px] font-mono text-zinc-400">
               SELECT A POLICY TO CONFIGURE
             </div>
           )}
        </div>

        {/* RIGHT: POLICY SUMMARY */}
        <div className="w-[300px] bg-[#fcfcfc] shrink-0 flex flex-col p-6">
          <div className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest mb-6 border-b border-zinc-200 pb-2 flex items-center gap-2">
            <ShieldCheck className="w-3.5 h-3.5"/> Policy Overview
          </div>
          {editingRule ? (
            <div className="space-y-4 font-mono text-[11px]">
              <div className="flex justify-between items-center">
                <span className="text-zinc-500">STATUS</span>
                <span className={`font-bold px-2 py-0.5 rounded-sm text-[10px] ${editingRule.enabled ? 'bg-emerald-100 text-emerald-700' : 'bg-zinc-200 text-zinc-600'}`}>
                  {editingRule.enabled ? 'ENABLED' : 'DISABLED'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-zinc-500">PRIORITY</span>
                <span className="font-bold text-zinc-900">10</span>
              </div>
              
              <div className="pt-6 border-t border-zinc-200 space-y-4">
                <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2">Metrics (24H)</div>
                <div className="flex justify-between items-center">
                  <span className="text-zinc-500">MATCHED</span>
                  <span className="font-bold text-blue-600">0</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-zinc-500">EXECUTED</span>
                  <span className="font-bold text-emerald-600">0</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-zinc-500">REVIEWED</span>
                  <span className="font-bold text-amber-600">0</span>
                </div>
              </div>

              <div className="pt-6 border-t border-zinc-200 mt-auto">
                <label className="flex items-center gap-3 cursor-pointer group bg-white border border-zinc-200 p-3 rounded-sm hover:border-zinc-400 transition-colors">
                  <input 
                    type="checkbox" 
                    checked={editingRule.enabled} 
                    onChange={e => setEditingRule({...editingRule, enabled: e.target.checked})}
                    className="accent-zinc-900 w-4 h-4"
                  />
                  <span className="text-[11px] font-bold text-zinc-700 group-hover:text-zinc-900 transition-colors uppercase tracking-widest">Enable Policy</span>
                </label>
              </div>
            </div>
          ) : (
            <div className="text-[10px] text-zinc-400 font-mono text-center py-8">No policy selected.</div>
          )}
        </div>
      </div>
    </div>
  );
};
INNER_EOF
sh update_rules.sh
