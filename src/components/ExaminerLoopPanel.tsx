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
  Sparkles,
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
  copyButtonLabel = 'Copy CBSE Examiner Prompt',
  step1Subtitle = 'Generates 5 board-level questions with the 80% Mastery Gatekeeper & 2-Fail Rescue Rule.',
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
      // Fallback for restricted clipboard contexts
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
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* STEP 1 — COPY PROMPT */}
      <div className="rounded-[10px] bg-[#F8F7F4] border border-[#E6E4DD] p-4 sm:p-5 flex flex-col justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-bold tracking-[0.06em] uppercase text-[#8E8C84]">
              Step 1 · Copy Board Examiner Prompt
            </span>
            <span className="font-mono text-[10px] text-[#63625C] bg-white border border-[#E6E4DD] px-2 py-0.5 rounded">
              {itemId}
            </span>
          </div>
          <p className="text-[13px] text-[#63625C] leading-relaxed">{step1Subtitle}</p>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            disabled={locked}
            onClick={handleCopy}
            className={`w-full inline-flex items-center justify-center gap-2 rounded-[8px] px-4 py-2.5 text-[13px] font-semibold transition ${
              locked
                ? 'bg-[#E6E4DD] text-[#8E8C84] cursor-not-allowed'
                : copied
                ? 'bg-[#1F6E43] text-white shadow-xs cursor-pointer'
                : 'bg-[#141413] text-white hover:bg-[#2A2A27] hover:-translate-y-[0.5px] shadow-xs cursor-pointer'
            }`}
          >
            {locked ? (
              <>
                <Lock className="w-4 h-4" />
                {copyButtonLabel} (Locked)
              </>
            ) : copied ? (
              <>
                <Check className="w-4 h-4" />
                Copied! Paste into Gemini or ChatGPT
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                {copyButtonLabel}
              </>
            )}
          </button>

          {locked && lockedMessage && (
            <p className="text-[11.5px] text-[#B45309] bg-[#FEF5E7] border border-[#F6DEB4] rounded-md px-3 py-1.5 leading-snug">
              {lockedMessage}
            </p>
          )}

          <button
            type="button"
            onClick={() => setShowPreview((p) => !p)}
            className="w-full inline-flex items-center justify-between text-xs font-medium text-[#63625C] hover:text-[#141413] px-1 pt-0.5 transition cursor-pointer"
          >
            <span>{showPreview ? 'Hide prompt preview' : 'Inspect generated prompt'}</span>
            {showPreview ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {showPreview && (
            <pre className="mt-1 max-h-56 overflow-auto rounded-[8px] bg-white border border-[#E6E4DD] p-3 text-[11px] font-mono leading-relaxed text-[#141413] whitespace-pre-wrap">
              {promptText}
            </pre>
          )}
        </div>
      </div>

      {/* STEP 2 — PASTE RESULT JSON */}
      <div className="rounded-[10px] bg-[#F8F7F4] border border-[#E6E4DD] p-4 sm:p-5 flex flex-col justify-between gap-3">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-bold tracking-[0.06em] uppercase text-[#8E8C84]">
              Step 2 · Paste Result JSON (academia.result.v1)
            </span>
            <button
              type="button"
              onClick={handlePasteSample}
              className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-[11px] font-medium text-[#63625C] hover:text-[#141413] bg-white border border-[#E6E4DD] hover:border-[#141413]/30 rounded px-2 py-0.5 transition cursor-pointer"
              title="Insert sample JSON (alternates Mastered & Weak samples) for quick testing"
            >
              <Sparkles className="w-3 h-3 shrink-0" />
              Paste Sample JSON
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
            placeholder={`Paste the \`\`\`json block returned by Gemini/ChatGPT here...\n{\n  "schema": "academia.result.v1",\n  "itemId": "${itemId}", ...\n}`}
            className="w-full rounded-[8px] bg-white border border-[#E6E4DD] focus:border-[#141413] focus:outline-none px-3 py-2.5 text-[11.5px] font-mono leading-relaxed text-[#141413] placeholder:text-[#9A9890] resize-y"
          />
        </div>

        <div className="space-y-2">
          {errorMsg && (
            <div className="flex items-start gap-2 rounded-[8px] bg-[#FCECEB] border border-[#F5CFCB] px-3 py-2 text-xs text-[#B8251E]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {savedBanner && (
            <div
              className={`rounded-[8px] border px-3 py-2.5 text-xs space-y-1 ${
                savedBanner.status === 'mastered'
                  ? 'bg-[#EAF5EE] border-[#CFE7D8] text-[#1F6E43]'
                  : 'bg-[#FCECEB] border-[#F5CFCB] text-[#B8251E]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  Saved: {savedBanner.status === 'mastered' ? 'Mastered' : 'Logged as Weak Trap'} ({savedBanner.scorePercent}%)
                </span>
                <span className="font-mono text-[11px]">
                  K:{savedBanner.knowledge}% · P:{savedBanner.presentation}%
                </span>
              </div>
              <div className="text-[11.5px] opacity-90">
                {savedBanner.newMistakesCount > 0
                  ? `${savedBanner.newMistakesCount} mistake(s) auto-filed into the Mistake Vault.`
                  : 'Clean sweep — zero new mistakes added to Vault.'}
              </div>
              {savedBanner.warnings.map((w, i) => (
                <div key={i} className="text-[11px] text-[#B45309] font-medium">
                  Note: {w}
                </div>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={handleValidateAndSave}
            className="w-full inline-flex items-center justify-center gap-2 rounded-[8px] bg-[#1F6E43] hover:bg-[#195A36] text-white px-4 py-2.5 text-[13px] font-semibold transition shadow-xs cursor-pointer"
          >
            <FileJson className="w-4 h-4" />
            Validate &amp; Save Result
          </button>
        </div>
      </div>
    </div>
  );
}
