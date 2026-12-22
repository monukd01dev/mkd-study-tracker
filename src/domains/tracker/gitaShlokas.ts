/**
 * Curated Bhagavad Gita shlokas focused on mind control, steady effort,
 * and student discipline. Used in Settings -> Header Mottos Manager.
 */

export type ShlokaTheme = 'mind' | 'effort' | 'student';

export interface GitaShloka {
  readonly id: string;
  readonly verse: string;
  readonly themeTag: ShlokaTheme;
  readonly devanagari: string;
  readonly meaning: string;
}

export const SHLOKA_THEMES: readonly { id: 'all' | ShlokaTheme; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'mind', label: 'Mind Control' },
  { id: 'effort', label: 'Hard Work' },
  { id: 'student', label: 'Students' },
];

export const GITA_SHLOKAS: readonly GitaShloka[] = [
  {
    id: 'bg-2-47',
    verse: 'BG 2.47',
    themeTag: 'effort',
    devanagari: 'कर्मण्येवाधिकारस्ते मा फलेषु कदाचन',
    meaning: 'Focus wholeheartedly on your effort, never clinging to the outcome.',
  },
  {
    id: 'bg-6-5',
    verse: 'BG 6.5',
    themeTag: 'mind',
    devanagari: 'उद्धरेदात्मनात्मानं नात्मानमवसादयेत्',
    meaning: 'Elevate yourself by your own mind; do not let yourself sink.',
  },
  {
    id: 'bg-6-6',
    verse: 'BG 6.6',
    themeTag: 'mind',
    devanagari: 'बन्धुरात्मात्मनस्तस्य येनात्मैवात्मना जितः',
    meaning: 'For one who has mastered the mind, the mind is the greatest friend.',
  },
  {
    id: 'bg-6-26',
    verse: 'BG 6.26',
    themeTag: 'mind',
    devanagari: 'यतो यतो निश्चरति मनश्चञ्चलमस्थिरम्',
    meaning: 'Whenever the restless mind wanders, gently bring it back under control.',
  },
  {
    id: 'bg-6-35',
    verse: 'BG 6.35',
    themeTag: 'student',
    devanagari: 'अभ्यासेन तु कौन्तेय वैराग्येण च गृह्यते',
    meaning: 'The restless mind is mastered through steady practice and detachment.',
  },
  {
    id: 'bg-4-39',
    verse: 'BG 4.39',
    themeTag: 'student',
    devanagari: 'श्रद्धावाँल्लभते ज्ञानं तत्परः संयतेन्द्रियः',
    meaning: 'The dedicated, disciplined learner with faith attains true knowledge.',
  },
  {
    id: 'bg-3-8',
    verse: 'BG 3.8',
    themeTag: 'student',
    devanagari: 'नियतं कुरु कर्म त्वं कर्म ज्यायो ह्यकर्मणः',
    meaning: 'Perform your chosen duty consistently; action is always greater than inaction.',
  },
  {
    id: 'bg-18-48',
    verse: 'BG 18.48',
    themeTag: 'effort',
    devanagari: 'सहजं कर्म कौन्तेय सदोषमपि न त्यजेत्',
    meaning: 'Do not abandon your natural work even when it seems imperfect or hard.',
  },
  {
    id: 'bg-2-50',
    verse: 'BG 2.50',
    themeTag: 'effort',
    devanagari: 'योगः कर्मसु कौशलम्',
    meaning: 'True yoga is excellence and composure in action.',
  },
];

