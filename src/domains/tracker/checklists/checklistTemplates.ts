/**
 * Static valid flat 1-level Checklist JSON format examples & AI conversion prompts
 * for shared JsonPromptImportModal ('both' | 'sections' | 'items').
 */

import type { JsonPromptMode } from '../io/JsonPromptImportModal';

export const CHECKLIST_FORMAT_EXAMPLES: Readonly<Record<JsonPromptMode, string>> = {
  both: JSON.stringify(
    {
      sections: [
        {
          title: 'Before Submitting',
          items: [
            { text: 'Verify all unit tests pass', checked: false },
            { text: 'Check formatting & lint', checked: false },
          ],
        },
        {
          title: 'Deployment Checks',
          items: [{ text: 'Confirm environment variables', checked: false }],
        },
      ],
      items: [{ text: 'Share release note', checked: false }],
    },
    null,
    2,
  ),
  sections: JSON.stringify(
    {
      sections: [
        {
          title: 'Packing Essentials',
          items: [
            { text: 'Charger & power bank', checked: false },
            { text: 'ID cards & tickets', checked: false },
          ],
        },
      ],
    },
    null,
    2,
  ),
  items: JSON.stringify(
    [
      { text: 'Review notes', checked: false },
      { text: 'Solve previous year paper', checked: false },
      { text: 'Pack admit card', checked: false },
    ],
    null,
    2,
  ),
};

export const CHECKLIST_AI_PROMPTS: Readonly<Record<JsonPromptMode, string>> = {
  both: `Convert the text below into ONLY valid raw JSON for a flat 1-level checklist with "sections" AND ungrouped "items".

STRICT RULES:
1. Return ONLY raw JSON. No markdown code fences, explanations, or commentary.
2. Top-level object: { "sections": [{ "title": "...", "items": [{ "text": "...", "checked": false }] }], "items": [{ "text": "...", "checked": false }] }.
3. NO nested sub-sections, NO durations, NO extra fields.

SOURCE TEXT:
<<< PASTE TEXT HERE >>>`,
  sections: `Convert the text below into ONLY valid raw JSON containing flat 1-level checklist "sections".

STRICT RULES:
1. Return ONLY raw JSON. No markdown code fences, explanations, or commentary.
2. Top-level object: { "sections": [{ "title": "Section Title", "items": [{ "text": "...", "checked": false }] }] }.
3. NO nested sub-sections and NO duration fields.

SOURCE TEXT:
<<< PASTE TEXT HERE >>>`,
  items: `Convert the text below into ONLY valid raw JSON array of flat checklist items.

STRICT RULES:
1. Return ONLY raw JSON. No markdown code fences, explanations, or commentary.
2. Top-level array: [{ "text": "Item text", "checked": false }].

SOURCE TEXT:
<<< PASTE TEXT HERE >>>`,
};
