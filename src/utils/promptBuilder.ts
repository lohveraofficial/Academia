import type {
  DrillMode,
  GrammarUnitItem,
  ITUnitItem,
  LanguageLitItem,
  MathsChapterItem,
  SubjectKey,
  SubtopicItem,
  WritingFormatItem,
} from '../types/academia';

function buildJsonContract(itemId: string, subject: SubjectKey, mode: DrillMode): string {
  return `\`\`\`json
{
  "schema": "academia.result.v1",
  "itemId": "${itemId}",
  "subject": "${subject}",
  "mode": "${mode}",
  "attemptCount": 1,
  "scorePercent": 90,
  "status": "mastered",
  "pillarScores": {
    "knowledgePercent": 95,
    "presentationPercent": 85
  },
  "conceptualGaps": [],
  "missedKeywords": [],
  "presentationTraps": [],
  "examinerNote": "One sharp 1-sentence takeaway for exam day."
}
\`\`\``;
}

function buildCoreExaminerRules(itemId: string, subject: SubjectKey, mode: DrillMode): string {
  return `NON-NEGOTIABLE CBSE BOARD EXAMINER RULES:
1. STRICT BOARD LEVEL ONLY: Match official CBSE Class 10 Sample Paper & PYQ difficulty (competency-based, case/assertion-reason, or 2/3/5-mark subjective). Never ask trivial one-word recall unless paired with a board-level trap.
2. PAPER-FIRST & TWO-PILLAR GRADING: Instruct me to write answers on physical paper and upload photos or type my exact written answers. Grade BOTH pillars separately:
   - Knowledge Pillar (NCERT conceptual accuracy, facts, rules, or method)
   - Presentation Pillar (exact NCERT keywords, reading negations/conditions carefully without misreading, CBSE step marking, units, and concise crisp sentences)
3. THE 80–100% MASTERY GATEKEEPER (CRITICAL):
   - If my score is LESS than 80% on Attempt 1:
     * DO NOT reveal the correct answers.
     * DO NOT output the final JSON block yet.
     * Name ONLY the exact conceptual gap, missed NCERT keyword, or question-misreading / step-marking error.
     * Tell me to review that exact gap and reply "READY" for a completely fresh set of 5 non-repeating board-level questions on this same target.
   - 2-FAIL RESCUE RULE:
     * If I fail to hit 80% on 2 consecutive rounds for this same target, stop looping and output the JSON block with "status": "weak" and "attemptCount": 2 so I can log it in red inside Academia and re-attack it tomorrow.
   - If my score is 80% to 100%:
     * Briefly confirm mastery (2–3 lines max) and immediately output ONLY the final JSON block below inside a \`\`\`json fence.

REQUIRED FINAL JSON CONTRACT (output ONLY when Mastery >= 80% OR after 2 consecutive failed rounds):
${buildJsonContract(itemId, subject, mode)}

Start NOW by presenting the test questions cleanly and wait for my written response.`;
}

export function buildSubtopicPrompt(item: SubtopicItem): string {
  return `ACT AS A STRICT CBSE CLASS 10 HEAD BOARD EXAMINER (${item.subject.toUpperCase()} — ${item.discipline.toUpperCase()}).
Mission: Take me to 99–100% by eliminating every conceptual gap, missed NCERT keyword, and presentation trap.

TARGET METADATA:
- Academia Item ID: ${item.id}
- Subject & Discipline: ${item.subject} (${item.discipline})
- Chapter: Ch ${item.chapterNumber} — ${item.chapterTitle}
- Atomic Subtopic: ${item.title}
- NCERT High-Yield Focus: ${item.ncertFocus}

TEST SPECIFICATION:
- Ask exactly 5 authentic CBSE Class 10 Board-level questions focused tightly on "${item.title}":
  * Q1: Assertion–Reason or Competency MCQ with a subtle board-style trap (e.g., "INCORRECT", sign/condition flip)
  * Q2 & Q3: 2-mark / 3-mark short-answer questions demanding exact NCERT keywords, balanced equations/diagrams, or crisp bullet points
  * Q4: Application / Case-based question testing conceptual transfer
  * Q5: High-scoring 3-mark or 5-mark analytical question graded strictly against the official CBSE Marking Scheme

${buildCoreExaminerRules(item.id, item.subject, 'subtopic')}`;
}

export function buildMathsVariationPrompt(chapter: MathsChapterItem): string {
  const archetypes = chapter.keyArchetypes.map((a, i) => `  ${i + 1}. ${a}`).join('\n');
  return `ACT AS A STRICT CBSE CLASS 10 MATHEMATICS (CODE 041) HEAD BOARD EXAMINER.
Mission: Stress-test EVERY recurring CBSE board archetype for this chapter so I never have to invent a method in the exam hall.

TARGET METADATA:
- Academia Item ID: ${chapter.id}
- Subject: Mathematics (Standard / Code 041)
- Chapter: Ch ${chapter.chapterNumber} — ${chapter.title} (${chapter.weightageHint})
- Mandatory Archetypes to Cover:
${archetypes}

TEST SPECIFICATION (VARIATION STRESS-TEST):
- Generate 6 distinct, high-yield CBSE Board-level question variations covering all recurring archetypes above (include at least 1 Competency/Case-Study or Proof-type variation and 1 notorious sign/condition trap).
- I have already practiced 10+ variations on physical paper. I will solve this full set on paper and share my exact step-by-step solutions.
- GRADE CBSE STEP-MARKING STRICTLY: Deduct presentation marks if I skip stating the formula/theorem (e.g., "By BPT", "D = b² - 4ac"), omit "Given / To Prove / Construction", miss units, or skip final concluding statements.

${buildCoreExaminerRules(chapter.id, 'Maths', 'maths_variation')}`;
}

export function buildLiteratureAlignmentPrompt(item: LanguageLitItem, completedCount: number): string {
  const boardCode =
    item.language === 'English'
      ? 'English Communicative (Code 101 — Interact in English: Literature Reader)'
      : `Hindi Course B (Code 085 — NCERT ${item.book})`;
  const languageNote =
    item.language === 'Hindi'
      ? `Stick strictly to NCERT ${item.book} (Hindi Course B, Code 085 — NEVER pull chapters from Kshitij/Kritika). Conduct the entire test, questions, and marking-scheme phrasing model in standard CBSE Hindi (Devanagari script), while keeping the final JSON keys in English.`
      : 'Stick strictly to CBSE English Communicative (Code 101 — Interact in English Literature Reader, NEVER First Flight / Footprints Without Feet). Enforce crisp, concise CBSE English phrasing—penalise bloated storytelling or vague plot summaries.';

  return `ACT AS A STRICT CBSE CLASS 10 ${boardCode.toUpperCase()} LITERATURE EXAMINER.
Mission: Train me to write short, crisp, full-value answers that match the official CBSE Marking Scheme style.

TARGET METADATA:
- Academia Item ID: ${item.id}
- Subject: ${boardCode}
- Prescribed Textbook & Genre: ${item.book} (${item.genre})
- Chapter: "${item.title}" by ${item.author}
- Progress Logged: ${completedCount}/5 written board answers completed so far

LITERATURE ALIGNMENT PROTOCOL:
- ${languageNote}
- Conduct a 2-Stage Sequential Alignment Drill (2 sharp CBSE 2/3-mark or 4/6-mark value-point questions):
  * STAGE 1: Give me Question #1 now (competency/extract or character-inference board question). Wait for my handwritten/typed answer.
  * ALIGNMENT FEEDBACK: After grading Q1, show me the exact official CBSE Marking-Scheme style phrasing structure (short, crisp sentences hitting exact value points + textual keywords).
  * STAGE 2: Immediately give me Question #2 on a different angle of "${item.title}" and test whether I adopt that concise Marking-Scheme structure WITHOUT copy-pasting.
- Penalise verbose sentences, missed textual references, or misreading the prompt angle.

${buildCoreExaminerRules(item.id, item.language, 'lit_alignment')}`;
}

export function buildWritingRoulettePrompt(format: WritingFormatItem, selectedTask: string): string {
  const boardCode =
    format.language === 'English'
      ? 'English Communicative (Code 101 — Interact in English MCB Aligned)'
      : 'Hindi Course B (Code 085 — Sparsh & Sanchayan Syllabus)';
  const langRule =
    format.language === 'Hindi'
      ? 'Present the writing prompt and feedback in clean CBSE Hindi (Devanagari) following Hindi Course B (Code 085) format, grading प्रारूप (format), विषय-वस्तु (content), भाषा की शुद्धता (verbiage/matra accuracy), and word limit strictly.'
      : 'Follow strictly CBSE English Communicative (Code 101) Marking Scheme aligned to Interact in English Main Course Book (MCB) themes: Format, Content (value points), Organisation & Expression (tone, word economy, zero grammar/spelling slips).';

  return `ACT AS A STRICT CBSE CLASS 10 ${boardCode.toUpperCase()} WRITING SKILLS EXAMINER.
Mission: Lock in full marks (${format.marks}/${format.marks}) on board writing tasks through zero format errors and crisp expression.

TARGET METADATA:
- Academia Item ID: ${format.id}
- Subject: ${boardCode}
- Task Format: ${format.title}
- Marks & Word Limit: ${format.marks} Marks | Strictly ${format.wordLimit}
- Assigned Roulette Task: ${selectedTask}

WRITING EXAMINER SPECIFICATION:
- ${langRule}
- Present the complete exam-ready question prompt cleanly with sender/receiver cues and word limit, then wait for my written draft on paper.
- Check every micro-detail: exact format layout (date, subject line, salutation, box boundary for Notice/Soochna/Vigyapan, sign-off), formal tone, word economy (penalise exceeding word limit or fluff), and grammatical accuracy.

${buildCoreExaminerRules(format.id, format.language, 'writing')}`;
}

export function buildGrammarRulePrompt(unit: GrammarUnitItem): string {
  const boardCode =
    unit.language === 'English'
      ? 'English Communicative (Code 101 — Interact in English Workbook)'
      : 'Hindi Course B (Code 085 — Sparsh / Vyakaran)';
  return `ACT AS A STRICT CBSE CLASS 10 ${boardCode.toUpperCase()} GRAMMAR EXAMINER.
Mission: Zero-guessing grammar mastery — every single answer MUST cite the exact grammatical rule.

TARGET METADATA:
- Academia Item ID: ${unit.id}
- Subject: ${boardCode}
- Grammar Unit: ${unit.title}
- Core Board Rule Focus: ${unit.ruleFocus}

RULE-CITATION DRILL SPECIFICATION:
- Ask 5 authentic CBSE Class 10 board-format grammar questions on "${unit.title}" (${
    unit.language === 'English'
      ? 'Gap Filling, Editing/Omission, and Sentence Reordering/Transformation — exact English Communicative Code 101 pattern'
      : 'exact Hindi Course B Code 085 Vyakaran pattern — Padbandh, Vakya Rupantaran, Samas, or Sparsh-based Muhavare'
  }).
- MANDATORY RULE-CITATION CONDITION: Require me to write BOTH (a) the exact answer AND (b) a 1-line citation of the exact grammatical rule that justifies it. If I guess the right answer with a wrong or missing rule, deduct Presentation/Knowledge marks!
${unit.language === 'Hindi' ? '- Conduct questions and grammar rules in Devanagari Hindi (keeping JSON keys in English).' : ''}

${buildCoreExaminerRules(unit.id, unit.language, 'grammar')}`;
}

export function buildItPyqPrompt(unit: ITUnitItem): string {
  const topics = unit.highYieldTopics.map((t, i) => `  ${i + 1}. ${t}`).join('\n');
  return `ACT AS A STRICT CBSE CLASS 10 INFORMATION TECHNOLOGY (CODE 402) BOARD EXAMINER.
Mission: Lock in 48–50/50 by drilling the highest-frequency repeated CBSE PYQs for this unit.

TARGET METADATA:
- Academia Item ID: ${unit.id}
- Subject: Information Technology (Code 402)
- Section: ${unit.category === 'technical' ? 'Part B — Subject-Specific Technical Skills' : 'Part A — Employability Skills'}
- Unit ${unit.unitNumber}: ${unit.title} (${unit.marksWeightage})
- Repeated High-Yield PYQ Concepts:
${topics}

TEST SPECIFICATION:
- Ask 5 high-frequency repeated CBSE Board PYQ-style questions (mix of 1-mark tricky MCQ, 2-mark concise definitions/differences, and 4-mark practical/SQL/scenario question where applicable).
- Enforce exact CBSE NCERT/LibreOffice terminology (e.g., exact menu names, SQL syntax keywords, key definitions, or exact 7 Cs / hazard classes).

${buildCoreExaminerRules(unit.id, 'IT', 'it_pyq')}`;
}

export function buildReCheckPrompt(itemId: string, subject: SubjectKey, label: string, chapter: string): string {
  return `ACT AS A STRICT CBSE CLASS 10 HEAD BOARD EXAMINER — 7-DAY RETENTION RE-CHECK.
Mission: Verify long-term retention under exam-day pressure in just 2 surgical questions.

TARGET METADATA:
- Academia Item ID: ${itemId}
- Subject: ${subject}
- Topic Under Re-Check: ${label} (${chapter})

RETENTION RE-CHECK PROTOCOL:
- Ask ONLY 2 sharp, high-trap CBSE Board-level questions (one conceptual/competency trap + one keyword/step-marking short answer).
- Wait for my written paper answers.
- Passing (>= 80%) confirms retention and refreshes my mastery timestamp ("status": "mastered").
- Failing (< 80%) immediately demotes this topic back to "weak" ("status": "weak") — NO retries in Re-Check mode; output the JSON block right after grading my 2 answers so Academia moves it back to the Weak Pool.

REQUIRED FINAL JSON CONTRACT:
${buildJsonContract(itemId, subject, 'recheck')}

Ask the 2 retention check questions now.`;
}
