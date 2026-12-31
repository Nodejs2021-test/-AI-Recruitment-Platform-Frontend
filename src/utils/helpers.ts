import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { MAX_RESUME_SIZE_BYTES, MAX_STARS } from './constants.js';

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

const readBody = (error: any) => error?.data ?? error?.response?.data;

/** The server's own explanation, or the fallback. Works for RTK Query and axios errors. */
export const getApiErrorMessage = (error: any, fallback: string): string => {
  const message = readBody(error)?.error;
  return typeof message === 'string' && message ? message : fallback;
};

/** True when the AI provider failed, as opposed to the connection or the request itself. */
export const isAiError = (error: any): boolean => String(readBody(error)?.code ?? '').startsWith('AI_');

/** Explains why a CV file cannot be used, or returns null when it can. */
export function getResumeFileError(file: File): string | null {
  const extension = file.name.split('.').pop()?.toLowerCase();
  if (!extension || !['pdf', 'doc', 'docx'].includes(extension)) {
    return 'Choose a PDF, DOC, or DOCX file.';
  }
  if (file.size === 0) {
    return 'The selected resume is empty.';
  }
  if (file.size > MAX_RESUME_SIZE_BYTES) {
    return 'Resume must be 10 MB or smaller.';
  }
  return null;
}

const POINTS_PER_STAR = 2; // ratings are stored out of 10

export const toStars = (rating?: number | null) => (rating ? Math.min(MAX_STARS, Math.max(1, Math.round(rating / POINTS_PER_STAR))) : 0);
export const toRating = (stars: number) => stars * POINTS_PER_STAR;

/** Some lists arrive as JSON text. Returns null when the value is neither. */
export const parseList = (value: unknown): string[] | null => {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string') return null;
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

/** Required skills arrive as a list, a JSON list or comma separated text. */
export const parseSkillList = (value: unknown): string[] => {
  const list = parseList(value);
  if (list) return list;
  return typeof value !== 'string' ? [] : value.split(',').map((skill) => skill.trim()).filter(Boolean);
};

const TIME_UNITS = [['year', 31_536_000], ['month', 2_592_000], ['week', 604_800], ['day', 86_400], ['hour', 3_600], ['minute', 60]] as const;

/** For example "3 days ago". */
export function formatTimeAgo(date: string): string {
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  const unit = TIME_UNITS.find(([, length]) => seconds >= length);
  if (!unit) return 'just now';
  const count = Math.floor(seconds / unit[1]);
  return `${count} ${unit[0]}${count === 1 ? '' : 's'} ago`;
}
