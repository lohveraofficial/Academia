import type { AcademiaResultV1, DrillMode, SubjectKey } from '../types/academia';

const VALID_SUBJECTS: SubjectKey[] = ['Science', 'SST', 'Maths', 'English', 'Hindi', 'IT'];
const VALID_MODES: DrillMode[] = [
  'subtopic',
  'maths_variation',
  'lit_alignment',
  'writing',
  'grammar',
  'it_pyq',
  'recheck',
];

export interface ParseResultSuccess {
  ok: true;
  data: AcademiaResultV1;
  warnings: string[];
}

export interface ParseResultFailure {
  ok: false;
  error: string;
}

export type ParseResultOutcome = ParseResultSuccess | ParseResultFailure;

/**
 * Robustly extracts and validates an `academia.result.v1` JSON block pasted from Gemini/ChatGPT.
 * Automatically strips accidental ```json fences, leading/trailing AI commentary, and smart quotes.
 */
export function parseAcademiaResultJson(rawInput: string, expectedItemId?: string): ParseResultOutcome {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: false, error: 'Paste the JSON result block returned by Gemini/ChatGPT first.' };
  }

  // Normalize smart quotes that occasionally sneak in from chat apps
  let candidate = trimmed
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2018\u2019]/g, "'");

  // 1. Extract from fenced code block if present
  const fenceMatch = candidate.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    candidate = fenceMatch[1].trim();
  }

  // 2. If there is surrounding prose, slice from first `{` to last `}`
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    return {
      ok: false,
      error: 'Could not find a JSON object (`{ ... }`). Copy the full JSON result block from the examiner reply.',
    };
  }
  candidate = candidate.slice(firstBrace, lastBrace + 1);

  // Remove simple trailing commas before } or ]
  candidate = candidate.replace(/,\s*([}\]])/g, '$1');

  let parsed: unknown;
  try {
    parsed = JSON.parse(candidate);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Invalid JSON syntax';
    return {
      ok: false,
      error: `JSON syntax error: ${msg}. Ensure the block was not cut off mid-response.`,
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'Parsed JSON must be an object matching schema "academia.result.v1".' };
  }

  const obj = parsed as Record<string, unknown>;
  const warnings: string[] = [];

  if (obj.schema !== 'academia.result.v1') {
    return {
      ok: false,
      error: `Invalid schema "${String(obj.schema ?? 'missing')}". Expected "academia.result.v1".`,
    };
  }

  if (typeof obj.itemId !== 'string' || !obj.itemId.trim()) {
    return { ok: false, error: 'Missing or invalid "itemId" field.' };
  }

  const itemId = obj.itemId.trim();
  if (expectedItemId && itemId !== expectedItemId) {
    warnings.push(
      `Result logged for "${itemId}" (different from currently selected "${expectedItemId}"). Both records stay accurate.`
    );
  }

  if (typeof obj.subject !== 'string' || !VALID_SUBJECTS.includes(obj.subject as SubjectKey)) {
    return {
      ok: false,
      error: `Invalid "subject": "${String(obj.subject)}". Expected one of: ${VALID_SUBJECTS.join(', ')}.`,
    };
  }

  if (typeof obj.mode !== 'string' || !VALID_MODES.includes(obj.mode as DrillMode)) {
    return {
      ok: false,
      error: `Invalid "mode": "${String(obj.mode)}". Expected one of: ${VALID_MODES.join(', ')}.`,
    };
  }

  const scorePercent = Number(obj.scorePercent);
  if (!Number.isFinite(scorePercent) || scorePercent < 0 || scorePercent > 100) {
    return { ok: false, error: '"scorePercent" must be a number between 0 and 100.' };
  }

  const attemptCount = Number(obj.attemptCount ?? 1);
  if (!Number.isFinite(attemptCount) || attemptCount < 1) {
    return { ok: false, error: '"attemptCount" must be a positive integer.' };
  }

  let status = obj.status;
  if (status !== 'mastered' && status !== 'weak') {
    return { ok: false, error: '"status" must be either "mastered" or "weak".' };
  }

  // Enforce the 80% Mastery Gatekeeper safeguard if AI hallucinated status
  if (scorePercent < 80 && status === 'mastered') {
    status = 'weak';
    warnings.push('Score is below 80% — Academia automatically enforced the 80% Gatekeeper and marked it Weak.');
  }

  const rawPillars = (obj.pillarScores && typeof obj.pillarScores === 'object'
    ? obj.pillarScores
    : {}) as Record<string, unknown>;
  const knowledgePercent = Number(rawPillars.knowledgePercent ?? scorePercent);
  const presentationPercent = Number(rawPillars.presentationPercent ?? scorePercent);

  if (
    !Number.isFinite(knowledgePercent) ||
    knowledgePercent < 0 ||
    knowledgePercent > 100 ||
    !Number.isFinite(presentationPercent) ||
    presentationPercent < 0 ||
    presentationPercent > 100
  ) {
    return {
      ok: false,
      error: '"pillarScores.knowledgePercent" and "presentationPercent" must be numbers between 0 and 100.',
    };
  }

  const normalizeStringList = (val: unknown): string[] => {
    if (!Array.isArray(val)) return [];
    return val
      .map((entry) => (typeof entry === 'string' ? entry.trim() : ''))
      .filter((entry) => entry.length > 0 && entry.toLowerCase() !== 'none');
  };

  const examinerNote =
    typeof obj.examinerNote === 'string' && obj.examinerNote.trim()
      ? obj.examinerNote.trim()
      : 'Keep every answer aligned to NCERT keywords and board step marking.';

  return {
    ok: true,
    warnings,
    data: {
      schema: 'academia.result.v1',
      itemId,
      subject: obj.subject as SubjectKey,
      mode: obj.mode as DrillMode,
      attemptCount: Math.round(attemptCount),
      scorePercent: Math.round(scorePercent),
      status: status as 'mastered' | 'weak',
      pillarScores: {
        knowledgePercent: Math.round(knowledgePercent),
        presentationPercent: Math.round(presentationPercent),
      },
      conceptualGaps: normalizeStringList(obj.conceptualGaps),
      missedKeywords: normalizeStringList(obj.missedKeywords),
      presentationTraps: normalizeStringList(obj.presentationTraps),
      examinerNote,
    },
  };
}

/**
 * Generates realistic sample `academia.result.v1` JSON (wrapped in a ```json fence to also prove fence stripping)
 * so the user can test the full ingestion flow in 2 seconds.
 */
export function buildSampleResultJson(
  itemId: string,
  subject: SubjectKey,
  mode: DrillMode,
  variant: 'mastered' | 'weak' = 'mastered'
): string {
  const sample: AcademiaResultV1 =
    variant === 'mastered'
      ? {
          schema: 'academia.result.v1',
          itemId,
          subject,
          mode,
          attemptCount: 1,
          scorePercent: 92,
          status: 'mastered',
          pillarScores: {
            knowledgePercent: 95,
            presentationPercent: 88,
          },
          conceptualGaps: [],
          missedKeywords: [
            subject === 'Science'
              ? 'Specify exact NCERT condition/catalyst above the reaction arrow'
              : subject === 'Maths'
              ? 'Write explicit theorem/formula name before substituting values'
              : 'Use exact NCERT value-point terminology in opening line',
          ],
          presentationTraps: [
            'Q4 answer had one extra filler sentence — tighten to crisp bullet points',
          ],
          examinerNote: 'Strong command of the core concept; underline key NCERT terms on board day.',
        }
      : {
          schema: 'academia.result.v1',
          itemId,
          subject,
          mode,
          attemptCount: 2,
          scorePercent: 68,
          status: 'weak',
          pillarScores: {
            knowledgePercent: 72,
            presentationPercent: 62,
          },
          conceptualGaps: [
            `Confused edge-case exception in ${subject} Q3 application question`,
          ],
          missedKeywords: [
            'Missed exact NCERT marking-scheme term required for full 1-mark credit',
          ],
          presentationTraps: [
            'Misread "NOT correct" in Q1 Assertion-Reason and skipped unit/step in Q5',
          ],
          examinerNote: 'Re-read the highlighted NCERT paragraph tomorrow and re-attempt on paper.',
        };

  return `\`\`\`json\n${JSON.stringify(sample, null, 2)}\n\`\`\``;
}
