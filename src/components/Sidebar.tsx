import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Calculator,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Download,
  FlaskConical,
  Home,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import { ALL_SCIENCE_SST_SUBTOPICS, IT_UNITS, MATHS_CHAPTERS } from '../data/syllabus';
import { useAcademiaStore } from '../store/useAcademiaStore';
import type { TabId } from '../types/academia';
import { AcademiaLogo } from './AcademiaLogo';

interface SidebarProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
}

const NAV_ITEMS: Array<{
  id: TabId;
  label: string;
  mobileLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'command', label: 'Study desk', mobileLabel: 'Desk', icon: Home },
  { id: 'science-sst', label: 'Science & SST', mobileLabel: 'Sci & SST', icon: FlaskConical },
  { id: 'maths', label: 'Mathematics', mobileLabel: 'Maths', icon: Calculator },
  { id: 'languages', label: 'Languages', mobileLabel: 'Lang', icon: BookOpen },
  { id: 'it', label: 'IT 402', mobileLabel: 'IT 402', icon: Cpu },
  { id: 'vault', label: 'Mistake ledger', mobileLabel: 'Mistakes', icon: AlertCircle },
];

export function Sidebar({ activeTab, onSelectTab }: SidebarProps) {
  const { state, exportBackupJson, importBackupJson, resetAllProgress, recheckQueueIds } =
    useAcademiaStore();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileBackupOpen, setMobileBackupOpen] = useState(false);
  const [backupNotice, setBackupNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [showResetOptions, setShowResetOptions] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const openMistakesCount = state.mistakes.filter((m) => !m.fixed).length;
  const ledgerAlertCount = openMistakesCount + recheckQueueIds.length;

  const getCount = (id: TabId): { text: string; alert?: boolean } | null => {
    if (id === 'science-sst') return { text: String(ALL_SCIENCE_SST_SUBTOPICS.length) };
    if (id === 'maths') return { text: String(MATHS_CHAPTERS.length) };
    if (id === 'it') return { text: String(IT_UNITS.length) };
    if (id === 'vault' && ledgerAlertCount > 0) {
      return { text: String(ledgerAlertCount), alert: true };
    }
    return null;
  };

  const handleExport = () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `academia-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupNotice({ ok: true, text: 'Backup downloaded.' });
    window.setTimeout(() => setBackupNotice(null), 2600);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = importBackupJson(text);
      setBackupNotice(
        res.ok
          ? { ok: true, text: 'Progress restored from backup.' }
          : { ok: false, text: res.error ?? 'Backup file could not be read.' }
      );
    } catch {
      setBackupNotice({ ok: false, text: 'Selected file could not be opened.' });
    } finally {
      e.target.value = '';
      window.setTimeout(() => setBackupNotice(null), 3500);
    }
  };

  const renderBackupControls = () => (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-[#162447]">Progress backup</span>
        <button
          type="button"
          onClick={() => setShowResetOptions((v) => !v)}
          className="text-xs text-[#64748B] hover:text-[#162447] inline-flex items-center gap-1 cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          Reset
        </button>
      </div>
      <p className="text-[12px] text-[#64748B] leading-snug">
        Stored on this device. Save a JSON copy before switching browsers or phones.
      </p>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center justify-center gap-1.5 rounded-[5px] bg-white border border-[#DDE2EB] hover:border-[#162447]/40 px-2.5 py-1.5 text-xs font-medium text-[#162447] transition-colors cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Export
        </button>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center justify-center gap-1.5 rounded-[5px] bg-white border border-[#DDE2EB] hover:border-[#162447]/40 px-2.5 py-1.5 text-xs font-medium text-[#162447] transition-colors cursor-pointer"
        >
          <Upload className="w-3.5 h-3.5" />
          Import
        </button>
      </div>

      {showResetOptions && (
        <div className="pt-2 border-t border-[#DDE2EB] space-y-1.5">
          <p className="text-[11px] text-[#64748B]">Replace saved progress with:</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                resetAllProgress('empty');
                setShowResetOptions(false);
                setBackupNotice({ ok: true, text: 'Cleared to fresh start.' });
                window.setTimeout(() => setBackupNotice(null), 2500);
              }}
              className="rounded-[5px] px-2 py-1 text-xs font-medium bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2] cursor-pointer"
            >
              Empty slate
            </button>
            <button
              type="button"
              onClick={() => {
                resetAllProgress('seed');
                setShowResetOptions(false);
                setBackupNotice({ ok: true, text: 'Sample progress loaded.' });
                window.setTimeout(() => setBackupNotice(null), 2500);
              }}
              className="rounded-[5px] px-2 py-1 text-xs font-medium bg-[#EEF1F6] text-[#162447] hover:bg-[#DDE2EB] cursor-pointer"
            >
              Sample data
            </button>
          </div>
        </div>
      )}

      {backupNotice && (
        <p className={`text-xs font-medium ${backupNotice.ok ? 'text-[#166534]' : 'text-[#B91C1C]'}`}>
          {backupNotice.text}
        </p>
      )}
    </div>
  );

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleImportFile}
        className="hidden"
      />

      {/* Mobile & Android Top App Bar */}
      <header className="lg:hidden sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#DDE2EB] safe-top">
        <div className="flex items-center justify-between px-4 py-3">
          <AcademiaLogo />
          <button
            type="button"
            onClick={() => setMobileBackupOpen((o) => !o)}
            className="inline-flex items-center gap-1.5 rounded-[5px] border border-[#DDE2EB] bg-[#F7F8FA] px-2.5 py-1.5 text-xs font-medium text-[#162447] cursor-pointer"
          >
            {mobileBackupOpen ? <X className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
            Backup
          </button>
        </div>

        {mobileBackupOpen && (
          <div className="px-4 pb-4 pt-2 border-t border-[#DDE2EB] bg-[#F7F8FA]">
            {renderBackupControls()}
          </div>
        )}
      </header>

      {/* Mobile & Android Native Bottom Navigation Bar */}
      <nav
        aria-label="Primary navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/98 backdrop-blur border-t border-[#DDE2EB] safe-bottom"
      >
        <div className="grid grid-cols-6">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const alertDot = item.id === 'vault' && ledgerAlertCount > 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  setMobileBackupOpen(false);
                }}
                className={`relative flex flex-col items-center justify-center gap-1 py-2.5 px-1 text-[10.5px] font-medium transition-colors cursor-pointer ${
                  active ? 'text-[#162447] font-semibold' : 'text-[#64748B]'
                }`}
              >
                {active && (
                  <span className="absolute top-0 inset-x-3 h-[2px] bg-[#162447] rounded-b" />
                )}
                <span className="relative">
                  <Icon className="w-[18px] h-[18px]" />
                  {alertDot && (
                    <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-[#B91C1C]" />
                  )}
                </span>
                <span className="truncate max-w-full leading-none">{item.mobileLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Desktop Left Examination Rail */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 sticky top-0 h-screen bg-white border-r border-[#DDE2EB] transition-[width] duration-150 ${
          collapsed ? 'w-[68px]' : 'w-[238px]'
        }`}
      >
        <div
          className={`flex items-center ${
            collapsed ? 'justify-center px-2' : 'justify-between px-5'
          } py-5 border-b border-[#DDE2EB]/80`}
        >
          <AcademiaLogo compact={collapsed} />
          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse sidebar"
              className="p-1 rounded text-[#64748B] hover:text-[#162447] hover:bg-[#EEF1F6] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
        </div>

        {collapsed && (
          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              aria-label="Expand sidebar"
              className="p-1.5 rounded text-[#64748B] hover:text-[#162447] hover:bg-[#EEF1F6] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        <nav className="flex-1 py-4 px-2.5 space-y-0.5 overflow-y-auto" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const count = getCount(item.id);

            return (
              <button
                key={item.id}
                type="button"
                title={collapsed ? item.label : undefined}
                onClick={() => onSelectTab(item.id)}
                className={`relative w-full flex items-center ${
                  collapsed ? 'justify-center px-2 py-2.5' : 'justify-between px-3 py-2.5'
                } rounded-[5px] text-[13.5px] transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#EEF1F6] text-[#162447] font-semibold'
                    : 'text-[#33415C] hover:bg-[#F7F8FA] hover:text-[#162447] font-medium'
                }`}
              >
                {active && !collapsed && (
                  <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[#162447]" />
                )}
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-[#162447]' : 'text-[#64748B]'
                    }`}
                  />
                  {!collapsed && <span className="whitespace-nowrap">{item.label}</span>}
                </span>

                {!collapsed && count && (
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      count.alert
                        ? 'px-1.5 py-0.5 rounded bg-[#FEF2F2] text-[#B91C1C] font-semibold'
                        : 'text-[#64748B]'
                    }`}
                  >
                    {count.text}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#DDE2EB]/80">
          {collapsed ? (
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={handleExport}
                title="Export backup JSON"
                className="p-2 rounded-[5px] border border-[#DDE2EB] text-[#162447] hover:bg-[#F7F8FA] cursor-pointer"
              >
                <Download className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Import backup JSON"
                className="p-2 rounded-[5px] border border-[#DDE2EB] text-[#162447] hover:bg-[#F7F8FA] cursor-pointer"
              >
                <Upload className="w-4 h-4" />
              </button>
            </div>
          ) : (
            renderBackupControls()
          )}
        </div>
      </aside>
    </>
  );
}
