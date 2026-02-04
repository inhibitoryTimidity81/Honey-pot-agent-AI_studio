import React from 'react';
import { ExtractedIntelligence, FinalCallbackPayload } from '../types';
import { ShieldAlert, ShieldCheck, Fingerprint, Activity, Database, Send } from 'lucide-react';

interface IntelligencePanelProps {
  scamDetected: boolean;
  intelligence: ExtractedIntelligence;
  payload: FinalCallbackPayload | null;
  onGenerateReport: () => void;
  isReporting: boolean;
}

const IntelligencePanel: React.FC<IntelligencePanelProps> = ({ 
  scamDetected, 
  intelligence, 
  payload, 
  onGenerateReport,
  isReporting
}) => {
  return (
    <div className="h-full flex flex-col bg-slate-900 border-l border-slate-700 overflow-y-auto">
      <div className="p-6 border-b border-slate-700">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <Activity className="w-5 h-5 text-blue-400" />
          Live Intelligence
        </h2>
        <p className="text-slate-400 text-sm mt-1">Real-time scam extraction & analysis</p>
      </div>

      <div className="p-6 space-y-6 flex-1">
        {/* Status Card */}
        <div className={`p-4 rounded-lg border ${scamDetected ? 'bg-red-900/20 border-red-500/50' : 'bg-green-900/20 border-green-500/50'}`}>
          <div className="flex items-center gap-3">
            {scamDetected ? <ShieldAlert className="w-8 h-8 text-red-500" /> : <ShieldCheck className="w-8 h-8 text-green-500" />}
            <div>
              <div className="font-bold text-white">{scamDetected ? 'SCAM DETECTED' : 'MONITORING'}</div>
              <div className="text-xs text-slate-300">{scamDetected ? 'Agentic Defense Activated' : 'Analyzing incoming messages...'}</div>
            </div>
          </div>
        </div>

        {/* Extracted Data */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-2">
            <Fingerprint className="w-4 h-4" /> Captured Entities
          </h3>
          
          <DataGroup label="UPI IDs" items={intelligence.upiIds} color="text-yellow-400" />
          <DataGroup label="Bank Accounts" items={intelligence.bankAccounts} color="text-purple-400" />
          <DataGroup label="Phone Numbers" items={intelligence.phoneNumbers} color="text-cyan-400" />
          <DataGroup label="Phishing Links" items={intelligence.phishingLinks} color="text-red-400" />
          <DataGroup label="Suspicious Keywords" items={intelligence.suspiciousKeywords} color="text-orange-400" />
        </div>
      </div>

      {/* JSON Output Preview */}
      <div className="p-6 bg-black/30 border-t border-slate-700">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-sm font-semibold text-slate-300 flex items-center gap-2">
            <Database className="w-4 h-4" /> API Payload Preview
          </h3>
          <button 
            onClick={onGenerateReport}
            disabled={!scamDetected || isReporting}
            className={`text-xs px-3 py-1.5 rounded-md font-medium transition-colors flex items-center gap-1
              ${!scamDetected 
                ? 'bg-slate-700 text-slate-500 cursor-not-allowed' 
                : 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-900/20'}`}
          >
            {isReporting ? 'Reporting...' : 'Send Final Report'} <Send className="w-3 h-3" />
          </button>
        </div>
        
        <div className="bg-slate-950 rounded-md p-3 overflow-hidden border border-slate-800 relative group">
            <pre className="text-xs text-emerald-400 font-mono overflow-x-auto max-h-60 p-1">
              {payload 
                ? JSON.stringify(payload, null, 2) 
                : <span className="text-slate-600 italic">// JSON payload will appear here after report generation</span>}
            </pre>
        </div>
        <p className="text-[10px] text-slate-500 mt-2">
          Format matches <strong>Problem Statement 2</strong> mandatory callback.
        </p>
      </div>
    </div>
  );
};

const DataGroup: React.FC<{ label: string; items: string[]; color: string }> = ({ label, items, color }) => {
  if (items.length === 0) return null;
  return (
    <div className="bg-slate-800/50 rounded p-3">
      <div className="text-xs text-slate-400 mb-2">{label}</div>
      <div className="flex flex-wrap gap-2">
        {items.map((item, i) => (
          <span key={i} className={`text-xs font-mono bg-slate-900 px-2 py-1 rounded border border-slate-700 ${color}`}>
            {item}
          </span>
        ))}
      </div>
    </div>
  );
};

export default IntelligencePanel;