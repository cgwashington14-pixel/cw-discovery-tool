'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, GitBranch, Zap, Split, Bell, BarChart2, CheckCircle2, AlertCircle } from 'lucide-react';

const FEATURES = [
  {
    icon: ArrowRight,
    title: 'Sequential Routing',
    body: 'Route procurement documents through a defined chain — department head, legal, finance, and executive sign-off — each step conditional on the prior.',
  },
  {
    icon: GitBranch,
    title: 'Parallel Tracks',
    body: 'Run multi-agency sign-off simultaneously. Grant agreements, joint MOUs, and inter-governmental contracts can route to all parties in parallel.',
  },
  {
    icon: Zap,
    title: 'API-triggered Start',
    body: 'Kick off workflows from your ERP, HRIS, or case management system. Pass contract values, vendor IDs, and approval thresholds at trigger time.',
  },
  {
    icon: Split,
    title: 'Conditional Branching',
    body: 'Route high-value contracts to a secondary legal review automatically. Branch logic based on contract value, department code, or vendor classification.',
  },
  {
    icon: Bell,
    title: 'Human Review Gates',
    body: 'Insert required approval checkpoints for compliance officers, department directors, or elected officials before the document is released.',
  },
  {
    icon: BarChart2,
    title: 'Instance Monitoring',
    body: 'Query any in-flight workflow — see which step is blocking, who has not responded, and surface bottlenecks to procurement managers.',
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
  "errorDetails": null`;

interface ApiStatus {
  ok: boolean;
  data: unknown;
  label: string;
}

export default function WorkflowBuilderPage() {
  const router = useRouter();
  const [apiStatus, setApiStatus] = useState<ApiStatus | null>(null);

  useEffect(() => {
    fetch('/api/workflow-builder')
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          setApiStatus({ ok: false, data, label: `HTTP ${res.status}` });
        } else {
          setApiStatus({ ok: true, data, label: `HTTP ${res.status}` });
        }
      })
      .catch(() => {
        setApiStatus({ ok: false, data: null, label: 'Network Error' });
      });
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F7FF]">
      <header className="bg-white/90 backdrop-blur-md sticky top-0 z-50 border-b-2 border-[#E9E7FF]">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center gap-3">
          <button
            onClick={() => router.back()}
            className="flex items-center gap-1.5 text-sm font-bold text-[#5B5680] hover:text-[#1A1535] transition-colors bg-[#F8F7FF] border-2 border-[#E9E7FF] px-3 py-1.5 rounded-full"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back
          </button>
          <span className="text-sm font-black text-[#1A1535]">Workflow Builder</span>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto px-6 py-8 w-full">
        <div className="mb-6">
          <h1 className="text-2xl font-black text-[#1A1535] mb-1">Workflow Builder</h1>
          <p className="text-sm font-semibold text-[#5B5680] max-w-2xl">
            Automate procurement approvals, grant award routing, and inter-departmental sign-off chains —
            no-code workflow builder with conditional branching and parallel agency tracks.
          </p>
        </div>

        {/* API status banner */}
        {apiStatus && (
          <div
            className={`mb-6 rounded-2xl border-2 p-4 flex items-start gap-3 ${
              apiStatus.ok
                ? 'bg-[#ECFDF5] border-[#A7F3D0]'
                : 'bg-[#FFF1F0] border-[#FECACA]'
            }`}
          >
            {apiStatus.ok ? (
              <CheckCircle2 className="w-4 h-4 text-[#10B981] flex-shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-[#FF6B6B] flex-shrink-0 mt-0.5" />
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span
                  className={`text-xs font-black px-2 py-0.5 rounded-full ${
                    apiStatus.ok
                      ? 'bg-[#10B981] text-white'
                      : 'bg-[#FF6B6B] text-white'
                  }`}
                >
                  {apiStatus.label}
                </span>
                <span className="text-xs font-bold text-[#1A1535]">
                  {apiStatus.ok ? 'Workflow Builder Endpoint Ready' : 'Workflow Builder Endpoint Not Found'}
                </span>
              </div>
              <pre className="text-xs font-mono text-[#5B5680] overflow-x-auto whitespace-pre-wrap">
                {JSON.stringify(apiStatus.data, null, 2)}
              </pre>
            </div>
          </div>
        )}

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Left: features */}
          <div className="bg-white rounded-3xl border-2 border-[#E9E7FF] p-6 shadow-[0_4px_24px_rgba(79,70,229,0.08)]">
            <h2 className="text-base font-black text-[#1A1535] mb-5">What Workflow Builder Enables</h2>
            <div className="flex flex-col gap-5">
              {FEATURES.map((f) => {
                const Icon = f.icon;
                return (
                  <div key={f.title} className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-xl bg-[#EEF2FF] flex items-center justify-center flex-shrink-0">
                      <Icon className="w-4 h-4 text-[#4F46E5]" />
                    </div>
                    <div>
                      <p className="text-sm font-black text-[#1A1535] mb-0.5">{f.title}</p>
                      <p className="text-xs font-semibold text-[#5B5680] leading-relaxed">{f.body}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: API reference */}
          <div className="flex flex-col gap-4">
            <div className="bg-white rounded-3xl border-2 border-[#E9E7FF] p-6 shadow-[0_4px_24px_rgba(79,70,229,0.08)]">
              <h2 className="text-base font-black text-[#1A1535] mb-4">Trigger a Workflow (API)</h2>
              <pre className="text-xs font-mono bg-[#1A1535] text-[#A5B4FC] rounded-2xl p-4 overflow-x-auto leading-relaxed">
                {TRIGGER_EXAMPLE}
              </pre>
            </div>

            <div className="bg-white rounded-3xl border-2 border-[#E9E7FF] p-6 shadow-[0_4px_24px_rgba(79,70,229,0.08)]">
              <h2 className="text-base font-black text-[#1A1535] mb-4">Monitor Instance State</h2>
              <pre className="text-xs font-mono bg-[#1A1535] text-[#A5B4FC] rounded-2xl p-4 overflow-x-auto leading-relaxed">
                {MONITOR_EXAMPLE}
              </pre>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
