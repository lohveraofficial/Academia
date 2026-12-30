import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  FileJson,
  Lock,
} from 'lucide-react';
import { useAcademiaStore } from '../store/useAcademiaStore';
import type { DrillMode, SubjectKey } from '../types/academia';
import { buildSampleResultJson, parseAcademiaResultJson } from '../utils/jsonParser';

interface ExaminerLoopPanelProps {
  itemId: string;
  subject: SubjectKey;
  mode: DrillMode;
  promptText: string;
  copyButtonLabel?: string;
  step1Subtitle?: string;
  locked?: boolean;
  lockedMessage?: string;
  onResultSaved?: (outcome: {
    status: 'mastered' | 'weak';
    scorePercent: number;
    newMistakesCount: number;
  }) => void;
}

export function ExaminerLoopPanel({
  itemId,
  subject,
  mode,
  promptText,
  copyButtonLabel = 'Copy examiner prompt',
  step1Subtitle = 'Generates 5 board-level questions with the 80% mastery check and 2-round rescue rule.',
  locked = false,
  lockedMessage,
  onResultSaved,
}: ExaminerLoopPanelProps) {
  const { ingestResult } = useAcademiaStore();
  const [copied, setCopied] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [jsonInput, setJsonInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sampleToggle, setSampleToggle] = useState<'mastered' | 'weak'>('mastered');
  const [savedBanner, setSavedBanner] = useState<{
    status: 'mastered' | 'weak';
    scorePercent: number;
    knowledge: number;
    presentation: number;
    newMistakesCount: number;
    warnings: string[];
  } | null>(null);

  useEffect(() => {
    setCopied(false);
    setErrorMsg(null);
    setSavedBanner(null);
    setJsonInput('');
  }, [itemId, mode]);

  const handleCopy = async () => {
    if (locked) return;
    try {
      await navigator.clipboard.writeText(promptText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      const el = document.createElement('textarea');
      el.value = promptText;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleValidateAndSave = () => {
    setErrorMsg(null);
    setSavedBanner(null);
    const parsed = parseAcademiaResultJson(jsonInput, itemId);
    if (!parsed.ok) {
      setErrorMsg(parsed.error);
      return;
    }

    const { newMistakesCount } = ingestResult(parsed.data);
    setSavedBanner({
      status: parsed.data.status,
      scorePercent: parsed.data.scorePercent,
      knowledge: parsed.data.pillarScores.knowledgePercent,
      presentation: parsed.data.pillarScores.presentationPercent,
      newMistakesCount,
      warnings: parsed.warnings,
    });
    setJsonInput('');
    onResultSaved?.({
      status: parsed.data.status,
      scorePercent: parsed.data.scorePercent,
      newMistakesCount,
    });
  };

  const handlePasteSample = () => {
    setErrorMsg(null);
    setSavedBanner(null);
    setJsonInput(buildSampleResultJson(itemId, subject, mode, sampleToggle));
    setSampleToggle((prev) => (prev === 'mastered' ? 'weak' : 'mastered'));
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-1">
      {/* Step 1: Copy examiner prompt */}
      <div className="flex flex-col justify-between gap-4 lg:pr-6 lg:border-r lg:border-[#DDE2EB]">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-[14px] font-semibold text-[#162447]">
              1. Copy test prompt for Gemini or ChatGPT
            </h3>
            <span className="font-mono text-[11px] text-[#64748B] shrink-0">
              {itemId}
            </span>
          </div>
          <p className="text-[13px] text-[#33415C] leading-relaxed max-w-[54ch]">
            {step1Subtitle}
          </p>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            disabled={locked}
            onClick={handleCopy}
            className={`w-full inline-flex items-center justify-center gap-2 rounded-[5px] px-4 py-2.5 text-[13.5px] font-semibold transition-colors ${
              locked
                ? 'bg-[#EEF1F6] text-[#64748B] cursor-not-allowed'
                : copied
                ? 'bg-[#166534] text-white cursor-pointer'
                : 'bg-[#162447] text-white hover:bg-[#1E3A8A] cursor-pointer'
            }`}
          >
            {locked ? (
              <>
                <Lock className="w-4 h-4" />
                {copyButtonLabel} (complete paper check first)
              </>
            ) : copied ? (
              <>
                <Check className="w-4 h-4" />
                Prompt copied
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                {copyButtonLabel}
              </>
            )}
          </button>

          {locked && lockedMessage && (
            <p className="text-xs text-[#A16207] bg-[#FEFCE8] border border-[#FDE68A] rounded-[5px] px-3 py-2 leading-snug">
              {lockedMessage}
            </p>
          )}

          <button
            type="button"
            onClick={() => setShowPreview((p) => !p)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-[#162447] transition-colors cursor-pointer"
          >
            <span>{showPreview ? 'Hide prompt text' : 'Preview prompt text'}</span>
            {showPreview ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {showPreview && (
            <pre className="max-h-56 overflow-auto rounded-[5px] bg-[#F7F8FA] border border-[#DDE2EB] p-3 text-[11.5px] font-mono leading-relaxed text-[#162447] whitespace-pre-wrap">
              {promptText}
            </pre>
          )}
        </div>
      </div>

      {/* Step 2: Paste examiner result */}
      <div className="flex flex-col justify-between gap-3 pt-5 border-t border-[#DDE2EB] lg:pt-0 lg:border-t-0">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[14px] font-semibold text-[#162447]">
              2. Paste examiner result
            </h3>
            <button
              type="button"
              onClick={handlePasteSample}
              className="text-xs font-medium text-[#1E3A8A] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
              title="Insert sample JSON (alternates Mastered and Weak examples)"
            >
              Insert sample JSON
            </button>
          </div>

          <textarea
            value={jsonInput}
            onChange={(e) => {
              setJsonInput(e.target.value);
              if (errorMsg) setErrorMsg(null);
            }}
            rows={5}
            spellCheck={false}
            placeholder={`Paste the JSON block returned at the end of your test.\nCode fences (\`\`\`json) are stripped automatically.`}
            className="w-full rounded-[5px] bg-[#F7F8FA] border border-[#C2CAD8] focus:bg-white focus:border-[#162447] focus:outline-none px-3 py-2.5 text-[12px] font-mono leading-relaxed text-[#162447] placeholder:text-[#64748B] resize-y"
          />
        </div>

        <div className="space-y-2">
          {errorMsg && (
            <div className="flex items-start gap-2 rounded-[5px] bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 text-xs text-[#B91C1C]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {savedBanner && (
            <div
              className={`rounded-[5px] border px-3 py-2.5 text-xs space-y-1 ${
                savedBanner.status === 'mastered'
                  ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
                  : 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  Score saved: {savedBanner.status === 'mastered' ? 'Mastered' : 'Marked for revision'} ({savedBanner.scorePercent}%)
                </span>
                <span className="font-mono text-[11px]">
                  Knowledge {savedBanner.knowledge}% / Presentation {savedBanner.presentation}%
                </span>
              </div>
              <p className="text-[12px]">
                {savedBanner.newMistakesCount > 0
                  ? `Added ${savedBanner.newMistakesCount} note(s) to your mistake ledger.`
                  : 'No new mistakes logged.'}
              </p>
              {savedBanner.warnings.map((w, i) => (
                <p key={i} className="text-[11.5px] text-[#A16207] font-medium">
                  {w}
                </p>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={handleValidateAndSave}
            className="w-full inline-flex items-center justify-center gap-2 rounded-[5px] bg-[#166534] hover:bg-[#14532D] text-white px-4 py-2.5 text-[13.5px] font-semibold transition-colors cursor-pointer"
          >
            <FileJson className="w-4 h-4" />
            Save score
          </button>
        </div>
      </div>
    </div>
  );
}
