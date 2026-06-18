'use client';

import { useEffect, useState } from 'react';
import {
  FileText, Workflow, Clock, Users, Search, RefreshCw,
  ExternalLink, Sparkles, ChevronRight, Tag, AlertCircle,
} from 'lucide-react';

interface Template {
  templateId: string;
  name: string;
  pageCount: string;
  lastModified: string;
  lastUsed: string;
  shared: boolean;
  isDocGenTemplate: boolean;
  emailSubject: string;
  owner: string;
  folderName: string;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}

function TemplateBadge({ isDocGen }: { isDocGen: boolean }) {
  if (!isDocGen) return null;
  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold"
      style={{ background: '#FFF7ED', color: '#F97316' }}
    >
      <Sparkles size={10} />
      DocGen
    </span>
  );
}

function TemplateCard({ t, onSelect, selected }: { t: Template; onSelect: () => void; selected: boolean }) {
  return (
    <button
      onClick={onSelect}
      className="w-full text-left rounded-2xl border-2 p-5 transition-all duration-200 hover:shadow-md"
      style={{
        borderColor: selected ? '#4F46E5' : 'var(--border)',
        background: selected ? '#EEF2FF' : 'var(--surface)',
      }}
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div
          className="flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center"
          style={{ background: t.isDocGenTemplate ? '#FFF7ED' : '#EEF2FF' }}
        >
          <FileText size={20} style={{ color: t.isDocGenTemplate ? '#F97316' : '#4F46E5' }} />
        </div>
        <div className="flex items-center gap-2">
          <TemplateBadge isDocGen={t.isDocGenTemplate} />
          {t.shared && (
            <span
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold"
              style={{ background: '#ECFDF5', color: '#10B981' }}
            >
              <Users size={10} />
              Shared
            </span>
          )}
        </div>
      </div>

      <h3 className="font-bold text-base mb-1" style={{ color: 'var(--text-primary)' }}>
        {t.name}
      </h3>

      {t.emailSubject && (
        <p className="text-xs mb-3 truncate" style={{ color: 'var(--text-secondary)' }}>
          {t.emailSubject}
        </p>
      )}

      <div className="flex flex-wrap gap-x-4 gap-y-1">
        <span className="flex items-center gap-1 text-xs" style={{ color: 'var(--text-tertiary)' }}>
          <FileText size={11} />
          {t.pageCount}p
        </span>
        <span className="flex items-center gap-1 text-xs" style={{ color: 'var(--text-tertiary)' }}>
          <Clock size={11} />
          Used {timeAgo(t.lastUsed)}
        </span>
        <span className="flex items-center gap-1 text-xs" style={{ color: 'var(--text-tertiary)' }}>
          <Users size={11} />
          {t.owner}
        </span>
      </div>
    </button>
  );
}

function DetailPanel({ t, onClose }: { t: Template; onClose: () => void }) {
  const docusignUrl = `https://app.docusign.com/templates/details/${t.templateId}`;

  return (
    <div
      className="rounded-2xl border-2 p-6 sticky top-6"
      style={{ borderColor: '#4F46E5', background: 'var(--surface)' }}
    >
      <div className="flex items-center justify-between mb-4">
        <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#4F46E5' }}>
          Selected Template
        </span>
        <button onClick={onClose} className="text-xs underline" style={{ color: 'var(--text-tertiary)' }}>
          clear
        </button>
      </div>

      <div
        className="w-12 h-12 rounded-xl flex items-center justify-center mb-3"
        style={{ background: t.isDocGenTemplate ? '#FFF7ED' : '#EEF2FF' }}
      >
        <FileText size={24} style={{ color: t.isDocGenTemplate ? '#F97316' : '#4F46E5' }} />
      </div>

      <h2 className="font-bold text-lg mb-1" style={{ color: 'var(--text-primary)' }}>{t.name}</h2>
      <div className="flex flex-wrap gap-2 mb-4">
        <TemplateBadge isDocGen={t.isDocGenTemplate} />
        {t.shared && (
          <span
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold"
            style={{ background: '#ECFDF5', color: '#10B981' }}
          >
            <Users size={10} />
            Shared
          </span>
        )}
      </div>

      <div className="space-y-3 mb-5 text-sm" style={{ color: 'var(--text-secondary)' }}>
        <Row label="Owner" value={t.owner} />
        <Row label="Folder" value={t.folderName} />
        <Row label="Pages" value={`${t.pageCount} page${t.pageCount === '1' ? '' : 's'}`} />
        <Row label="Last modified" value={new Date(t.lastModified).toLocaleDateString()} />
        <Row label="Last used" value={timeAgo(t.lastUsed)} />
        {t.emailSubject && <Row label="Email subject" value={t.emailSubject} />}
        <Row label="Template ID" value={t.templateId.slice(0, 8) + '…'} mono />
      </div>

      <a
        href={docusignUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-center gap-2 w-full rounded-xl py-3 font-semibold text-sm transition-opacity hover:opacity-90"
        style={{ background: '#4F46E5', color: '#fff' }}
      >
        Open in DocuSign
        <ExternalLink size={14} />
      </a>

      {t.isDocGenTemplate && (
        <div
          className="mt-3 rounded-xl p-3 text-xs flex items-start gap-2"
          style={{ background: '#FFF7ED', color: '#C2410C' }}
        >
          <Sparkles size={14} className="flex-shrink-0 mt-0.5" />
          <span>This is a <strong>DocGen template</strong> — it supports dynamic field population from data sources.</span>
        </div>
      )}
    </div>
  );
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between gap-2">
      <span className="shrink-0 font-medium" style={{ color: 'var(--text-tertiary)' }}>{label}</span>
      <span
        className={`text-right truncate ${mono ? 'font-mono text-xs' : ''}`}
        style={{ color: 'var(--text-primary)' }}
      >
        {value}
      </span>
    </div>
  );
}

export default function MaestroPage() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [source, setSource] = useState<'live' | 'fallback' | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Template | null>(null);
  const [filterDocGen, setFilterDocGen] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch('/api/docusign/templates');
      const data = await res.json();
      setTemplates(data.templates ?? []);
      setSource(data.source);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const filtered = templates.filter(t => {
    const matchSearch = t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.emailSubject.toLowerCase().includes(search.toLowerCase());
    const matchDocGen = filterDocGen ? t.isDocGenTemplate : true;
    return matchSearch && matchDocGen;
  });

  const docGenCount = templates.filter(t => t.isDocGenTemplate).length;

  return (
    <div className="min-h-screen" style={{ background: 'var(--background)' }}>
      {/* Header */}
      <div
        className="border-b px-6 py-5"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ background: '#EEF2FF' }}
            >
              <Workflow size={22} style={{ color: '#4F46E5' }} />
            </div>
            <div>
              <h1 className="font-black text-xl" style={{ color: 'var(--text-primary)' }}>
                Maestro
              </h1>
              <p className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
                DocuSign template library
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {source === 'fallback' && (
              <div
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs"
                style={{ background: '#FFF7ED', color: '#C2410C' }}
              >
                <AlertCircle size={12} />
                Cached — add DOCUSIGN_ACCESS_TOKEN to go live
              </div>
            )}
            {source === 'live' && (
              <div
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold"
                style={{ background: '#ECFDF5', color: '#10B981' }}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                Live
              </div>
            )}
            <button
              onClick={load}
              disabled={loading}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition-opacity hover:opacity-80 disabled:opacity-40"
              style={{ background: '#EEF2FF', color: '#4F46E5' }}
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              Refresh
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-8">
        {/* Stats row */}
        <div className="flex flex-wrap gap-4 mb-6">
          <StatChip label="Total templates" value={templates.length} icon={<FileText size={14} />} color="#4F46E5" bg="#EEF2FF" />
          <StatChip label="DocGen templates" value={docGenCount} icon={<Sparkles size={14} />} color="#F97316" bg="#FFF7ED" />
          <StatChip label="Shared" value={templates.filter(t => t.shared).length} icon={<Users size={14} />} color="#10B981" bg="#ECFDF5" />
        </div>

        {/* Search + filter row */}
        <div className="flex flex-wrap gap-3 mb-6">
          <div
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border flex-1 min-w-48"
            style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
          >
            <Search size={16} style={{ color: 'var(--text-tertiary)' }} />
            <input
              type="text"
              placeholder="Search templates…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="flex-1 bg-transparent outline-none text-sm"
              style={{ color: 'var(--text-primary)' }}
            />
          </div>

          <button
            onClick={() => setFilterDocGen(v => !v)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-all"
            style={{
              background: filterDocGen ? '#FFF7ED' : 'var(--surface)',
              borderColor: filterDocGen ? '#F97316' : 'var(--border)',
              color: filterDocGen ? '#F97316' : 'var(--text-secondary)',
            }}
          >
            <Tag size={14} />
            DocGen only
          </button>
        </div>

        {/* Content */}
        <div className="flex gap-6 items-start">
          {/* Template grid */}
          <div className={`flex-1 ${selected ? 'lg:max-w-none' : ''}`}>
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {[...Array(5)].map((_, i) => (
                  <div
                    key={i}
                    className="rounded-2xl border-2 p-5 animate-pulse h-40"
                    style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}
                  />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-20">
                <Search size={40} className="mx-auto mb-3 opacity-30" />
                <p style={{ color: 'var(--text-tertiary)' }}>No templates match your search.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {filtered.map(t => (
                  <TemplateCard
                    key={t.templateId}
                    t={t}
                    selected={selected?.templateId === t.templateId}
                    onSelect={() => setSelected(prev => prev?.templateId === t.templateId ? null : t)}
                  />
                ))}
              </div>
            )}

            {/* Results count */}
            {!loading && (
              <p className="mt-4 text-xs" style={{ color: 'var(--text-tertiary)' }}>
                {filtered.length} of {templates.length} templates
                {search && ` matching "${search}"`}
                <ChevronRight size={12} className="inline mx-1 opacity-50" />
                Fontara account
              </p>
            )}
          </div>

          {/* Detail panel */}
          {selected && (
            <div className="w-80 flex-shrink-0">
              <DetailPanel t={selected} onClose={() => setSelected(null)} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatChip({
  label, value, icon, color, bg,
}: {
  label: string; value: number; icon: React.ReactNode; color: string; bg: string;
}) {
  return (
    <div
      className="flex items-center gap-3 px-4 py-3 rounded-2xl border"
      style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
    >
      <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: bg, color }}>
        {icon}
      </div>
      <div>
        <p className="text-lg font-black leading-none" style={{ color }}>{value}</p>
        <p className="text-xs mt-0.5" style={{ color: 'var(--text-tertiary)' }}>{label}</p>
      </div>
    </div>
  );
}
