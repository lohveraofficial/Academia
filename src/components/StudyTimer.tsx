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
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5 border-y border-[#DDE2EB]">
      <div className="flex items-center gap-4">
        <span
          className={`font-mono text-xl font-semibold tabular-nums tracking-tight ${
            secondsLeft === 0 ? 'text-[#166534]' : 'text-[#162447]'
          }`}
        >
          {mins}:{secs}
        </span>
        <span className="text-[13px] text-[#33415C]">
          {skipped
            ? 'Timer skipped. Copy the examiner prompt when your answer sheet is ready.'
            : secondsLeft === 0
            ? 'Reading block finished. Open the examiner test below.'
            : 'Optional 25-minute NCERT reading block before testing on paper.'}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {!skipped && (
          <>
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="inline-flex items-center gap-1.5 rounded-[5px] bg-white border border-[#C2CAD8] hover:border-[#162447] px-3 py-1.5 text-xs font-medium text-[#162447] transition-colors cursor-pointer"
            >
              {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {running ? 'Pause' : secondsLeft < DEFAULT_SECONDS ? 'Resume' : 'Start timer'}
            </button>
            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setSecondsLeft(DEFAULT_SECONDS);
              }}
              aria-label="Reset study timer"
              className="inline-flex items-center justify-center rounded-[5px] bg-white border border-[#DDE2EB] hover:border-[#162447] p-1.5 text-[#64748B] hover:text-[#162447] transition-colors cursor-pointer"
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
          className={`inline-flex items-center gap-1.5 rounded-[5px] px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
            skipped
              ? 'bg-[#F0FDF4] text-[#166534] border border-[#BBF7D0]'
              : 'bg-[#EEF1F6] text-[#162447] hover:bg-[#DDE2EB]'
          }`}
        >
          <FastForward className="w-3.5 h-3.5" />
          {skipped ? 'Show timer' : 'Skip to test'}
        </button>
      </div>
    </div>
  );
}
