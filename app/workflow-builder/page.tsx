'use client';

import { useState } from 'react';
import { ArrowRight, GitBranch, Layers, Zap, GitMerge, UserCheck, BarChart2 } from 'lucide-react';

const ACCOUNT_ID = 'c9c95bda-b3c8-4b7e-84e2-8008269c6c26';

const FEATURES = [
  {
    icon: ArrowRight,
    title: 'Sequential Routing',
    desc: 'Route procurement documents through a defined chain — department head, legal, finance, and executive sign-off — each step conditional on the prior.',
  },
  {
    icon: Layers,
    title: 'Parallel Tracks',
    desc: 'Run multi-agency sign-off simultaneously. Grant agreements, joint MOUs, and inter-governmental contracts can route to all parties in parallel.',
  },
  {
    icon: Zap,
    title: 'API-triggered Start',
    desc: 'Kick off workflows from your ERP, HRIS, or case management system. Pass contract values, vendor IDs, and approval thresholds at trigger time.',
  },
  {
    icon: GitMerge,
    title: 'Conditional Branching',
    desc: 'Route high-value contracts to a secondary legal review automatically. Branch logic based on contract value, department code, or vendor classification.',
  },
  {
    icon: UserCheck,
    title: 'Human Review Gates',
    desc: 'Insert required approval checkpoints for compliance officers, department directors, or elected officials before the document is released.',
  },
  {
    icon: BarChart2,
    title: 'Instance Monitoring',
    desc: 'Query any in-flight workflow — see which step is blocking, who has not responded, and surface bottlenecks to procurement managers.',
  },
];

const TRIGGER_EXAMPLE = `POST /v1/accounts/{accountId}/maestro/workflows/{workflowId}/instances
{
  "instanceName": "Q4 MSA - Acme Corp",
  "participantValues": {
    "Signer1": {
      "name": "Jane Smith",
      "email": "jane@acme.com"
    },
    "Approver": {
      "name": "Bob Lee",
      "email": "bob@internal.co"
    }
  },
  "customFields": {
    "DealValue": "250000",
    "ContractType": "MSA"
  }
}`;

const MONITOR_EXAMPLE = `GET /v1/accounts/{id}/maestro/workflows/{wId}/instances/{iId}

Response includes:
{
  "status": "in_progress",
  "currentStep": {
    "stepId": "step_approval",
    "stepName": "Legal Review",
    "assignee": "bob@internal.co",
    "startedAt": "2026-05-29T14:00:00Z"
  },
  "completedSteps": [...],
  "errorDetails": null
}`;

type FetchState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ok'; data: unknown }
  | { status: 'error'; code: number; message: string };

export default function WorkflowBuilderPage() {
  const [token, setToken] = useState('');
  const [fetchState, setFetchState] = useState<FetchState>({ status: 'idle' });

  async function loadWorkflows() {
    if (!token.trim()) return;
    setFetchState({ status: 'loading' });
    try {
      const res = await fetch('/api/workflow-builder', {
        headers: { Authorization: `Bearer ${token.trim()}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setFetchState({ status: 'error', code: res.status, message: data.error ?? 'Unknown error' });
      } else {
        setFetchState({ status: 'ok', data });
      }
    } catch {
      setFetchState({ status: 'error', code: 0, message: 'Network error — could not reach the API.' });
    }
  }

  return (
    <div className="min-h-screen bg-[#0F0E1A] text-white">
      {/* Header */}
      <div className="border-b border-white/10 px-8 py-8">
        <h1 className="text-3xl font-black mb-2">Workflow Builder</h1>
        <p className="text-sm text-white/50 max-w-2xl">
          Automate procurement approvals, grant award routing, and inter-departmental sign-off chains —
          no-code workflow builder with conditional branching and parallel agency tracks.
        </p>
      </div>

      <div className="px-8 py-6 max-w-6xl mx-auto flex flex-col gap-8">
        {/* Token + fetch */}
        <div className="flex gap-3 items-center">
          <input
            type="password"
            placeholder="Paste DocuSign access token…"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            className="flex-1 bg-white/5 border border-white/15 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-indigo-500"
          />
          <button
            onClick={loadWorkflows}
            disabled={!token.trim() || fetchState.status === 'loading'}
            className="px-5 py-2.5 rounded-xl text-sm font-black bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 transition-colors"
          >
            {fetchState.status === 'loading' ? 'Loading…' : 'Load Workflows'}
          </button>
        </div>

        {/* Fetch result */}
        {fetchState.status === 'error' && (
          <div className="rounded-2xl border border-red-500/40 bg-red-500/10 p-5">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-black bg-red-500 text-white px-2 py-0.5 rounded-md">
                HTTP {fetchState.code || 'ERR'}
              </span>
              <span className="text-sm font-bold text-red-300">{fetchState.message}</span>
            </div>
            {fetchState.code === 401 && (
              <p className="text-xs text-red-400/80">
                Paste a valid DocuSign OAuth access token above. Account: <code className="font-mono">{ACCOUNT_ID}</code>
              </p>
            )}
          </div>
        )}

        {fetchState.status === 'ok' && (
          <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-5">
            <p className="text-xs font-black text-emerald-400 mb-2">Workflows loaded</p>
            <pre className="text-xs text-emerald-300 overflow-auto max-h-48 whitespace-pre-wrap">
              {JSON.stringify(fetchState.data, null, 2)}
            </pre>
          </div>
        )}

        {/* Two-column: features + code */}
        <div className="grid lg:grid-cols-2 gap-8">
          {/* Features */}
          <div>
            <h2 className="text-xs font-black text-white/40 uppercase tracking-widest mb-4">
              What Workflow Builder Enables
            </h2>
            <div className="flex flex-col gap-4">
              {FEATURES.map((f) => (
                <div key={f.title} className="flex gap-4">
                  <div className="w-8 h-8 flex-shrink-0 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center">
                    <f.icon className="w-4 h-4 text-indigo-400" />
                  </div>
                  <div>
                    <p className="text-sm font-black text-white mb-0.5">{f.title}</p>
                    <p className="text-xs text-white/50 leading-relaxed">{f.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Code examples */}
          <div className="flex flex-col gap-6">
            <div>
              <h2 className="text-xs font-black text-white/40 uppercase tracking-widest mb-3">
                Trigger a Workflow (API)
              </h2>
              <pre className="bg-white/5 border border-white/10 rounded-2xl p-5 text-xs text-emerald-300 overflow-x-auto whitespace-pre-wrap">
                {TRIGGER_EXAMPLE}
              </pre>
            </div>

            <div>
              <h2 className="text-xs font-black text-white/40 uppercase tracking-widest mb-3">
                Monitor Instance State
              </h2>
              <pre className="bg-white/5 border border-white/10 rounded-2xl p-5 text-xs text-emerald-300 overflow-x-auto whitespace-pre-wrap">
                {MONITOR_EXAMPLE}
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
