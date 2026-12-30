import { useEffect, useState } from 'react';
import { FastForward, Pause, Play, RotateCcw } from 'lucide-react';

interface StudyTimerProps {
  resetKey: string;
  onSkipToTest?: () => void;
}

const DEFAULT_SECONDS = 25 * 60;

export function StudyTimer({ resetKey, onSkipToTest }: StudyTimerProps) {
  const [secondsLeft, setSecondsLeft] = useState(DEFAULT_SECONDS);
  const [running, setRunning] = useState(false);
  const [skipped, setSkipped] = useState(false);

  useEffect(() => {
    setSecondsLeft(DEFAULT_SECONDS);
    setRunning(false);
    setSkipped(false);
  }, [resetKey]);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[10px] bg-[#F8F7F4] border border-[#E6E4DD] px-4 py-3">
      <div className="flex items-center gap-3.5">
        <div
          className={`font-mono text-xl font-bold tabular-nums tracking-tight ${
            secondsLeft === 0
              ? 'text-[#1F6E43]'
              : running
              ? 'text-[#141413]'
              : 'text-[#141413]/85'
          }`}
        >
          {mins}:{secs}
        </div>
        <div className="text-xs text-[#63625C] leading-snug">
          {skipped ? (
            <span className="font-medium text-[#1F6E43]">
              Skipped study timer — jump straight to Step 1 Examiner Prompt below.
            </span>
          ) : secondsLeft === 0 ? (
            <span className="font-medium text-[#1F6E43]">
              25-min NCERT sprint complete! Copy the Examiner Prompt now.
            </span>
          ) : (
            <span>Optional 25-min NCERT read before opening your test sheet.</span>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {!skipped && (
          <>
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="inline-flex items-center gap-1.5 rounded-[7px] bg-white border border-[#E6E4DD] hover:border-[#141413]/30 px-3 py-1.5 text-xs font-medium text-[#141413] transition cursor-pointer"
            >
              {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {running ? 'Pause' : secondsLeft < DEFAULT_SECONDS ? 'Resume' : 'Start Timer'}
            </button>
            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setSecondsLeft(DEFAULT_SECONDS);
              }}
              title="Reset 25:00 timer"
              className="inline-flex items-center justify-center rounded-[7px] bg-white border border-[#E6E4DD] hover:border-[#141413]/30 p-1.5 text-[#63625C] hover:text-[#141413] transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </>
        )}

        <button
          type="button"
          onClick={() => {
            setRunning(false);
            setSkipped((s) => !s);
            if (!skipped) onSkipToTest?.();
          }}
          className={`inline-flex items-center gap-1.5 rounded-[7px] border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
            skipped
              ? 'bg-[#EAF5EE] border-[#CFE7D8] text-[#1F6E43]'
              : 'bg-[#F2F0EA] border-[#E6E4DD] text-[#141413] hover:bg-[#EAE7DF]'
          }`}
        >
          <FastForward className="w-3.5 h-3.5" />
          {skipped ? 'Show Timer' : 'I Know This — Skip to Test'}
        </button>
      </div>
    </div>
  );
}
