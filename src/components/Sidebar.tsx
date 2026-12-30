import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Calculator,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Download,
  FlaskConical,
  LayoutDashboard,
  Menu,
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
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'command', label: 'Command Center', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'science-sst', label: 'Science & SST Engine', shortLabel: 'Sci & SST', icon: FlaskConical },
  { id: 'maths', label: 'Maths Variation Arena', shortLabel: 'Maths', icon: Calculator },
  { id: 'languages', label: 'Languages Lab', shortLabel: 'Languages', icon: BookOpen },
  { id: 'it', label: 'IT 402 Sprint', shortLabel: 'IT 402', icon: Cpu },
  { id: 'vault', label: 'Mistake Vault & Re-Check', shortLabel: 'Vault', icon: AlertTriangle },
];

export function Sidebar({ activeTab, onSelectTab }: SidebarProps) {
  const { state, exportBackupJson, importBackupJson, resetAllProgress, recheckQueueIds } =
    useAcademiaStore();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [backupNotice, setBackupNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const openMistakesCount = state.mistakes.filter((m) => !m.fixed).length;
  const vaultAlertCount = openMistakesCount + recheckQueueIds.length;

  const getBadge = (id: TabId): { text: string; alert?: boolean } | null => {
    if (id === 'science-sst') return { text: String(ALL_SCIENCE_SST_SUBTOPICS.length) };
    if (id === 'maths') return { text: String(MATHS_CHAPTERS.length) };
    if (id === 'languages') return { text: '101/B' };
    if (id === 'it') return { text: String(IT_UNITS.length) };
    if (id === 'vault' && vaultAlertCount > 0) {
      return { text: String(vaultAlertCount), alert: true };
    }
    return null;
  };

  const handleExport = () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `academia-m100-backup-${dateStamp}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupNotice({ ok: true, text: 'Backup exported (.json)' });
    window.setTimeout(() => setBackupNotice(null), 2600);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = importBackupJson(text);
      if (res.ok) {
        setBackupNotice({ ok: true, text: 'Backup restored successfully' });
      } else {
        setBackupNotice({ ok: false, text: res.error ?? 'Import failed' });
      }
    } catch {
      setBackupNotice({ ok: false, text: 'Could not read selected file' });
    } finally {
      e.target.value = '';
      window.setTimeout(() => setBackupNotice(null), 3500);
    }
  };

  const renderSidebarBody = (isMobile: boolean) => {
    const isCompact = !isMobile && collapsed;

    return (
      <div className="flex flex-col h-full bg-white border-r border-[#E6E4DD]">
        {/* Brand Header */}
        <div
          className={`flex items-center justify-between px-4 py-5 border-b border-[#E6E4DD]/70 ${
            isCompact ? 'justify-center px-2' : ''
          }`}
        >
          <AcademiaLogo compact={isCompact} />
          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="p-1.5 rounded-md text-[#63625C] hover:text-[#141413] hover:bg-[#F2F0EA] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          ) : (
            !isCompact && (
              <button
                type="button"
                onClick={() => setCollapsed(true)}
                title="Collapse sidebar"
                className="p-1 rounded-md text-[#8E8C84] hover:text-[#141413] hover:bg-[#F2F0EA] transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            )
          )}
        </div>

        {isCompact && (
          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              title="Expand sidebar"
              className="p-1.5 rounded-md text-[#8E8C84] hover:text-[#141413] hover:bg-[#F2F0EA] transition cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const badge = getBadge(item.id);
            return (
              <button
                key={item.id}
                type="button"
                title={isCompact ? item.label : undefined}
                onClick={() => {
                  onSelectTab(item.id);
                  setMobileOpen(false);
                }}
                className={`w-full flex items-center gap-2 ${
                  isCompact ? 'justify-center px-2 py-2.5' : 'justify-between px-3 py-2.5'
                } rounded-[8px] text-[13px] transition cursor-pointer ${
                  isActive
                    ? 'bg-[#141413] text-white font-semibold shadow-xs'
                    : 'text-[#63625C] hover:text-[#141413] hover:bg-[#F2F0EA]/75 font-medium'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-white' : 'text-[#8E8C84]'
                    }`}
                  />
                  {!isCompact && <span className="whitespace-nowrap">{item.label}</span>}
                </span>

                {!isCompact && badge && (
                  <span
                    className={`font-mono text-[10.5px] font-semibold px-1.5 py-0.5 rounded tabular-nums shrink-0 ${
                      isActive
                        ? 'bg-white/15 text-[#E6E4DD]'
                        : badge.alert
                        ? 'bg-[#FCECEB] text-[#B8251E]'
                        : 'text-[#8E8C84]'
                    }`}
                  >
                    {badge.text}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Local Backup / Restore JSON Control */}
        <div className="p-3 border-t border-[#E6E4DD]/70">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />

          {isCompact ? (
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={handleExport}
                title="Export Backup (.json)"
                className="p-2 rounded-[7px] bg-[#F8F7F4] border border-[#E6E4DD] text-[#141413] hover:border-[#141413]/30 cursor-pointer"
              >
                <Download className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Import Backup (.json)"
                className="p-2 rounded-[7px] bg-[#F8F7F4] border border-[#E6E4DD] text-[#141413] hover:border-[#141413]/30 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="rounded-[10px] bg-[#F8F7F4] border border-[#E6E4DD] p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-bold tracking-[0.06em] uppercase text-[#8E8C84]">
                  Local Data Vault
                </span>
                <button
                  type="button"
                  onClick={() => setShowResetConfirm((v) => !v)}
                  title="Reset progress options"
                  className="text-[10.5px] text-[#8E8C84] hover:text-[#141413] inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset
                </button>
              </div>
              <p className="text-[11px] text-[#63625C] leading-snug">
                Saved locally in browser. Export or restore a JSON backup anytime.
              </p>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={handleExport}
                  className="inline-flex items-center justify-center gap-1.5 rounded-[6px] bg-white border border-[#E6E4DD] hover:border-[#141413]/35 px-2.5 py-1.5 text-[11.5px] font-medium text-[#141413] transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-[6px] bg-white border border-[#E6E4DD] hover:border-[#141413]/35 px-2.5 py-1.5 text-[11.5px] font-medium text-[#141413] transition cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Import
                </button>
              </div>

              {showResetConfirm && (
                <div className="pt-2 border-t border-[#E6E4DD] space-y-1.5">
                  <p className="text-[10.5px] text-[#63625C]">Choose reset mode:</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        resetAllProgress('empty');
                        setShowResetConfirm(false);
                        setBackupNotice({ ok: true, text: 'Started clean at 0%' });
                        window.setTimeout(() => setBackupNotice(null), 2500);
                      }}
                      className="rounded px-2 py-1 text-[11px] font-medium bg-[#FCECEB] text-[#B8251E] hover:bg-[#F8DCDA] cursor-pointer"
                    >
                      Clean 0%
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        resetAllProgress('seed');
                        setShowResetConfirm(false);
                        setBackupNotice({ ok: true, text: 'Demo seed restored' });
                        window.setTimeout(() => setBackupNotice(null), 2500);
                      }}
                      className="rounded px-2 py-1 text-[11px] font-medium bg-[#F2F0EA] text-[#141413] hover:bg-[#E6E4DD] cursor-pointer"
                    >
                      Demo Seed
                    </button>
                  </div>
                </div>
              )}

              {backupNotice && (
                <p
                  className={`text-[11px] font-medium ${
                    backupNotice.ok ? 'text-[#1F6E43]' : 'text-[#B8251E]'
                  }`}
                >
                  {backupNotice.text}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Mobile Top Header */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-white/95 backdrop-blur border-b border-[#E6E4DD]">
        <AcademiaLogo />
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation menu"
          className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#E6E4DD] bg-[#F8F7F4] px-2.5 py-1.5 text-xs font-medium text-[#141413] cursor-pointer"
        >
          <Menu className="w-4 h-4" />
          Menu
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-[#141413]/30 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-[264px] max-w-[85vw] h-full shadow-xl">
            {renderSidebarBody(true)}
          </aside>
        </div>
      )}

      {/* Desktop Fixed Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-screen transition-[width] duration-200 ${
          collapsed ? 'w-[68px]' : 'w-[264px]'
        }`}
      >
        {renderSidebarBody(false)}
      </aside>
    </>
  );
}
