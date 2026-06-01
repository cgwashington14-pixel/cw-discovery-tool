'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Workflow, Play, RefreshCw, ChevronRight, CheckCircle2, Clock,
  AlertCircle, XCircle, Eye, Zap, ArrowLeft, Copy, Check,
  GitMerge, Shield, Users, BarChart3, Plus, Minus, Info,
} from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

const ACCOUNT_ID = 'c9c95bda-b3c8-4b7e-84e2-8008269c6c26';

interface WorkflowItem {
  id: string;
  workflowDefinitionId?: string;
  name?: string;
  workflowName?: string;
  description?: string;
  status?: string;
  createdDate?: string;
}

interface TriggerRequirement {
  participantRoles?: string[];
  customFields?: Record<string, { type: string; required: boolean }>;
  instanceNameField?: { required: boolean };
}

interface WorkflowInstance {
  instanceId?: string;
  id?: string;
  instanceName?: string;
  status?: string;
  currentStep?: { stepId: string; stepName: string; assignee: string; startedAt: string };
  completedSteps?: unknown[];
  errorDetails?: unknown;
  createdDate?: string;
  lastModifiedDate?: string;
}

function StatusBadge({ status }: { status?: string }) {
  const s = status?.toLowerCase() ?? 'unknown';
  const configs: Record<string, { icon: typeof CheckCircle2; color: string; bg: string; label: string }> = {
    in_progress: { icon: Clock, color: '#4F46E5', bg: '#EEF2FF', label: 'In Progress' },
    completed: { icon: CheckCircle2, color: '#10B981', bg: '#ECFDF5', label: 'Completed' },
    terminated: { icon: XCircle, color: '#EF4444', bg: '#FEF2F2', label: 'Terminated' },
    error: { icon: AlertCircle, color: '#F97316', bg: '#FFF7ED', label: 'Error' },
    paused: { icon: Clock, color: '#F59E0B', bg: '#FFFBEB', label: 'Paused' },
    active: { icon: CheckCircle2, color: '#10B981', bg: '#ECFDF5', label: 'Active' },
    inactive: { icon: XCircle, color: '#9B96C0', bg: '#F8F7FF', label: 'Inactive' },
  };
  const cfg = configs[s] ?? { icon: Info, color: '#9B96C0', bg: '#F8F7FF', label: status ?? 'Unknown' };
  const Icon = cfg.icon;
  return (
    <span
      className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full"
      style={{ color: cfg.color, backgroundColor: cfg.bg }}
    >
      <Icon className="w-3 h-3" />
      {cfg.label}
    </span>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
      className="text-[#9B96C0] hover:text-[#4F46E5] transition-colors"
      title="Copy"
    >
      {copied ? <Check className="w-3.5 h-3.5 text-[#10B981]" /> : <Copy className="w-3.5 h-3.5" />}
    </button>
  );
}

export default function WorkflowBuilderPage() {
  const [token, setToken] = useState('');
  const [tokenInput, setTokenInput] = useState('');
  const [tokenSaved, setTokenSaved] = useState(false);

  const [workflows, setWorkflows] = useState<WorkflowItem[]>([]);
  const [workflowsLoading, setWorkflowsLoading] = useState(false);
  const [workflowsError, setWorkflowsError] = useState('');

  const [selectedWorkflow, setSelectedWorkflow] = useState<WorkflowItem | null>(null);
  const [requirements, setRequirements] = useState<TriggerRequirement | null>(null);
  const [reqLoading, setReqLoading] = useState(false);

  const [instanceName, setInstanceName] = useState('');
  const [participants, setParticipants] = useState<Record<string, { name: string; email: string }>>({});
  const [customFields, setCustomFields] = useState<Record<string, string>>({});
  const [triggering, setTriggering] = useState(false);
  const [triggerResult, setTriggerResult] = useState<WorkflowInstance | null>(null);
  const [triggerError, setTriggerError] = useState('');

  const [instances, setInstances] = useState<WorkflowInstance[]>([]);
  const [instancesLoading, setInstancesLoading] = useState(false);
  const [watchedInstance, setWatchedInstance] = useState<WorkflowInstance | null>(null);

  const [activeTab, setActiveTab] = useState<'workflows' | 'trigger' | 'monitor'>('workflows');

  useEffect(() => {
    const saved = localStorage.getItem('ds_access_token');
    if (saved) { setToken(saved); setTokenInput(saved); setTokenSaved(true); }
  }, []);

  function saveToken() {
    if (!tokenInput.trim()) return;
    const t = tokenInput.trim();
    localStorage.setItem('ds_access_token', t);
    setToken(t);
    setTokenSaved(true);
    setWorkflowsError('');
  }

  function clearToken() {
    localStorage.removeItem('ds_access_token');
    setToken('');
    setTokenInput('');
    setTokenSaved(false);
    setWorkflows([]);
    setSelectedWorkflow(null);
  }

  const authHeaders = useCallback(() => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  }), [token]);

  async function fetchWorkflows() {
    if (!token) { setWorkflowsError('Paste your DocuSign access token above first.'); return; }
    setWorkflowsLoading(true);
    setWorkflowsError('');
    try {
      const res = await fetch('/api/maestro/workflows', { headers: authHeaders() });
      const data = await res.json();
      if (!res.ok) {
        setWorkflowsError(`HTTP ${res.status} — ${data?.message || data?.error || 'Could not load workflows'}`);
        setWorkflows([]);
      } else {
        const list: WorkflowItem[] = data?.value ?? data?.workflows ?? data?.items ?? (Array.isArray(data) ? data : []);
        setWorkflows(list);
        if (list.length === 0) setWorkflowsError('No workflows found for this account.');
      }
    } catch {
      setWorkflowsError('Network error — check your token and try again.');
    } finally {
      setWorkflowsLoading(false);
    }
  }

  async function selectWorkflow(w: WorkflowItem) {
    setSelectedWorkflow(w);
    setRequirements(null);
    setTriggerResult(null);
    setTriggerError('');
    setActiveTab('trigger');
    setReqLoading(true);
    const wfId = w.workflowDefinitionId ?? w.id;
    try {
      const res = await fetch(`/api/maestro/workflows/${wfId}/requirements`, { headers: authHeaders() });
      const data = await res.json();
      if (res.ok) {
        setRequirements(data);
        const roles = data?.participantRoles ?? [];
        const init: Record<string, { name: string; email: string }> = {};
        roles.forEach((r: string) => { init[r] = { name: '', email: '' }; });
        setParticipants(init);
        const cfs = data?.customFields ?? {};
        const cfInit: Record<string, string> = {};
        Object.keys(cfs).forEach((k) => { cfInit[k] = ''; });
        setCustomFields(cfInit);
        setInstanceName(`${w.name ?? w.workflowName ?? 'Instance'} — ${new Date().toLocaleDateString()}`);
      }
    } finally {
      setReqLoading(false);
    }
  }

  async function triggerWorkflow() {
    if (!selectedWorkflow || !token) return;
    setTriggering(true);
    setTriggerError('');
    setTriggerResult(null);
    const wfId = selectedWorkflow.workflowDefinitionId ?? selectedWorkflow.id;

    const participantValues: Record<string, { name: string; email: string }> = {};
    Object.entries(participants).forEach(([role, val]) => {
      participantValues[role] = val;
    });

    const body: Record<string, unknown> = {
      instanceName: instanceName || `Instance ${Date.now()}`,
      participantValues,
    };
    if (Object.keys(customFields).length > 0) {
      body.customFields = customFields;
    }

    try {
      const res = await fetch(`/api/maestro/workflows/${wfId}/instances`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setTriggerError(`HTTP ${res.status} — ${data?.message || data?.error || 'Failed to trigger workflow'}`);
      } else {
        setTriggerResult(data);
        setActiveTab('monitor');
        fetchInstances(wfId!);
      }
    } catch {
      setTriggerError('Network error — could not trigger workflow.');
    } finally {
      setTriggering(false);
    }
  }

  async function fetchInstances(wfId?: string) {
    const id = wfId ?? selectedWorkflow?.workflowDefinitionId ?? selectedWorkflow?.id;
    if (!id || !token) return;
    setInstancesLoading(true);
    try {
      const res = await fetch(`/api/maestro/workflows/${id}/instances`, { headers: authHeaders() });
      const data = await res.json();
      const list: WorkflowInstance[] = data?.value ?? data?.instances ?? data?.items ?? (Array.isArray(data) ? data : []);
      setInstances(list);
    } finally {
      setInstancesLoading(false);
    }
  }

  async function refreshInstance(inst: WorkflowInstance) {
    const iid = inst.instanceId ?? inst.id;
    const wfId = selectedWorkflow?.workflowDefinitionId ?? selectedWorkflow?.id;
    if (!iid || !wfId || !token) return;
    const res = await fetch(`/api/maestro/instances/${iid}?workflowId=${wfId}`, { headers: authHeaders() });
    if (res.ok) {
      const data = await res.json();
      setWatchedInstance(data);
    }
  }

  const FEATURES = [
    { icon: GitMerge, title: 'Sequential Routing', desc: 'Route documents through a defined chain — department head, legal, finance, and executive sign-off — each step conditional on the prior.', color: '#4F46E5', bg: '#EEF2FF' },
    { icon: Zap, title: 'Parallel Tracks', desc: 'Run multi-agency sign-off simultaneously. Grant agreements, joint MOUs, and inter-governmental contracts can route to all parties in parallel.', color: '#7C3AED', bg: '#F5F3FF' },
    { icon: Play, title: 'API-triggered Start', desc: 'Kick off workflows from your ERP, HRIS, or case management system. Pass contract values, vendor IDs, and approval thresholds at trigger time.', color: '#0EA5E9', bg: '#F0F9FF' },
    { icon: Shield, title: 'Conditional Branching', desc: 'Route high-value contracts to secondary legal review automatically. Branch logic based on contract value, department code, or vendor classification.', color: '#10B981', bg: '#ECFDF5' },
    { icon: Users, title: 'Human Review Gates', desc: 'Insert required approval checkpoints for compliance officers, department directors, or elected officials before the document is released.', color: '#F97316', bg: '#FFF7ED' },
    { icon: BarChart3, title: 'Instance Monitoring', desc: 'Query any in-flight workflow — see which step is blocking, who has not responded, and surface bottlenecks to procurement managers.', color: '#EC4899', bg: '#FDF2F8' },
  ];

  const TRIGGER_SNIPPET = `POST /v1/accounts/${ACCOUNT_ID}/maestro/workflows/{workflowId}/instances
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

  const MONITOR_SNIPPET = `GET /v1/accounts/{id}/maestro/workflows/{wId}/instances/{iId}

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

  return (
    <div className="min-h-screen bg-[#F8F7FF]">
      {/* Header */}
      <header className="bg-white/90 backdrop-blur-md sticky top-0 z-50 border-b-2 border-[#E9E7FF]">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-1.5 text-sm font-bold text-[#9B96C0] hover:text-[#4F46E5] transition-colors">
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Discovery Tool</span>
            </Link>
            <span className="text-[#E9E7FF]">/</span>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#4F46E5] to-[#7C3AED] flex items-center justify-center shadow">
                <Workflow className="w-4 h-4 text-white" />
              </div>
              <span className="font-black text-[#1A1535]">Workflow Builder</span>
              <span className="text-xs font-bold text-[#7C3AED] bg-[#F5F3FF] border border-[#DDD6FE] px-2 py-0.5 rounded-full">Maestro API</span>
            </div>
          </div>
          <div className="text-xs font-bold text-[#9B96C0] hidden sm:block truncate max-w-xs">
            Account: <span className="font-mono text-[#5B5680]">{ACCOUNT_ID.slice(0, 8)}…</span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 space-y-8">

        {/* Token Card */}
        <div className="bg-white rounded-3xl border-2 border-[#E9E7FF] p-6 shadow-sm">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-2xl bg-[#EEF2FF] flex items-center justify-center flex-shrink-0">
              <Shield className="w-5 h-5 text-[#4F46E5]" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h2 className="font-black text-[#1A1535] text-sm">DocuSign Access Token</h2>
                {tokenSaved && (
                  <span className="text-xs font-bold text-[#10B981] bg-[#ECFDF5] border border-[#A7F3D0] px-2 py-0.5 rounded-full flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Saved
                  </span>
                )}
              </div>
              <p className="text-xs font-semibold text-[#9B96C0] mb-3">
                Paste your OAuth access token from{' '}
                <span className="font-mono">demo.docusign.net</span>. Stored locally in your browser.
              </p>
              <div className="flex gap-2">
                <input
                  type="password"
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                  placeholder="eyJ0eXAiOiJKV1Qi…"
                  className="flex-1 font-mono text-xs border-2 border-[#E9E7FF] rounded-xl px-3 py-2.5 text-[#1A1535] focus:outline-none focus:border-[#4F46E5] bg-[#F8F7FF] placeholder:text-[#C4C1E0]"
                  onKeyDown={(e) => e.key === 'Enter' && saveToken()}
                />
                <button
                  onClick={saveToken}
                  className="px-4 py-2.5 rounded-xl text-xs font-black text-white bg-gradient-to-r from-[#4F46E5] to-[#7C3AED] hover:shadow-lg transition-all"
                >
                  Save
                </button>
                {tokenSaved && (
                  <button
                    onClick={clearToken}
                    className="px-3 py-2.5 rounded-xl text-xs font-bold text-[#EF4444] border-2 border-[#FEE2E2] hover:bg-[#FEF2F2] transition-all"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2">
          {(['workflows', 'trigger', 'monitor'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={cn(
                'px-5 py-2.5 rounded-full text-sm font-black transition-all capitalize',
                activeTab === tab
                  ? 'bg-[#4F46E5] text-white shadow-[0_4px_12px_rgba(79,70,229,0.35)]'
                  : 'bg-white border-2 border-[#E9E7FF] text-[#5B5680] hover:border-[#4F46E5] hover:text-[#4F46E5]'
              )}
            >
              {tab === 'workflows' ? '📋 Workflows' : tab === 'trigger' ? '⚡ Trigger' : '👁️ Monitor'}
            </button>
          ))}
        </div>

        {/* WORKFLOWS TAB */}
        {activeTab === 'workflows' && (
          <div className="space-y-6">
            <div className="grid lg:grid-cols-2 gap-6">
              {/* Workflow list */}
              <div className="bg-white rounded-3xl border-2 border-[#E9E7FF] p-6 shadow-sm">
                <div className="flex items-center justify-between mb-5">
                  <h2 className="font-black text-[#1A1535]">Available Workflows</h2>
                  <button
                    onClick={fetchWorkflows}
                    disabled={workflowsLoading || !token}
                    className="flex items-center gap-1.5 text-xs font-black px-4 py-2 rounded-full bg-[#4F46E5] text-white hover:bg-[#4338CA] disabled:opacity-50 transition-all"
                  >
                    <RefreshCw className={cn('w-3.5 h-3.5', workflowsLoading && 'animate-spin')} />
                    {workflowsLoading ? 'Loading…' : 'Load Workflows'}
                  </button>
                </div>

                {workflowsError && (
                  <div className="mb-4 flex items-start gap-2 p-3 rounded-2xl bg-[#FEF2F2] border border-[#FEE2E2] text-[#EF4444] text-xs font-semibold">
                    <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    {workflowsError}
                  </div>
                )}

                {workflows.length === 0 && !workflowsError && !workflowsLoading && (
                  <div className="text-center py-12 text-[#9B96C0]">
                    <Workflow className="w-10 h-10 mx-auto mb-3 opacity-30" />
                    <p className="text-sm font-bold">Save your token and click Load Workflows</p>
                  </div>
                )}

                <div className="space-y-2">
                  {workflows.map((w) => {
                    const wfId = w.workflowDefinitionId ?? w.id;
                    const name = w.name ?? w.workflowName ?? 'Unnamed Workflow';
                    const isSelected = selectedWorkflow?.id === w.id || selectedWorkflow?.workflowDefinitionId === w.workflowDefinitionId;
                    return (
                      <button
                        key={wfId}
                        onClick={() => selectWorkflow(w)}
                        className={cn(
                          'w-full text-left p-4 rounded-2xl border-2 transition-all group',
                          isSelected
                            ? 'border-[#4F46E5] bg-[#EEF2FF]'
                            : 'border-[#E9E7FF] bg-[#F8F7FF] hover:border-[#4F46E5] hover:bg-[#EEF2FF]'
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <div className="font-black text-sm text-[#1A1535] truncate">{name}</div>
                            {w.description && (
                              <div className="text-xs font-semibold text-[#9B96C0] mt-0.5 line-clamp-2">{w.description}</div>
                            )}
                            <div className="flex items-center gap-2 mt-1.5">
                              <StatusBadge status={w.status} />
                              <span className="font-mono text-[10px] text-[#C4C1E0] flex items-center gap-1">
                                {(wfId ?? '').slice(0, 12)}…
                                <CopyButton text={wfId ?? ''} />
                              </span>
                            </div>
                          </div>
                          <ChevronRight className={cn('w-4 h-4 flex-shrink-0 mt-1 transition-colors', isSelected ? 'text-[#4F46E5]' : 'text-[#C4C1E0] group-hover:text-[#4F46E5]')} />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Features */}
              <div className="bg-white rounded-3xl border-2 border-[#E9E7FF] p-6 shadow-sm">
                <h2 className="font-black text-[#1A1535] mb-5">What Workflow Builder Enables</h2>
                <div className="space-y-4">
                  {FEATURES.map((f) => {
                    const Icon = f.icon;
                    return (
                      <div key={f.title} className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: f.bg }}>
                          <Icon className="w-4 h-4" style={{ color: f.color }} />
                        </div>
                        <div>
                          <div className="text-sm font-black text-[#1A1535]">{f.title}</div>
                          <div className="text-xs font-semibold text-[#9B96C0] leading-relaxed">{f.desc}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* API Reference snippets */}
            <div className="grid lg:grid-cols-2 gap-6">
              <div className="bg-[#1A1535] rounded-3xl p-6">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-black text-white">Trigger a Workflow (API)</h3>
                  <CopyButton text={TRIGGER_SNIPPET} />
                </div>
                <pre className="text-[11px] text-[#A5B4FC] leading-relaxed overflow-x-auto whitespace-pre-wrap">{TRIGGER_SNIPPET}</pre>
              </div>
              <div className="bg-[#1A1535] rounded-3xl p-6">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-black text-white">Monitor Instance State</h3>
                  <CopyButton text={MONITOR_SNIPPET} />
                </div>
                <pre className="text-[11px] text-[#A5B4FC] leading-relaxed overflow-x-auto whitespace-pre-wrap">{MONITOR_SNIPPET}</pre>
              </div>
            </div>
          </div>
        )}

        {/* TRIGGER TAB */}
        {activeTab === 'trigger' && (
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-3xl border-2 border-[#E9E7FF] p-6 shadow-sm space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-black text-[#1A1535]">Trigger a Workflow Instance</h2>
                {!selectedWorkflow && (
                  <button
                    onClick={() => setActiveTab('workflows')}
                    className="text-xs font-bold text-[#4F46E5] hover:underline"
                  >
                    ← Pick a workflow first
                  </button>
                )}
              </div>

              {!selectedWorkflow ? (
                <div className="text-center py-12 text-[#9B96C0]">
                  <Play className="w-10 h-10 mx-auto mb-3 opacity-30" />
                  <p className="text-sm font-bold">Select a workflow from the Workflows tab</p>
                </div>
              ) : (
                <>
                  {/* Selected workflow info */}
                  <div className="p-4 rounded-2xl bg-[#EEF2FF] border-2 border-[#C7D2FE]">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="text-xs font-black text-[#4F46E5] uppercase tracking-widest mb-1">Selected Workflow</div>
                        <div className="font-black text-[#1A1535]">{selectedWorkflow.name ?? selectedWorkflow.workflowName}</div>
                        {selectedWorkflow.description && (
                          <div className="text-xs text-[#9B96C0] mt-0.5">{selectedWorkflow.description}</div>
                        )}
                      </div>
                      <StatusBadge status={selectedWorkflow.status} />
                    </div>
                  </div>

                  {reqLoading && (
                    <div className="flex items-center gap-2 text-sm text-[#9B96C0]">
                      <RefreshCw className="w-4 h-4 animate-spin" /> Loading trigger requirements…
                    </div>
                  )}

                  {/* Instance Name */}
                  <div>
                    <label className="block text-xs font-black text-[#5B5680] uppercase tracking-widest mb-2">
                      Instance Name <span className="text-[#EF4444]">*</span>
                    </label>
                    <input
                      type="text"
                      value={instanceName}
                      onChange={(e) => setInstanceName(e.target.value)}
                      placeholder="e.g. Q4 MSA - Acme Corp"
                      className="w-full border-2 border-[#E9E7FF] rounded-2xl px-4 py-3 text-sm font-bold text-[#1A1535] placeholder:font-semibold placeholder:text-[#C4C1E0] focus:outline-none focus:border-[#4F46E5] bg-[#F8F7FF] transition-all"
                    />
                  </div>

                  {/* Participants */}
                  {Object.keys(participants).length > 0 && (
                    <div>
                      <label className="block text-xs font-black text-[#5B5680] uppercase tracking-widest mb-3">
                        Participants
                      </label>
                      <div className="space-y-3">
                        {Object.entries(participants).map(([role, val]) => (
                          <div key={role} className="p-4 rounded-2xl border-2 border-[#E9E7FF] bg-[#F8F7FF]">
                            <div className="text-xs font-black text-[#7C3AED] mb-2 flex items-center gap-1.5">
                              <Users className="w-3.5 h-3.5" /> {role}
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <input
                                type="text"
                                placeholder="Full Name"
                                value={val.name}
                                onChange={(e) => setParticipants((p) => ({ ...p, [role]: { ...p[role], name: e.target.value } }))}
                                className="border-2 border-[#E9E7FF] rounded-xl px-3 py-2 text-xs font-bold text-[#1A1535] placeholder:text-[#C4C1E0] focus:outline-none focus:border-[#7C3AED] bg-white transition-all"
                              />
                              <input
                                type="email"
                                placeholder="email@example.com"
                                value={val.email}
                                onChange={(e) => setParticipants((p) => ({ ...p, [role]: { ...p[role], email: e.target.value } }))}
                                className="border-2 border-[#E9E7FF] rounded-xl px-3 py-2 text-xs font-bold text-[#1A1535] placeholder:text-[#C4C1E0] focus:outline-none focus:border-[#7C3AED] bg-white transition-all"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Custom Fields */}
                  {Object.keys(customFields).length > 0 && (
                    <div>
                      <label className="block text-xs font-black text-[#5B5680] uppercase tracking-widest mb-3">
                        Custom Fields
                      </label>
                      <div className="space-y-2">
                        {Object.entries(customFields).map(([field]) => (
                          <div key={field} className="flex items-center gap-2">
                            <span className="text-xs font-black text-[#5B5680] w-32 shrink-0">{field}</span>
                            <input
                              type="text"
                              value={customFields[field]}
                              onChange={(e) => setCustomFields((c) => ({ ...c, [field]: e.target.value }))}
                              className="flex-1 border-2 border-[#E9E7FF] rounded-xl px-3 py-2 text-xs font-bold text-[#1A1535] focus:outline-none focus:border-[#4F46E5] bg-[#F8F7FF] transition-all"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Add custom field manually */}
                  <AddCustomFieldRow
                    onAdd={(key, val) => setCustomFields((c) => ({ ...c, [key]: val }))}
                    onRemove={(key) => setCustomFields((c) => { const n = { ...c }; delete n[key]; return n; })}
                    existing={Object.keys(customFields)}
                  />

                  {triggerError && (
                    <div className="flex items-start gap-2 p-3 rounded-2xl bg-[#FEF2F2] border border-[#FEE2E2] text-[#EF4444] text-xs font-semibold">
                      <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                      {triggerError}
                    </div>
                  )}

                  <button
                    onClick={triggerWorkflow}
                    disabled={triggering || !instanceName.trim()}
                    className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl text-sm font-black text-white bg-gradient-to-r from-[#4F46E5] to-[#7C3AED] hover:shadow-[0_8px_24px_rgba(79,70,229,0.4)] disabled:opacity-50 transition-all"
                  >
                    {triggering ? (
                      <><RefreshCw className="w-4 h-4 animate-spin" /> Triggering…</>
                    ) : (
                      <><Play className="w-4 h-4" /> Trigger Workflow Instance</>
                    )}
                  </button>
                </>
              )}
            </div>

            {/* Right: result / raw payload preview */}
            <div className="space-y-4">
              {triggerResult && (
                <div className="bg-[#ECFDF5] rounded-3xl border-2 border-[#A7F3D0] p-6">
                  <div className="flex items-center gap-2 mb-3">
                    <CheckCircle2 className="w-5 h-5 text-[#10B981]" />
                    <h3 className="font-black text-[#065F46]">Workflow Triggered!</h3>
                  </div>
                  <div className="space-y-1.5 text-xs font-semibold text-[#065F46]">
                    {(triggerResult.instanceId ?? triggerResult.id) && (
                      <div className="flex items-center gap-2">
                        <span className="text-[#34D399]">Instance ID:</span>
                        <span className="font-mono">{triggerResult.instanceId ?? triggerResult.id}</span>
                        <CopyButton text={triggerResult.instanceId ?? triggerResult.id ?? ''} />
                      </div>
                    )}
                    {triggerResult.status && (
                      <div className="flex items-center gap-2">
                        <span className="text-[#34D399]">Status:</span>
                        <StatusBadge status={triggerResult.status} />
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => { setActiveTab('monitor'); fetchInstances(); }}
                    className="mt-4 flex items-center gap-1.5 text-xs font-black text-[#10B981] hover:underline"
                  >
                    <Eye className="w-3.5 h-3.5" /> Monitor this instance
                  </button>
                </div>
              )}

              <div className="bg-[#1A1535] rounded-3xl p-6">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-black text-white">Payload Preview</h3>
                </div>
                <pre className="text-[11px] text-[#A5B4FC] leading-relaxed overflow-x-auto whitespace-pre-wrap">
                  {JSON.stringify(
                    {
                      instanceName: instanceName || 'My Instance',
                      participantValues: participants,
                      customFields: Object.keys(customFields).length > 0 ? customFields : undefined,
                    },
                    null,
                    2
                  )}
                </pre>
              </div>
            </div>
          </div>
        )}

        {/* MONITOR TAB */}
        {activeTab === 'monitor' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="font-black text-[#1A1535]">Workflow Instances</h2>
              <button
                onClick={() => fetchInstances()}
                disabled={instancesLoading || !selectedWorkflow}
                className="flex items-center gap-1.5 text-xs font-black px-4 py-2 rounded-full bg-[#4F46E5] text-white hover:bg-[#4338CA] disabled:opacity-50 transition-all"
              >
                <RefreshCw className={cn('w-3.5 h-3.5', instancesLoading && 'animate-spin')} />
                Refresh
              </button>
            </div>

            {!selectedWorkflow && (
              <div className="text-center py-16 text-[#9B96C0]">
                <Eye className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="text-sm font-bold">Select a workflow first, then trigger or monitor instances</p>
                <button onClick={() => setActiveTab('workflows')} className="mt-3 text-xs font-bold text-[#4F46E5] hover:underline">
                  Go to Workflows →
                </button>
              </div>
            )}

            {selectedWorkflow && instances.length === 0 && !instancesLoading && (
              <div className="text-center py-16 text-[#9B96C0]">
                <Clock className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="text-sm font-bold">No instances found. Trigger a workflow to see it here.</p>
              </div>
            )}

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {instances.map((inst) => {
                const iid = inst.instanceId ?? inst.id;
                return (
                  <div key={iid} className="bg-white rounded-2xl border-2 border-[#E9E7FF] p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-black text-sm text-[#1A1535] leading-tight">
                        {inst.instanceName ?? iid?.slice(0, 16) + '…'}
                      </div>
                      <StatusBadge status={inst.status} />
                    </div>

                    {inst.currentStep && (
                      <div className="p-3 rounded-xl bg-[#F5F3FF] text-xs">
                        <div className="font-black text-[#7C3AED] mb-1">Current Step</div>
                        <div className="font-bold text-[#5B5680]">{inst.currentStep.stepName}</div>
                        {inst.currentStep.assignee && (
                          <div className="text-[#9B96C0] mt-0.5">{inst.currentStep.assignee}</div>
                        )}
                      </div>
                    )}

                    <div className="flex items-center gap-2 text-[10px] font-mono text-[#C4C1E0]">
                      {iid?.slice(0, 20)}…
                      <CopyButton text={iid ?? ''} />
                    </div>

                    <button
                      onClick={() => { setWatchedInstance(inst); refreshInstance(inst); }}
                      className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-black text-[#4F46E5] border-2 border-[#E9E7FF] hover:border-[#4F46E5] hover:bg-[#EEF2FF] transition-all"
                    >
                      <Eye className="w-3.5 h-3.5" /> View Details
                    </button>
                  </div>
                );
              })}
            </div>

            {watchedInstance && (
              <div className="bg-[#1A1535] rounded-3xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-black text-white">Instance Detail</h3>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => refreshInstance(watchedInstance)}
                      className="flex items-center gap-1 text-xs font-bold text-[#A5B4FC] hover:text-white transition-colors"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Refresh
                    </button>
                    <button onClick={() => setWatchedInstance(null)} className="text-[#9B96C0] hover:text-white">
                      <XCircle className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <pre className="text-[11px] text-[#A5B4FC] leading-relaxed overflow-x-auto whitespace-pre-wrap">
                  {JSON.stringify(watchedInstance, null, 2)}
                </pre>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

function AddCustomFieldRow({
  onAdd,
  onRemove,
  existing,
}: {
  onAdd: (key: string, val: string) => void;
  onRemove: (key: string) => void;
  existing: string[];
}) {
  const [key, setKey] = useState('');
  const [val, setVal] = useState('');

  return (
    <div>
      <label className="block text-xs font-black text-[#5B5680] uppercase tracking-widest mb-2">
        Add Custom Field
      </label>
      <div className="flex gap-2">
        <input
          type="text"
          placeholder="Field name"
          value={key}
          onChange={(e) => setKey(e.target.value)}
          className="flex-1 border-2 border-[#E9E7FF] rounded-xl px-3 py-2 text-xs font-bold text-[#1A1535] focus:outline-none focus:border-[#4F46E5] bg-[#F8F7FF]"
        />
        <input
          type="text"
          placeholder="Value"
          value={val}
          onChange={(e) => setVal(e.target.value)}
          className="flex-1 border-2 border-[#E9E7FF] rounded-xl px-3 py-2 text-xs font-bold text-[#1A1535] focus:outline-none focus:border-[#4F46E5] bg-[#F8F7FF]"
        />
        <button
          onClick={() => { if (key.trim()) { onAdd(key.trim(), val); setKey(''); setVal(''); } }}
          className="w-9 h-9 rounded-xl bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center hover:bg-[#4F46E5] hover:text-white transition-all"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>
      {existing.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2">
          {existing.map((k) => (
            <span key={k} className="flex items-center gap-1 text-xs font-bold text-[#5B5680] bg-[#F8F7FF] border border-[#E9E7FF] px-2.5 py-1 rounded-full">
              {k}
              <button onClick={() => onRemove(k)} className="text-[#C4C1E0] hover:text-[#EF4444]">
                <Minus className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
