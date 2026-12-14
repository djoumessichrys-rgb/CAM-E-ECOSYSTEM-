import type { Language } from '../types';

export interface DeliveryDayGroup<T> {
  dayKey: string; // Local 'YYYY-MM-DD' or 'none'
  label: string;
  shortLabel: string;
  items: T[];
}

/**
 * Returns local calendar day key 'YYYY-MM-DD' for an ISO timestamp.
 */
export function getDeliveryDayKey(isoDate?: string | null): string {
  if (!isoDate) return 'none';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return 'none';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getTodayAndYesterdayKeys(): { todayKey: string; yesterdayKey: string; currentYear: number } {
  const now = new Date();
  const todayKey = getDeliveryDayKey(now.toISOString());
  const yest = new Date(now);
  yest.setDate(now.getDate() - 1);
  const yesterdayKey = getDeliveryDayKey(yest.toISOString());
  return { todayKey, yesterdayKey, currentYear: now.getFullYear() };
}

function parseDayKeyToLocalDate(dayKey: string): Date {
  const [y, m, d] = dayKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

/**
 * Full human-readable label for a delivery day divider pill.
 * e.g. "Aujourd'hui", "Hier", "Vendredi 27 novembre", "14 oct. 2025"
 */
export function formatDeliveryDayLabel(dayKey: string, lang: Language): string {
  if (dayKey === 'none') {
    return lang === 'fr' ? 'Autres membres' : 'Other members';
  }

  const { todayKey, yesterdayKey, currentYear } = getTodayAndYesterdayKeys();
  if (dayKey === todayKey) return lang === 'fr' ? "Aujourd'hui" : 'Today';
  if (dayKey === yesterdayKey) return lang === 'fr' ? 'Hier' : 'Yesterday';

  const date = parseDayKeyToLocalDate(dayKey);
  const diffDays = Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24));
  const locale = lang === 'fr' ? 'fr-FR' : 'en-GB';

  let formatted: string;
  if (diffDays >= 0 && diffDays < 7) {
    formatted = date.toLocaleDateString(locale, {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
  } else if (date.getFullYear() === currentYear) {
    formatted = date.toLocaleDateString(locale, {
      weekday: 'short',
      day: 'numeric',
      month: 'long',
    });
  } else {
    formatted = date.toLocaleDateString(locale, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }

  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

/**
 * Compact label for day-filter chips and sidebar badges.
 */
export function formatShortDayTag(dayKey: string, lang: Language): string {
  if (dayKey === 'none') return lang === 'fr' ? 'Nouveau' : 'New';

  const { todayKey, yesterdayKey, currentYear } = getTodayAndYesterdayKeys();
  if (dayKey === todayKey) return lang === 'fr' ? "Aujourd'hui" : 'Today';
  if (dayKey === yesterdayKey) return lang === 'fr' ? 'Hier' : 'Yesterday';

  const date = parseDayKeyToLocalDate(dayKey);
  const locale = lang === 'fr' ? 'fr-FR' : 'en-GB';

  if (date.getFullYear() === currentYear) {
    return date.toLocaleDateString(locale, { day: 'numeric', month: 'short' });
  }
  return date.toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: '2-digit' });
}

/**
 * Formats a conversation card's timestamp with its day of delivery context.
 */
export function formatConversationTimestamp(isoDate: string | null | undefined, lang: Language): string {
  if (!isoDate) return '';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '';
  const dayKey = getDeliveryDayKey(isoDate);
  const { todayKey, yesterdayKey } = getTodayAndYesterdayKeys();
  const timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  if (dayKey === todayKey) return timeStr;
  if (dayKey === yesterdayKey) return `${lang === 'fr' ? 'Hier' : 'Yesterday'} • ${timeStr}`;
  return formatShortDayTag(dayKey, lang);
}

/**
 * Classifies chat messages chronologically into local day-of-delivery groups (oldest day first).
 */
export function groupMessagesByDeliveryDay<T extends { created_at: string }>(
  messages: T[],
  lang: Language
): DeliveryDayGroup<T>[] {
  const orderedKeys: string[] = [];
  const buckets = new Map<string, T[]>();

  for (const msg of messages) {
    const key = getDeliveryDayKey(msg.created_at);
    if (!buckets.has(key)) {
      buckets.set(key, []);
      orderedKeys.push(key);
    }
    buckets.get(key)!.push(msg);
  }

  return orderedKeys.map((dayKey) => ({
    dayKey,
    label: formatDeliveryDayLabel(dayKey, lang),
    shortLabel: formatShortDayTag(dayKey, lang),
    items: buckets.get(dayKey) || [],
  }));
}

/**
 * Classifies sidebar conversations by their latest message delivery day (newest day first,
 * with unstarted contacts grouped at the end).
 */
export function groupConversationsByDeliveryDay<T>(
  items: T[],
  getIsoDate: (item: T) => string | null | undefined,
  lang: Language
): DeliveryDayGroup<T>[] {
  const orderedKeys: string[] = [];
  const buckets = new Map<string, T[]>();

  for (const item of items) {
    const key = getDeliveryDayKey(getIsoDate(item));
    if (!buckets.has(key)) {
      buckets.set(key, []);
      orderedKeys.push(key);
    }
    buckets.get(key)!.push(item);
  }

  // Keep dated delivery buckets newest-first, and put 'none' (no messages yet) at the end
  orderedKeys.sort((a, b) => {
    if (a === 'none') return 1;
    if (b === 'none') return -1;
    return b.localeCompare(a);
  });

  return orderedKeys.map((dayKey) => ({
    dayKey,
    label:
      dayKey === 'none'
        ? lang === 'fr'
          ? 'Démarrer une nouvelle discussion'
          : 'Start a new conversation'
        : formatDeliveryDayLabel(dayKey, lang),
    shortLabel: formatShortDayTag(dayKey, lang),
    items: buckets.get(dayKey) || [],
  }));
}
