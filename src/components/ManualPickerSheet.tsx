import { useMemo, useState } from 'react';
import { getTopicsBySubjectTheme } from '../data/rollablePool';
import { useAcademiaStore } from '../store/useAcademiaStore';
import { SUBJECT_THEME_MAP, SubjectIcon } from '../theme/subjects';
import type { RollableTopic, ThemeSubjectKey } from '../types/academia';

interface ManualPickerSheetProps {
  open: boolean;
  subjectTheme: ThemeSubjectKey;
  onClose: () => void;
  onSelectTopic: (topic: RollableTopic) => void;
}

export function ManualPickerSheet({
  open,
  subjectTheme,
  onClose,
  onSelectTopic,
}: ManualPickerSheetProps) {
  const { getDisplayStatus } = useAcademiaStore();
  const [query, setQuery] = useState('');

  const topics = useMemo(() => {
    const base = getTopicsBySubjectTheme(subjectTheme);
    const q = query.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.chapter.toLowerCase().includes(q) ||
        t.branch.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q)
    );
  }, [subjectTheme, query]);

  if (!open) return null;

  const meta = SUBJECT_THEME_MAP[subjectTheme];

  return (
    <div
      className="sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Browse ${meta.label} syllabus`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="sheet-panel">
        <div
          style={{
            padding: '12px 18px 10px',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div className="grabber-pill" style={{ margin: '0 auto' }} />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
              <span className="subject-badge-icon" style={{ width: 28, height: 28 }}>
                <SubjectIcon themeKey={subjectTheme} size={15} />
              </span>
              <div>
                <h2 className="font-display" style={{ fontSize: 17, fontWeight: 600, lineHeight: 1.15 }}>
                  Pick {meta.label} Target
                </h2>
                <p style={{ fontSize: 11, color: 'var(--ink-muted)', marginTop: 1 }}>
                  {topics.length} syllabus items available
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close syllabus picker"
              style={{
                width: 34,
                height: 34,
                borderRadius: 11,
                border: '1px solid var(--border-subtle)',
                background: 'var(--surface-tint)',
                color: 'var(--ink-secondary)',
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </button>
          </div>

          <div style={{ position: 'relative' }}>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search chapters, subtopics, or branches...`}
              autoFocus
              style={{
                width: '100%',
                height: 40,
                padding: '0 14px',
                borderRadius: 13,
                border: '1.5px solid var(--border-subtle)',
                background: 'var(--screen-bg)',
                color: 'var(--ink-primary)',
                fontFamily: 'var(--font-ui)',
                fontSize: 13,
                fontWeight: 500,
              }}
            />
          </div>
        </div>

        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '10px 16px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '7px',
          }}
        >
          {topics.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '32px 12px', color: 'var(--ink-muted)', fontSize: 13 }}>
              No matching chapters or subtopics found.
            </div>
          ) : (
            topics.map((topic) => {
              const status = getDisplayStatus(topic.id);
              const badgeStyle =
                status === 'mastered'
                  ? { background: 'var(--ready-bg)', color: 'var(--ready-ink)', label: 'Mastered' }
                  : status === 'weak'
                    ? { background: 'var(--weak-bg)', color: 'var(--weak-ink)', label: 'Weak' }
                    : status === 'recheck'
                      ? { background: 'var(--due-bg)', color: 'var(--due-ink)', label: 'Re-Check' }
                      : { background: 'rgba(20, 24, 34, 0.06)', color: 'var(--ink-muted)', label: 'New' };

              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => {
                    onSelectTopic(topic);
                    onClose();
                  }}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '11px 12px',
                    borderRadius: 15,
                    border: '1px solid var(--border-subtle)',
                    background: 'var(--screen-bg)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    cursor: 'pointer',
                    fontFamily: 'var(--font-ui)',
                    transition: 'border-color 160ms ease, background-color 160ms ease',
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 700,
                        color: 'var(--ink-primary)',
                        lineHeight: 1.28,
                      }}
                    >
                      {topic.title}
                    </div>
                    <div
                      style={{
                        fontSize: 11,
                        color: 'var(--ink-muted)',
                        marginTop: 2,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {subjectTheme === 'all' ? `${topic.subject} · ` : ''}
                      {topic.branch} · {topic.chapter}
                    </div>
                  </div>
                  <span
                    className="tag-chip"
                    style={{
                      background: badgeStyle.background,
                      color: badgeStyle.color,
                      flexShrink: 0,
                    }}
                  >
                    {badgeStyle.label}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
