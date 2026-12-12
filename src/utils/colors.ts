import type { TeamColorKey } from '../types/game';

export interface TeamColorTheme {
  key: TeamColorKey;
  label: string;
  hex: string;
  // Active container & border styling
  activeBorder: string;
  activeRing: string;
  activeHeaderBg: string;
  activeHeaderText: string;
  activeSoftBg: string;
  // Submit button & primary accent
  submitBg: string;
  submitHover: string;
  submitText: string;
  // Text & turn indicator
  accentText: string;
  barFill: string;
  swatchBg: string;
  inputBorder: string;
  turnBannerBg: string;
  turnBannerText: string;
}

export const TEAM_COLOR_THEMES: Record<TeamColorKey, TeamColorTheme> = {
  red: {
    key: 'red',
    label: 'Koral Merah',
    hex: '#E11D48',
    activeBorder: 'border-rose-500',
    activeRing: 'ring-4 ring-rose-500/20',
    activeHeaderBg: 'bg-gradient-to-r from-rose-500 to-red-500',
    activeHeaderText: 'text-white',
    activeSoftBg: 'bg-rose-50/80',
    submitBg: 'bg-rose-500',
    submitHover: 'hover:bg-rose-600 active:bg-rose-700',
    submitText: 'text-white',
    accentText: 'text-rose-600',
    barFill: 'bg-rose-500',
    swatchBg: 'bg-rose-500',
    inputBorder: 'border-rose-400',
    turnBannerBg: 'bg-rose-500',
    turnBannerText: 'text-white',
  },
  blue: {
    key: 'blue',
    label: 'Biru Cerah',
    hex: '#2563EB',
    activeBorder: 'border-blue-500',
    activeRing: 'ring-4 ring-blue-500/20',
    activeHeaderBg: 'bg-gradient-to-r from-blue-500 to-indigo-600',
    activeHeaderText: 'text-white',
    activeSoftBg: 'bg-sky-50/80',
    submitBg: 'bg-blue-600',
    submitHover: 'hover:bg-blue-700 active:bg-blue-800',
    submitText: 'text-white',
    accentText: 'text-blue-600',
    barFill: 'bg-blue-500',
    swatchBg: 'bg-blue-500',
    inputBorder: 'border-blue-400',
    turnBannerBg: 'bg-blue-600',
    turnBannerText: 'text-white',
  },
  green: {
    key: 'green',
    label: 'Hijau Mint',
    hex: '#059669',
    activeBorder: 'border-emerald-500',
    activeRing: 'ring-4 ring-emerald-500/20',
    activeHeaderBg: 'bg-gradient-to-r from-emerald-500 to-teal-500',
    activeHeaderText: 'text-white',
    activeSoftBg: 'bg-emerald-50/80',
    submitBg: 'bg-emerald-600',
    submitHover: 'hover:bg-emerald-700 active:bg-emerald-800',
    submitText: 'text-white',
    accentText: 'text-emerald-700',
    barFill: 'bg-emerald-500',
    swatchBg: 'bg-emerald-500',
    inputBorder: 'border-emerald-400',
    turnBannerBg: 'bg-emerald-600',
    turnBannerText: 'text-white',
  },
  amber: {
    key: 'amber',
    label: 'Kuning Cerah',
    hex: '#D97706',
    activeBorder: 'border-amber-500',
    activeRing: 'ring-4 ring-amber-500/20',
    activeHeaderBg: 'bg-gradient-to-r from-amber-500 to-orange-500',
    activeHeaderText: 'text-white',
    activeSoftBg: 'bg-amber-50/80',
    submitBg: 'bg-amber-500',
    submitHover: 'hover:bg-amber-600 active:bg-amber-700',
    submitText: 'text-white',
    accentText: 'text-amber-700',
    barFill: 'bg-amber-500',
    swatchBg: 'bg-amber-500',
    inputBorder: 'border-amber-400',
    turnBannerBg: 'bg-amber-500',
    turnBannerText: 'text-white',
  },
  violet: {
    key: 'violet',
    label: 'Ungu Cerah',
    hex: '#7C3AED',
    activeBorder: 'border-violet-500',
    activeRing: 'ring-4 ring-violet-500/20',
    activeHeaderBg: 'bg-gradient-to-r from-violet-500 to-indigo-500',
    activeHeaderText: 'text-white',
    activeSoftBg: 'bg-violet-50/80',
    submitBg: 'bg-violet-600',
    submitHover: 'hover:bg-violet-700 active:bg-violet-800',
    submitText: 'text-white',
    accentText: 'text-violet-700',
    barFill: 'bg-violet-500',
    swatchBg: 'bg-violet-500',
    inputBorder: 'border-violet-400',
    turnBannerBg: 'bg-violet-600',
    turnBannerText: 'text-white',
  },
  teal: {
    key: 'teal',
    label: 'Toska Segar',
    hex: '#0D9488',
    activeBorder: 'border-teal-500',
    activeRing: 'ring-4 ring-teal-500/20',
    activeHeaderBg: 'bg-gradient-to-r from-teal-500 to-cyan-600',
    activeHeaderText: 'text-white',
    activeSoftBg: 'bg-teal-50/80',
    submitBg: 'bg-teal-600',
    submitHover: 'hover:bg-teal-700 active:bg-teal-800',
    submitText: 'text-white',
    accentText: 'text-teal-700',
    barFill: 'bg-teal-500',
    swatchBg: 'bg-teal-500',
    inputBorder: 'border-teal-400',
    turnBannerBg: 'bg-teal-600',
    turnBannerText: 'text-white',
  },
};

export const TEAM_COLOR_LIST: TeamColorKey[] = [
  'red',
  'blue',
  'green',
  'amber',
  'violet',
  'teal',
];
