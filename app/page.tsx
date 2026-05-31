'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Workflow, ArrowRight, Sparkles, CheckCircle2, Clock, Users,
  Building2, ChevronDown, Rocket, Star, Zap, Play, FileText,
  GitMerge, PenLine, Shield, RefreshCw, AlertCircle,
} from 'lucide-react';
import { useStore } from '@/lib/store';
import { cn } from '@/lib/utils';

/* ── Agency setup ─────────────────────────────────────────────────────────── */

const AGENCY_TYPES = [
  { id: 'city',    emoji: '🏙️', label: 'City' },
  { id: 'county',  emoji: '🏛️', label: 'County' },
  { id: 'state',   emoji: '🗺️', label: 'State Agency' },
  { id: 'school',  emoji: '🎓', label: 'School District' },
  { id: 'transit', emoji: '🚌', label: 'Transit' },
  { id: 'other',   emoji: '🏢', label: 'Other' },
];

/* ── Maestro workflow templates ───────────────────────────────────────────── */

const WORKFLOW_TEMPLATES = [
  {
    id: 'contract-solicitation',
    emoji: '🏗️',
    title: 'Contract Solicitation',
    subtitle: 'RFP · RFQ · IFB',
    description: 'Launch a full solicitation workflow — from need identification through vendor selection, approval routing, and executed award.',
    color: '#6366F1',
    bg: '#EEF2FF',
    gradient: 'from-[#6366F1] to-[#8B5CF6]',
    timeEstimate: '~45 min',
    category: 'Procurement',
    prefills: ['Agency name', 'Contract type', 'Approver chain', 'Threshold limits'],
    fields: [
      { label: 'Project / Contract Title', placeholder: 'e.g. IT Infrastructure Upgrade 2026', type: 'text' },
      { label: 'Estimated Value ($)', placeholder: 'e.g. 250,000', type: 'text' },
      { label: 'Department', placeholder: 'e.g. Public Works', type: 'text' },
      { label: 'Target Award Date', placeholder: 'e.g. Aug 15, 2026', type: 'text' },
    ],
  },
  {
    id: 'vendor-contract-review',
    emoji: '🔍',
    title: 'Vendor Contract Review',
    subtitle: 'Redlines · Risk · Negotiation',
    description: 'Route incoming vendor paper through legal review, risk scoring, redlining, and multi-level approval before execution.',
    color: '#EC4899',
    bg: '#FDF2F8',
    gradient: 'from-[#EC4899] to-[#F472B6]',
    timeEstimate: '~30 min',
    category: 'Legal Review',
    prefills: ['Agency name', 'Legal contacts', 'Risk thresholds', 'Signature authority'],
    fields: [
      { label: 'Vendor Name', placeholder: 'e.g. Acme Solutions Inc.', type: 'text' },
      { label: 'Contract Type', placeholder: 'e.g. Software License, Services Agreement', type: 'text' },
      { label: 'Contract Value ($)', placeholder: 'e.g. 75,000', type: 'text' },
      { label: 'Assigned Attorney', placeholder: 'e.g. Maria Reyes', type: 'text' },
    ],
  },
  {
    id: 'internal-approval',
    emoji: '✅',
    title: 'Internal Approval Chain',
    subtitle: 'Drafting · Review · Sign-off',
    description: 'Author an agreement from a pre-approved template, route through the full internal chain, collect e-signatures, and store automatically.',
    color: '#10B981',
    bg: '#ECFDF5',
    gradient: 'from-[#10B981] to-[#34D399]',
    timeEstimate: '~20 min',
    category: 'Approvals',
    prefills: ['Agency name', 'Template library', 'Approval hierarchy', 'Storage location'],
    fields: [
      { label: 'Agreement Type', placeholder: 'e.g. MOU, IGA, Service Agreement', type: 'text' },
      { label: 'Counterparty / Recipient', placeholder: 'e.g. City of Denver', type: 'text' },
      { label: 'Initiating Department', placeholder: 'e.g. Finance', type: 'text' },
      { label: 'Required By Date', placeholder: 'e.g. June 30, 2026', type: 'text' },
    ],
  },
  {
    id: 'grant-agreement',
    emoji: '💰',
    title: 'Grant Agreement Processing',
    subtitle: 'Federal · State · Sub-recipient',
    description: 'Manage grant award documents through compliance review, sub-recipient routing, approvals, and obligation tracking end-to-end.',
    color: '#F59E0B',
    bg: '#FFFBEB',
    gradient: 'from-[#F59E0B] to-[#FBBF24]',
    timeEstimate: '~35 min',
    category: 'Grants',
    prefills: ['Agency name', 'Federal award IDs', 'Compliance checklist', 'Sub-recipient list'],
    fields: [
      { label: 'Grant Program Name', placeholder: 'e.g. FEMA BRIC 2026', type: 'text' },
      { label: 'Award Amount ($)', placeholder: 'e.g. 1,200,000', type: 'text' },
      { label: 'Grantor Agency', placeholder: 'e.g. FEMA, HUD, DOT', type: 'text' },
      { label: 'Grant Manager', placeholder: 'e.g. Tom Nguyen', type: 'text' },
    ],
  },
  {
    id: 'permit-license',
    emoji: '📋',
    title: 'Permit & License Workflow',
    subtitle: 'Applications · Inspections · Issuance',
    description: 'Digitize permit applications — auto-route for departmental review, schedule inspections, collect approval signatures, and issue digitally.',
    color: '#0EA5E9',
    bg: '#F0F9FF',
    gradient: 'from-[#0EA5E9] to-[#38BDF8]',
    timeEstimate: '~25 min',
    category: 'Permitting',
    prefills: ['Agency name', 'Permit types', 'Inspector roster', 'Fee schedule'],
    fields: [
      { label: 'Permit Type', placeholder: 'e.g. Building, Business License, Environmental', type: 'text' },
      { label: 'Applicant / Business Name', placeholder: 'e.g. Sunrise Construction LLC', type: 'text' },
      { label: 'Project Address', placeholder: 'e.g. 123 Main St, Austin TX', type: 'text' },
      { label: 'Assigned Inspector', placeholder: 'e.g. Dana Kim', type: 'text' },
    ],
  },
  {
    id: 'policy-signoff',
    emoji: '📜',
    title: 'Policy & Procedure Sign-off',
    subtitle: 'Acknowledgment · Compliance · Records',
    description: 'Distribute updated policies to all required staff, track acknowledgment signatures, send auto-reminders, and archive for compliance.',
    color: '#8B5CF6',
    bg: '#F5F3FF',
    gradient: 'from-[#8B5CF6] to-[#A78BFA]',
    timeEstimate: '~15 min',
    category: 'Compliance',
    prefills: ['Agency name', 'Employee directory', 'Deadline rules', 'Compliance officer'],
    fields: [
      { label: 'Policy / Document Title', placeholder: 'e.g. Updated IT Acceptable Use Policy', type: 'text' },
      { label: 'Affected Department(s)', placeholder: 'e.g. All Staff, IT Only, Finance', type: 'text' },
      { label: 'Compliance Deadline', placeholder: 'e.g. 30 days from distribution', type: 'text' },
      { label: 'Compliance Officer', placeholder: 'e.g. Rachel Torres', type: 'text' },
    ],
  },
];

/* ── Category color map ───────────────────────────────────────────────────── */

const CATEGORY_COLORS: Record<string, string> = {
  Procurement: '#6366F1',
  'Legal Review': '#EC4899',
  Approvals: '#10B981',
  Grants: '#F59E0B',
  Permitting: '#0EA5E9',
  Compliance: '#8B5CF6',
};

/* ── Component ────────────────────────────────────────────────────────────── */

export default function MaestroPortal() {
  const router = useRouter();
  const { session, setAgencyProfile } = useStore();

  const [agencyName, setAgencyName] = useState(session.agencyProfile.agencyName || '');
  const [agencyType, setAgencyType] = useState(session.agencyProfile.agencyType || '');
  const [contactName, setContactName] = useState(session.agencyProfile.contactName || '');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('');
  const [activeTemplate, setActiveTemplate] = useState<string | null>(null);
  const [templateValues, setTemplateValues] = useState<Record<string, Record<string, string>>>({});
  const [launched, setLaunched] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>('All');

  const profileFilled = agencyName.trim().length > 0;
  const categories = ['All', ...Array.from(new Set(WORKFLOW_TEMPLATES.map((t) => t.category)))];

  const filteredTemplates =
    filter === 'All' ? WORKFLOW_TEMPLATES : WORKFLOW_TEMPLATES.filter((t) => t.category === filter);

  function saveProfile() {
    setAgencyProfile({ agencyName, agencyType, contactName });
  }

  function getFieldValue(templateId: string, fieldLabel: string, placeholder: string) {
    return templateValues[templateId]?.[fieldLabel] ?? '';
  }

  function setFieldValue(templateId: string, fieldLabel: string, value: string) {
    setTemplateValues((prev) => ({
      ...prev,
      [templateId]: { ...(prev[templateId] ?? {}), [fieldLabel]: value },
    }));
  }

  function handleLaunch(templateId: string) {
    saveProfile();
    setLaunched(templateId);
    setTimeout(() => {
      setLaunched(null);
      setActiveTemplate(null);
    }, 2000);
  }

  const agencyTypeObj = AGENCY_TYPES.find((a) => a.id === agencyType);

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(160deg, #F0EFFE 0%, #FDF4FF 40%, #EFF9FF 100%)' }}>

      {/* ── Nav ── */}
      <header className="sticky top-0 z-50 bg-white/70 backdrop-blur-xl border-b-2 border-purple-100">
        <div className="max-w-7xl mx-auto px-5 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#6366F1] to-[#EC4899] flex items-center justify-center shadow-lg shadow-indigo-200">
              <Workflow className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-black text-[#1A1535] tracking-tight">Maestro</span>
              <span className="ml-1.5 font-black text-transparent bg-clip-text bg-gradient-to-r from-[#6366F1] to-[#EC4899]">Portal</span>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            {profileFilled && (
              <div className="hidden sm:flex items-center gap-2 bg-emerald-50 border-2 border-emerald-200 px-3.5 py-1.5 rounded-full animate-fade-in">
                <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
                <span className="text-xs font-black text-emerald-700">
                  {agencyTypeObj?.emoji} {agencyName}
                </span>
              </div>
            )}
            <span className="text-xs font-black text-[#6366F1] bg-indigo-50 border-2 border-indigo-200 px-3.5 py-1.5 rounded-full">
              ⚡ DocuSign Maestro
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-5 pb-24">

        {/* ── Hero ── */}
        <section className="pt-14 pb-10 text-center animate-slide-up">
          <div className="inline-flex items-center gap-2 bg-white border-2 border-indigo-100 text-[#6366F1] text-xs font-black px-4 py-2 rounded-full mb-6 shadow-sm">
            <Rocket className="w-3.5 h-3.5" />
            Public Sector Workflow Launcher
          </div>
          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black tracking-tight leading-[1.05] mb-5">
            <span className="text-[#1A1535]">Launch workflows</span>
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#6366F1] via-[#A855F7] to-[#EC4899]">
              in seconds. ✨
            </span>
          </h1>
          <p className="text-lg font-semibold text-[#5B5680] max-w-2xl mx-auto leading-relaxed">
            Pick a template, confirm the pre-filled details, and your Maestro workflow is live —
            no setup, no starting from scratch, no waiting.
          </p>
        </section>

        {/* ── Setup Card ── */}
        <section className="mb-12 animate-bounce-in" style={{ animationDelay: '80ms' }}>
          <div className="bg-white rounded-[2rem] border-2 border-purple-100 shadow-xl shadow-purple-100/60 overflow-hidden">
            {/* Card header strip */}
            <div className="h-2 w-full bg-gradient-to-r from-[#6366F1] via-[#A855F7] to-[#EC4899]" />
            <div className="p-7 sm:p-9">
              <div className="flex items-center gap-4 mb-8">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#6366F1] to-[#A855F7] flex items-center justify-center shadow-lg shadow-indigo-200 flex-shrink-0">
                  <Building2 className="w-7 h-7 text-white" />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-[#1A1535]">
                    👋 Let&apos;s set up your session
                  </h2>
                  <p className="text-sm font-semibold text-[#5B5680] mt-0.5">
                    This info pre-fills every workflow template below — enter it once, use everywhere.
                  </p>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {/* Agency Name */}
                <div className="lg:col-span-2">
                  <label className="block text-xs font-black text-[#5B5680] uppercase tracking-widest mb-2.5">
                    🏛️ Agency Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. City of Austin, Travis County, CDOT…"
                    value={agencyName}
                    onChange={(e) => setAgencyName(e.target.value)}
                    className="w-full border-2 border-purple-100 rounded-2xl px-5 py-3.5 text-sm font-bold text-[#1A1535] placeholder:font-semibold placeholder:text-[#C4BFDF] focus:outline-none focus:border-[#6366F1] focus:shadow-[0_0_0_4px_rgba(99,102,241,0.12)] transition-all bg-[#FAFAFF]"
                  />
                </div>

                {/* Your Name */}
                <div>
                  <label className="block text-xs font-black text-[#5B5680] uppercase tracking-widest mb-2.5">
                    👤 Your Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Sarah Chen"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    className="w-full border-2 border-purple-100 rounded-2xl px-5 py-3.5 text-sm font-bold text-[#1A1535] placeholder:font-semibold placeholder:text-[#C4BFDF] focus:outline-none focus:border-[#6366F1] focus:shadow-[0_0_0_4px_rgba(99,102,241,0.12)] transition-all bg-[#FAFAFF]"
                  />
                </div>

                {/* Email */}
                <div>
                  <label className="block text-xs font-black text-[#5B5680] uppercase tracking-widest mb-2.5">
                    📧 Email
                  </label>
                  <input
                    type="email"
                    placeholder="you@agency.gov"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full border-2 border-purple-100 rounded-2xl px-5 py-3.5 text-sm font-bold text-[#1A1535] placeholder:font-semibold placeholder:text-[#C4BFDF] focus:outline-none focus:border-[#6366F1] focus:shadow-[0_0_0_4px_rgba(99,102,241,0.12)] transition-all bg-[#FAFAFF]"
                  />
                </div>

                {/* Role */}
                <div>
                  <label className="block text-xs font-black text-[#5B5680] uppercase tracking-widest mb-2.5">
                    🎯 Your Role
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Procurement Director"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full border-2 border-purple-100 rounded-2xl px-5 py-3.5 text-sm font-bold text-[#1A1535] placeholder:font-semibold placeholder:text-[#C4BFDF] focus:outline-none focus:border-[#6366F1] focus:shadow-[0_0_0_4px_rgba(99,102,241,0.12)] transition-all bg-[#FAFAFF]"
                  />
                </div>

                {/* Agency Type */}
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className="block text-xs font-black text-[#5B5680] uppercase tracking-widest mb-2.5">
                    🗂️ Agency Type
                  </label>
                  <div className="flex flex-wrap gap-2.5">
                    {AGENCY_TYPES.map((type) => (
                      <button
                        key={type.id}
                        onClick={() => setAgencyType(agencyType === type.id ? '' : type.id)}
                        className={cn(
                          'px-5 py-2.5 rounded-full text-sm font-bold border-2 transition-all duration-150 select-none',
                          agencyType === type.id
                            ? 'bg-[#6366F1] border-[#6366F1] text-white shadow-lg shadow-indigo-200 scale-105'
                            : 'bg-white border-purple-100 text-[#5B5680] hover:border-[#6366F1] hover:text-[#6366F1] hover:scale-105'
                        )}
                      >
                        {type.emoji} {type.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Pre-fill status */}
              {profileFilled && (
                <div className="mt-6 flex items-center gap-3 p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-200 animate-slide-up">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                  <p className="text-sm font-bold text-emerald-700">
                    ✨ All {WORKFLOW_TEMPLATES.length} templates are pre-filled with <strong>{agencyName}</strong>&apos;s info and ready to launch!
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ── Template Gallery ── */}
        <section>
          {/* Section header + filter */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-7">
            <div>
              <h2 className="text-2xl font-black text-[#1A1535]">
                🚀 Workflow Templates
              </h2>
              <p className="text-sm font-semibold text-[#5B5680] mt-1">
                {profileFilled
                  ? `Pre-filled for ${agencyName} · Pick one to review and launch`
                  : 'Fill in your agency info above to pre-fill these templates'}
              </p>
            </div>
            <div className="sm:ml-auto flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setFilter(cat)}
                  className={cn(
                    'px-4 py-2 rounded-full text-xs font-black border-2 transition-all',
                    filter === cat
                      ? 'text-white shadow-md'
                      : 'bg-white border-purple-100 text-[#5B5680] hover:border-[#6366F1] hover:text-[#6366F1]'
                  )}
                  style={
                    filter === cat
                      ? {
                          background: cat === 'All'
                            ? 'linear-gradient(135deg,#6366F1,#A855F7)'
                            : CATEGORY_COLORS[cat] ?? '#6366F1',
                          borderColor: 'transparent',
                        }
                      : undefined
                  }
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Cards grid */}
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredTemplates.map((tpl, i) => {
              const isOpen = activeTemplate === tpl.id;
              const isLaunching = launched === tpl.id;
              const catColor = CATEGORY_COLORS[tpl.category] ?? '#6366F1';

              return (
                <div
                  key={tpl.id}
                  className={cn(
                    'group bg-white rounded-[1.75rem] border-2 overflow-hidden transition-all duration-300 animate-bounce-in',
                    isOpen
                      ? 'border-transparent shadow-2xl scale-[1.01]'
                      : 'border-purple-100 hover:border-transparent hover:shadow-xl hover:scale-[1.01]'
                  )}
                  style={{
                    animationDelay: `${i * 60}ms`,
                    ...(isOpen ? { boxShadow: `0 20px 60px ${tpl.color}30` } : {}),
                  }}
                >
                  {/* Color top strip */}
                  <div className={cn('h-2 w-full bg-gradient-to-r', tpl.gradient)} />

                  <div className="p-6">
                    {/* Card header */}
                    <div className="flex items-start gap-4 mb-4">
                      <div
                        className={cn('w-16 h-16 rounded-2xl flex items-center justify-center text-3xl flex-shrink-0 shadow-lg bg-gradient-to-br', tpl.gradient)}
                      >
                        {tpl.emoji}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <span
                            className="text-[10px] font-black px-2.5 py-1 rounded-full"
                            style={{ backgroundColor: `${catColor}18`, color: catColor }}
                          >
                            {tpl.category}
                          </span>
                          <span className="text-[10px] font-bold text-[#9B96C0] flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {tpl.timeEstimate}
                          </span>
                        </div>
                        <h3 className="font-black text-lg text-[#1A1535] leading-tight">{tpl.title}</h3>
                        <p className="text-xs font-bold mt-0.5" style={{ color: tpl.color }}>
                          {tpl.subtitle}
                        </p>
                      </div>
                    </div>

                    <p className="text-sm font-semibold text-[#5B5680] leading-relaxed mb-4">
                      {tpl.description}
                    </p>

                    {/* Pre-fill chips */}
                    <div className="mb-5">
                      <p className="text-[10px] font-black text-[#9B96C0] uppercase tracking-widest mb-2">
                        ✨ Pre-filled for you
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {tpl.prefills.map((pf) => (
                          <span
                            key={pf}
                            className="text-[10px] font-bold px-2.5 py-1 rounded-full border"
                            style={{ backgroundColor: `${tpl.color}0D`, color: tpl.color, borderColor: `${tpl.color}30` }}
                          >
                            {pf}
                          </span>
                        ))}
                        {profileFilled && (
                          <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center gap-1">
                            <CheckCircle2 className="w-2.5 h-2.5" />
                            {agencyName} ✓
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Expand / collapse button */}
                    <button
                      onClick={() => setActiveTemplate(isOpen ? null : tpl.id)}
                      className={cn(
                        'w-full flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-black transition-all duration-200',
                        isOpen
                          ? 'bg-gray-50 text-[#5B5680] border-2 border-gray-100'
                          : 'text-white shadow-lg hover:shadow-xl hover:scale-[1.02] active:scale-[0.98]'
                      )}
                      style={
                        !isOpen
                          ? { background: `linear-gradient(135deg, ${tpl.color}, ${tpl.color}cc)` }
                          : undefined
                      }
                    >
                      {isOpen ? (
                        <>
                          <ChevronDown className="w-4 h-4 rotate-180 transition-transform" />
                          Collapse
                        </>
                      ) : (
                        <>
                          <Play className="w-4 h-4 fill-white" />
                          Review &amp; Launch
                        </>
                      )}
                    </button>

                    {/* Expanded form */}
                    {isOpen && (
                      <div className="mt-5 animate-slide-up">
                        <div
                          className="rounded-2xl p-5 mb-4 border-2"
                          style={{ backgroundColor: tpl.bg, borderColor: `${tpl.color}30` }}
                        >
                          <p className="text-xs font-black mb-4 flex items-center gap-2" style={{ color: tpl.color }}>
                            <FileText className="w-3.5 h-3.5" />
                            Fill in the details — everything else is already set up!
                          </p>
                          <div className="space-y-3.5">
                            {tpl.fields.map((field) => (
                              <div key={field.label}>
                                <label className="block text-[10px] font-black text-[#5B5680] uppercase tracking-widest mb-1.5">
                                  {field.label}
                                </label>
                                <input
                                  type={field.type}
                                  placeholder={
                                    field.label.toLowerCase().includes('agency') && profileFilled
                                      ? agencyName
                                      : field.placeholder
                                  }
                                  value={getFieldValue(tpl.id, field.label, field.placeholder)}
                                  onChange={(e) => setFieldValue(tpl.id, field.label, e.target.value)}
                                  className="w-full bg-white border-2 rounded-xl px-4 py-2.5 text-sm font-bold text-[#1A1535] placeholder:font-semibold placeholder:text-[#C4BFDF] focus:outline-none transition-all"
                                  style={{
                                    borderColor: `${tpl.color}40`,
                                  }}
                                  onFocus={(e) => { e.target.style.borderColor = tpl.color; e.target.style.boxShadow = `0 0 0 3px ${tpl.color}18`; }}
                                  onBlur={(e) => { e.target.style.borderColor = `${tpl.color}40`; e.target.style.boxShadow = 'none'; }}
                                />
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Agency context preview */}
                        {profileFilled && (
                          <div className="flex flex-wrap gap-2 mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                            <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest w-full mb-1">
                              Pre-filled from your setup ✓
                            </span>
                            <span className="text-xs font-bold bg-white text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full">
                              🏛️ {agencyName}
                            </span>
                            {agencyTypeObj && (
                              <span className="text-xs font-bold bg-white text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full">
                                {agencyTypeObj.emoji} {agencyTypeObj.label}
                              </span>
                            )}
                            {contactName && (
                              <span className="text-xs font-bold bg-white text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full">
                                👤 {contactName}
                              </span>
                            )}
                            {email && (
                              <span className="text-xs font-bold bg-white text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full">
                                📧 {email}
                              </span>
                            )}
                          </div>
                        )}

                        {/* Launch button */}
                        <button
                          onClick={() => handleLaunch(tpl.id)}
                          disabled={isLaunching}
                          className={cn(
                            'w-full py-4 rounded-2xl text-base font-black flex items-center justify-center gap-2.5 transition-all duration-300 shadow-xl',
                            isLaunching
                              ? 'bg-emerald-500 text-white scale-[0.98]'
                              : 'text-white hover:scale-[1.02] active:scale-[0.98] hover:shadow-2xl'
                          )}
                          style={
                            !isLaunching
                              ? { background: `linear-gradient(135deg, ${tpl.color}, ${tpl.color}99)`, boxShadow: `0 8px 32px ${tpl.color}40` }
                              : undefined
                          }
                        >
                          {isLaunching ? (
                            <>
                              <CheckCircle2 className="w-5 h-5 animate-pop" />
                              Workflow Launched! 🎉
                            </>
                          ) : (
                            <>
                              <Zap className="w-5 h-5" />
                              Launch {tpl.title} Workflow
                              <ArrowRight className="w-5 h-5" />
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ── Stats strip ── */}
        <section className="mt-16 mb-4">
          <div className="rounded-[2rem] overflow-hidden bg-gradient-to-r from-[#6366F1] via-[#A855F7] to-[#EC4899] p-8 sm:p-12 text-white">
            <div className="flex flex-col sm:flex-row sm:items-center gap-8">
              <div className="flex-1">
                <p className="text-white/60 text-xs font-black uppercase tracking-widest mb-2">Why Maestro?</p>
                <h3 className="text-2xl sm:text-3xl font-black leading-snug">
                  Government workflows that
                  <br />
                  <span className="text-white/75">used to take weeks — now take minutes.</span>
                </h3>
              </div>
              <div className="flex gap-8 sm:gap-14 flex-shrink-0">
                {[
                  { stat: '80%', label: 'faster processing', emoji: '⚡' },
                  { stat: '70%', label: 'less manual work', emoji: '🤖' },
                  { stat: '36%', label: 'efficiency gain', emoji: '📈' },
                ].map((s) => (
                  <div key={s.stat} className="text-center">
                    <div className="text-3xl mb-2">{s.emoji}</div>
                    <div className="text-3xl font-black">{s.stat}</div>
                    <div className="text-xs font-bold text-white/60 mt-1 max-w-[80px] leading-tight">{s.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

      </main>

      {/* ── Footer ── */}
      <footer className="border-t-2 border-purple-100 bg-white py-6">
        <div className="max-w-7xl mx-auto px-5 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-[#6366F1] to-[#EC4899] flex items-center justify-center">
              <Workflow className="w-3.5 h-3.5 text-white" />
            </div>
            <p className="text-xs font-bold text-[#9B96C0]">DocuSign Maestro · Public Sector Portal · State &amp; Local Government</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-[#9B96C0] bg-[#F8F7FF] px-3 py-1.5 rounded-full border-2 border-[#E9E7FF]">
              For SC use only
            </span>
          </div>
        </div>
      </footer>

    </div>
  );
}
