import React from 'react';
import type { SubjectKey, ThemeSubjectKey } from '../types/academia';

export interface SubjectThemeMeta {
  themeKey: ThemeSubjectKey;
  subjectKey: SubjectKey | 'All';
  label: string;
  short: string;
  subtitle: string;
  rollLabel: string;
  accentHex: string;
  rgb: [number, number, number];
  accentPalette: string[];
  hasSubFilters: boolean;
}

export const SUBJECT_THEME_MAP: Record<ThemeSubjectKey, SubjectThemeMeta> = {
  all: {
    themeKey: 'all',
    subjectKey: 'All',
    label: 'All Subjects',
    short: 'All',
    subtitle: 'Full Class 10 CBSE mix',
    rollLabel: 'Roll Random Topic',
    accentHex: '#5b3fb3',
    rgb: [91, 63, 179],
    accentPalette: ['#5b3fb3', '#157a4c', '#b54c1e', '#2751b8', '#a33262', '#b86b0b', '#0f766e'],
    hasSubFilters: false,
  },
  science: {
    themeKey: 'science',
    subjectKey: 'Science',
    label: 'Science',
    short: 'Science',
    subtitle: 'Physics, Chemistry & Biology',
    rollLabel: 'Roll Random Topic',
    accentHex: '#157a4c',
    rgb: [21, 122, 76],
    accentPalette: ['#157a4c', '#34a86f', '#8bd4ad', '#f0b429'],
    hasSubFilters: true,
  },
  sst: {
    themeKey: 'sst',
    subjectKey: 'SST',
    label: 'SST',
    short: 'SST',
    subtitle: 'History, Geography, Civics & Eco',
    rollLabel: 'Roll Random Topic',
    accentHex: '#b54c1e',
    rgb: [181, 76, 30],
    accentPalette: ['#b54c1e', '#dc7541', '#f0b088', '#3c7a89'],
    hasSubFilters: true,
  },
  math: {
    themeKey: 'math',
    subjectKey: 'Maths',
    label: 'Maths',
    short: 'Maths',
    subtitle: '14 CBSE Standard Chapters',
    rollLabel: 'Roll Random Chapter',
    accentHex: '#2751b8',
    rgb: [39, 81, 184],
    accentPalette: ['#2751b8', '#4f7ae0', '#96b4f7', '#e68a2e'],
    hasSubFilters: false,
  },
  english: {
    themeKey: 'english',
    subjectKey: 'English',
    label: 'English (101)',
    short: 'English',
    subtitle: 'Literature, Writing & Grammar',
    rollLabel: 'Roll Random Topic',
    accentHex: '#a33262',
    rgb: [163, 50, 98],
    accentPalette: ['#a33262', '#cf5c8c', '#f2b1cb', '#e89b3c'],
    hasSubFilters: true,
  },
  hindi: {
    themeKey: 'hindi',
    subjectKey: 'Hindi',
    label: 'Hindi (B)',
    short: 'Hindi',
    subtitle: 'Sparsh, Sanchayan, Writing & Vyakaran',
    rollLabel: 'Roll Random Topic',
    accentHex: '#b86b0b',
    rgb: [184, 107, 11],
    accentPalette: ['#b86b0b', '#e08e26', '#f7cb88', '#b54c1e'],
    hasSubFilters: true,
  },
  it: {
    themeKey: 'it',
    subjectKey: 'IT',
    label: 'IT (402)',
    short: 'IT 402',
    subtitle: 'Technical & Employability Units',
    rollLabel: 'Roll Random Unit',
    accentHex: '#0f766e',
    rgb: [15, 118, 110],
    accentPalette: ['#0f766e', '#26a399', '#8ed9d2', '#e69b2e'],
    hasSubFilters: true,
  },
};

export const ORDERED_SUBJECT_THEMES: Exclude<ThemeSubjectKey, 'all'>[] = [
  'science',
  'sst',
  'math',
  'english',
  'hindi',
  'it',
];

export const DROPDOWN_SUBJECT_ORDER: ThemeSubjectKey[] = [
  'science',
  'sst',
  'math',
  'english',
  'hindi',
  'it',
  'all',
];

export const DASHBOARD_DROPDOWN_ORDER: ThemeSubjectKey[] = [
  'all',
  'science',
  'sst',
  'math',
  'english',
  'hindi',
  'it',
];

export function subjectKeyToThemeKey(subject: SubjectKey): Exclude<ThemeSubjectKey, 'all'> {
  switch (subject) {
    case 'Science':
      return 'science';
    case 'SST':
      return 'sst';
    case 'Maths':
      return 'math';
    case 'English':
      return 'english';
    case 'Hindi':
      return 'hindi';
    case 'IT':
      return 'it';
  }
}

export function themeKeyToSubjectKey(theme: Exclude<ThemeSubjectKey, 'all'>): SubjectKey {
  switch (theme) {
    case 'science':
      return 'Science';
    case 'sst':
      return 'SST';
    case 'math':
      return 'Maths';
    case 'english':
      return 'English';
    case 'hindi':
      return 'Hindi';
    case 'it':
      return 'IT';
  }
}

export function SubjectIcon({
  themeKey,
  size = 16,
}: {
  themeKey: ThemeSubjectKey;
  size?: number;
}): React.ReactElement {
  switch (themeKey) {
    case 'science':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 3h6" />
          <path d="M10 3v6.5L5.2 18a2 2 0 0 0 1.73 3h10.14a2 2 0 0 0 1.73-3L14 9.5V3" />
          <path d="M7.5 15h9" />
        </svg>
      );
    case 'sst':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M3.6 9h16.8" />
          <path d="M3.6 15h16.8" />
          <path d="M12 3a13 13 0 0 0 0 18" />
          <path d="M12 3a13 13 0 0 1 0 18" />
        </svg>
      );
    case 'math':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 19 20 5" />
          <path d="M5 7h5" />
          <path d="M7.5 4.5v5" />
          <path d="M14 17.5h5.5" />
          <path d="M14 14.5h5.5" />
        </svg>
      );
    case 'english':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
          <path d="m15 5 4 4" />
        </svg>
      );
    case 'hindi':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
          <path d="M8 7h8" />
          <path d="M8 11h6" />
        </svg>
      );
    case 'it':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="4" width="18" height="12" rx="2" />
          <path d="M8 20h8" />
          <path d="M12 16v4" />
          <path d="m9 9-2 2 2 2" />
          <path d="m15 9 2 2-2 2" />
        </svg>
      );
    case 'all':
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3 14.3 9.2 20.5 11.5 14.3 13.8 12 20 9.7 13.8 3.5 11.5 9.7 9.2 12 3Z" />
        </svg>
      );
  }
}

export function SubjectWatermark({ themeKey }: { themeKey: ThemeSubjectKey }): React.ReactElement {
  switch (themeKey) {
    case 'science':
      return (
        <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
          <ellipse cx="60" cy="60" rx="48" ry="18" transform="rotate(30 60 60)" />
          <ellipse cx="60" cy="60" rx="48" ry="18" transform="rotate(-30 60 60)" />
          <ellipse cx="60" cy="60" rx="48" ry="18" transform="rotate(90 60 60)" />
          <circle cx="60" cy="60" r="6" fill="currentColor" />
        </svg>
      );
    case 'sst':
      return (
        <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
          <circle cx="60" cy="60" r="46" />
          <path d="M60 14v92M14 60h92" />
          <polygon points="60,26 69,60 60,94 51,60" fill="currentColor" fillOpacity="0.35" />
        </svg>
      );
    case 'math':
      return (
        <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
          <polygon points="60,16 104,94 16,94" />
          <circle cx="60" cy="68" r="24" />
          <path d="M60 16v78" />
        </svg>
      );
    case 'english':
      return (
        <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
          <path d="M94 22C66 24 38 48 26 94c24-8 46-24 58-46" />
          <path d="M26 94 74 46" />
          <circle cx="60" cy="60" r="44" strokeDasharray="4 7" />
        </svg>
      );
    case 'hindi':
      return (
        <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
          <rect x="24" y="20" width="72" height="80" rx="10" />
          <path d="M38 40h44M38 56h44M38 72h30" />
          <circle cx="60" cy="20" r="6" fill="currentColor" fillOpacity="0.3" />
        </svg>
      );
    case 'it':
      return (
        <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
          <polygon points="60,14 100,37 100,83 60,106 20,83 20,37" />
          <polygon points="60,32 84,46 84,74 60,88 36,74 36,46" strokeDasharray="4 5" />
          <circle cx="60" cy="60" r="8" fill="currentColor" fillOpacity="0.4" />
        </svg>
      );
    case 'all':
    default:
      return (
        <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
          <path d="M60 12 72 48 108 60 72 72 60 108 48 72 12 60 48 48Z" />
          <circle cx="60" cy="60" r="14" />
        </svg>
      );
  }
}

export const SUBJECT_ICON_SVG_STRINGS: Record<ThemeSubjectKey, string> = {
  science:
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6"/><path d="M10 3v6.5L5.2 18a2 2 0 0 0 1.73 3h10.14a2 2 0 0 0 1.73-3L14 9.5V3"/><path d="M7.5 15h9"/></svg>',
  sst:
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8"/><path d="M3.6 15h16.8"/><path d="M12 3a13 13 0 0 0 0 18"/><path d="M12 3a13 13 0 0 1 0 18"/></svg>',
  math:
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19 20 5"/><path d="M5 7h5"/><path d="M7.5 4.5v5"/><path d="M14 17.5h5.5"/><path d="M14 14.5h5.5"/></svg>',
  english:
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>',
  hindi:
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/><path d="M8 7h8"/><path d="M8 11h6"/></svg>',
  it:
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8"/><path d="M12 16v4"/><path d="m9 9-2 2 2 2"/><path d="m15 9 2 2-2 2"/></svg>',
  all:
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 14.3 9.2 20.5 11.5 14.3 13.8 12 20 9.7 13.8 3.5 11.5 9.7 9.2 12 3Z"/></svg>',
};

export const SUBJECT_WATERMARK_SVG_STRINGS: Record<ThemeSubjectKey, string> = {
  science:
    '<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><ellipse cx="60" cy="60" rx="48" ry="18" transform="rotate(30 60 60)"/><ellipse cx="60" cy="60" rx="48" ry="18" transform="rotate(-30 60 60)"/><ellipse cx="60" cy="60" rx="48" ry="18" transform="rotate(90 60 60)"/><circle cx="60" cy="60" r="6" fill="currentColor"/></svg>',
  sst:
    '<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><circle cx="60" cy="60" r="46"/><path d="M60 14v92M14 60h92"/><polygon points="60,26 69,60 60,94 51,60" fill="currentColor" fill-opacity="0.35"/></svg>',
  math:
    '<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><polygon points="60,16 104,94 16,94"/><circle cx="60" cy="68" r="24"/><path d="M60 16v78"/></svg>',
  english:
    '<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M94 22C66 24 38 48 26 94c24-8 46-24 58-46"/><path d="M26 94 74 46"/><circle cx="60" cy="60" r="44" stroke-dasharray="4 7"/></svg>',
  hindi:
    '<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><rect x="24" y="20" width="72" height="80" rx="10"/><path d="M38 40h44M38 56h44M38 72h30"/><circle cx="60" cy="20" r="6" fill="currentColor" fill-opacity="0.3"/></svg>',
  it:
    '<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><polygon points="60,14 100,37 100,83 60,106 20,83 20,37"/><polygon points="60,32 84,46 84,74 60,88 36,74 36,46" stroke-dasharray="4 5"/><circle cx="60" cy="60" r="8" fill="currentColor" fill-opacity="0.4"/></svg>',
  all:
    '<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M60 12 72 48 108 60 72 72 60 108 48 72 12 60 48 48Z"/><circle cx="60" cy="60" r="14"/></svg>',
};
