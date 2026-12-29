/**
 * Static valid flat 1-level JSON format examples & strict AI prompts for all three
 * import modes: 'both' (Sections + Subtasks), 'sections' (Sections Only), 'subtasks' (Subtasks Only).
 */

export type JsonImportKind = 'both' | 'sections' | 'subtasks';

export const IMPORT_FORMAT_EXAMPLES: Readonly<Record<JsonImportKind, string>> = {
  both: JSON.stringify(
    {
      sections: [
        {
          title: 'Module 1: Foundations',
          subtasks: [
            { title: 'Lecture 1: Overview', durationMinutes: 35, url: 'https://youtube.com/watch?v=example1' },
            { title: 'Lecture 2: Core Concepts', durationMinutes: 50 },
          ],
        },
        {
          title: 'Module 2: Practice Lab',
          subtasks: [{ title: 'Lab Exercise 1', durationMinutes: 40 }],
        },
      ],
      subtasks: [{ title: 'Final Revision Checklist', durationMinutes: 30 }],
    },
    null,
    2,
  ),
  sections: JSON.stringify(
    {
      sections: [
        {
          title: 'Module 1: Foundations',
          subtasks: [
            { title: 'Lecture 1: Overview', durationMinutes: 35, url: 'https://youtube.com/watch?v=example1' },
            { title: 'Lecture 2: Core Concepts', durationMinutes: 50 },
          ],
        },
        {
          title: 'Module 2: Practice Lab',
          subtasks: [{ title: 'Lab Exercise 1', durationMinutes: 40 }],
        },
      ],
    },
    null,
    2,
  ),
  subtasks: JSON.stringify(
    [
      { title: 'Lecture 1: Overview', durationMinutes: 35, url: 'https://youtube.com/watch?v=example1' },
      { title: 'Lecture 2: Core Concepts', durationMinutes: 50 },
      { title: 'Final Revision Checklist', durationMinutes: 30 },
    ],
    null,
    2,
  ),
};

export const IMPORT_AI_PROMPTS: Readonly<Record<JsonImportKind, string>> = {
  both: `Convert the text below into ONLY valid raw JSON with flat 1-level "sections" AND ungrouped "subtasks".

STRICT RULES:
1. Return ONLY raw JSON. No markdown code fences, explanations, or commentary.
2. Top-level object: { "sections": [{ "title": "...", "subtasks": [...] }], "subtasks": [...] }.
3. NO nested sub-sections! Do NOT output "childrenSections".
4. Each subtask: { "title": string, "durationMinutes": integer >= 0, "url"?: "https://..." }.

SOURCE TEXT:
<<< PASTE TEXT HERE >>>`,
  sections: `Convert the text below into ONLY valid raw JSON containing flat 1-level "sections".

STRICT RULES:
1. Return ONLY raw JSON. No markdown code fences, explanations, or commentary.
2. Top-level object: { "sections": [{ "title": "Section Name", "subtasks": [...] }] }.
3. NO nested sub-sections! Do NOT output "childrenSections".
4. Each subtask: { "title": string, "durationMinutes": integer >= 0, "url"?: "https://..." }.

SOURCE TEXT:
<<< PASTE TEXT HERE >>>`,
  subtasks: `Convert the text below into ONLY valid raw JSON array of flat subtasks.

STRICT RULES:
1. Return ONLY raw JSON. No markdown code fences, explanations, or commentary.
2. Top-level array: [{ "title": string, "durationMinutes": integer >= 0, "url"?: "https://..." }].
3. Convert HH:MM:SS or decimal hours to integer base-60 minutes.

SOURCE TEXT:
<<< PASTE TEXT HERE >>>`,
};

export const NESTED_SUBTASK_FORMAT_EXAMPLE = IMPORT_FORMAT_EXAMPLES.both;
export const AI_CONVERSION_PROMPT = IMPORT_AI_PROMPTS.both;
