import { safeStorage } from './safeStorage';
import type { Language } from '../types';

export interface EmojiCategory {
  id: string;
  icon: string;
  labelFr: string;
  labelEn: string;
  emojis: string[];
}

export const EMOJI_CATEGORIES: EmojiCategory[] = [
  {
    id: 'smileys',
    icon: '😀',
    labelFr: 'Visages',
    labelEn: 'Smileys',
    emojis: [
      '😀', '😁', '😂', '🤣', '😊', '😍', '🥰', '😘',
      '😎', '🤩', '🥳', '😇', '🤔', '🤗', '😅', '😉',
      '😌', '😏', '😮', '😢', '😭', '😤', '🤯', '😴',
    ],
  },
  {
    id: 'gestures',
    icon: '👋',
    labelFr: 'Gestes',
    labelEn: 'Gestures',
    emojis: [
      '👋', '👍', '👎', '👏', '🙌', '🤝', '🙏', '💪',
      '✊', '✌️', '👌', '🤙', '🫶', '🫡', '🤞', '👀',
      '🎉', '🔥', '💯', '⚡', '✨', '🌟', '💥', '🏆',
    ],
  },
  {
    id: 'love',
    icon: '❤️',
    labelFr: 'Amour',
    labelEn: 'Love',
    emojis: [
      '❤️', '🧡', '💛', '💚', '💙', '💜', '🤍', '🖤',
      '💖', '💘', '💝', '💞', '💓', '🌹', '💐', '🌻',
      '☀️', '🌈', '🦋', '🍀', '🕊️', '👑', '💎', '🎶',
    ],
  },
  {
    id: 'cameroon',
    icon: '🇨🇲',
    labelFr: 'Cameroun',
    labelEn: 'Cameroon',
    emojis: [
      '🇨🇲', '🦁', '⚽', '🥁', '🪘', '🌴', '🍍', '🥭',
      '🍌', '🌽', '🍗', '🐟', '🍲', '☕', '🚲', '🏍️',
      '🚕', '✈️', '🏠', '🌍', '🎓', '📚', '💼', '💰',
    ],
  },
  {
    id: 'work',
    icon: '💼',
    labelFr: 'Business',
    labelEn: 'Work',
    emojis: [
      '💼', '📱', '💻', '📞', '📧', '📅', '⏰', '📍',
      '🧾', '💳', '💵', '📈', '✅', '❌', '⚠️', '🔔',
      '🛠️', '🏥', '⚖️', '🌱', '🎨', '📸', '🎤', '🚀',
    ],
  },
];

export type StickerCategoryId = 'cameroon' | 'reactions' | 'celebrate' | 'business';

export interface ChatStickerDef {
  id: string;
  category: StickerCategoryId;
  emoji: string;
  accentEmoji: string;
  labelFr: string;
  labelEn: string;
  subFr?: string;
  subEn?: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
  badgeClass: string;
}

export const STICKER_CATEGORIES: Array<{
  id: StickerCategoryId;
  icon: string;
  labelFr: string;
  labelEn: string;
}> = [
  { id: 'cameroon', icon: '🇨🇲', labelFr: 'Cameroun', labelEn: 'Cameroon' },
  { id: 'reactions', icon: '😂', labelFr: 'Réactions', labelEn: 'Reactions' },
  { id: 'celebrate', icon: '🎉', labelFr: 'Fête & Amour', labelEn: 'Love & Joy' },
  { id: 'business', icon: '💼', labelFr: 'Business & Études', labelEn: 'Work & Study' },
];

export const CHAT_STICKERS: ChatStickerDef[] = [
  // --- CAMEROON VIBES ---
  {
    id: 'cm-ensemble',
    category: 'cameroon',
    emoji: '🇨🇲',
    accentEmoji: '🤝',
    labelFr: 'On est ensemble !',
    labelEn: "We're together!",
    subFr: '237 SOLIDARITÉ',
    subEn: '237 UNITY',
    bgClass: 'bg-gradient-to-br from-[#007A5E] via-[#005C46] to-[#02382B]',
    borderClass: 'border-[#FCD116]',
    textClass: 'text-white',
    badgeClass: 'bg-[#FCD116] text-slate-950',
  },
  {
    id: 'cm-lions',
    category: 'cameroon',
    emoji: '🦁',
    accentEmoji: '⚽',
    labelFr: 'Lions Indomptables !',
    labelEn: 'Indomitable Lions!',
    subFr: 'FORCE 237',
    subEn: '237 PRIDE',
    bgClass: 'bg-gradient-to-br from-[#CE1126] via-[#B91C1C] to-[#7F1D1D]',
    borderClass: 'border-[#FCD116]',
    textClass: 'text-white',
    badgeClass: 'bg-[#FCD116] text-slate-950',
  },
  {
    id: 'cm-carre',
    category: 'cameroon',
    emoji: '👌',
    accentEmoji: '✨',
    labelFr: "C'est carré !",
    labelEn: 'All set!',
    subFr: '100% VALIDÉ',
    subEn: '100% GOOD',
    bgClass: 'bg-gradient-to-br from-[#FCD116] via-[#F59E0B] to-[#D97706]',
    borderClass: 'border-white',
    textClass: 'text-slate-950',
    badgeClass: 'bg-[#007A5E] text-white',
  },
  {
    id: 'cm-bonjour',
    category: 'cameroon',
    emoji: '👋',
    accentEmoji: '☀️',
    labelFr: 'Bonjour la famille !',
    labelEn: 'Good morning!',
    subFr: 'BELLE JOURNÉE',
    subEn: 'GREAT DAY',
    bgClass: 'bg-gradient-to-br from-[#0EA5E9] via-[#0284C7] to-[#0369A1]',
    borderClass: 'border-[#FCD116]',
    textClass: 'text-white',
    badgeClass: 'bg-white/20 text-white',
  },
  {
    id: 'cm-jarrive',
    category: 'cameroon',
    emoji: '⚡',
    accentEmoji: '🏍️',
    labelFr: "J'arrive tout de suite !",
    labelEn: 'On my way!',
    subFr: 'EN ROUTE',
    subEn: 'COMING NOW',
    bgClass: 'bg-gradient-to-br from-[#10B981] via-[#059669] to-[#065F46]',
    borderClass: 'border-emerald-200',
    textClass: 'text-white',
    badgeClass: 'bg-[#FCD116] text-slate-950',
  },

  // --- REACTIONS ---
  {
    id: 'rx-haha',
    category: 'reactions',
    emoji: '🤣',
    accentEmoji: '💥',
    labelFr: 'HAHAHA Trop fort !',
    labelEn: 'HAHAHA Too funny!',
    subFr: 'MDR',
    subEn: 'LOL',
    bgClass: 'bg-gradient-to-br from-[#F97316] via-[#EA580C] to-[#C2410C]',
    borderClass: 'border-amber-200',
    textClass: 'text-white',
    badgeClass: 'bg-white text-orange-700',
  },
  {
    id: 'rx-fire',
    category: 'reactions',
    emoji: '🔥',
    accentEmoji: '💯',
    labelFr: 'Incroyable !',
    labelEn: 'Straight Fire!',
    subFr: 'TOP NIVEAU',
    subEn: 'NEXT LEVEL',
    bgClass: 'bg-gradient-to-br from-[#E11D48] via-[#BE123C] to-[#881337]',
    borderClass: 'border-amber-300',
    textClass: 'text-white',
    badgeClass: 'bg-[#FCD116] text-slate-950',
  },
  {
    id: 'rx-merci',
    category: 'reactions',
    emoji: '🙏',
    accentEmoji: '💚',
    labelFr: 'Merci beaucoup !',
    labelEn: 'Thank you so much!',
    subFr: 'GRATITUDE',
    subEn: 'APPRECIATED',
    bgClass: 'bg-gradient-to-br from-[#007A5E] via-[#047857] to-[#064E3B]',
    borderClass: 'border-emerald-200',
    textClass: 'text-white',
    badgeClass: 'bg-white/20 text-white',
  },
  {
    id: 'rx-cool',
    category: 'reactions',
    emoji: '😎',
    accentEmoji: '🌟',
    labelFr: 'Tranquille !',
    labelEn: 'Super Cool!',
    subFr: 'NO STRESS',
    subEn: 'CHILL VIBES',
    bgClass: 'bg-gradient-to-br from-[#6366F1] via-[#4F46E5] to-[#312E81]',
    borderClass: 'border-indigo-200',
    textClass: 'text-white',
    badgeClass: 'bg-[#FCD116] text-slate-950',
  },
  {
    id: 'rx-bonne-nuit',
    category: 'reactions',
    emoji: '🌙',
    accentEmoji: '✨',
    labelFr: 'Bonne nuit !',
    labelEn: 'Good night!',
    subFr: 'DOUX RÊVES',
    subEn: 'SWEET DREAMS',
    bgClass: 'bg-gradient-to-br from-[#1E293B] via-[#0F172A] to-[#020617]',
    borderClass: 'border-amber-300/70',
    textClass: 'text-white',
    badgeClass: 'bg-amber-400/20 text-amber-200',
  },

  // --- CELEBRATE & LOVE ---
  {
    id: 'cel-love',
    category: 'celebrate',
    emoji: '❤️',
    accentEmoji: '💖',
    labelFr: 'Force & Amour !',
    labelEn: 'Love & Strength!',
    subFr: 'DU CŒUR',
    subEn: 'WITH LOVE',
    bgClass: 'bg-gradient-to-br from-[#EC4899] via-[#DB2777] to-[#9D174D]',
    borderClass: 'border-pink-200',
    textClass: 'text-white',
    badgeClass: 'bg-white text-pink-700',
  },
  {
    id: 'cel-congrats',
    category: 'celebrate',
    emoji: '🎉',
    accentEmoji: '🏆',
    labelFr: 'Félicitations !',
    labelEn: 'Congratulations!',
    subFr: 'BRAVO !',
    subEn: 'WELL DONE!',
    bgClass: 'bg-gradient-to-br from-[#7C3AED] via-[#6D28D9] to-[#4C1D95]',
    borderClass: 'border-[#FCD116]',
    textClass: 'text-white',
    badgeClass: 'bg-[#FCD116] text-slate-950',
  },
  {
    id: 'cel-star',
    category: 'celebrate',
    emoji: '🌟',
    accentEmoji: '👏',
    labelFr: 'Tu es un Champion !',
    labelEn: "You're a Champion!",
    subFr: 'RESPECT',
    subEn: 'RESPECT',
    bgClass: 'bg-gradient-to-br from-[#F59E0B] via-[#D97706] to-[#B45309]',
    borderClass: 'border-yellow-200',
    textClass: 'text-white',
    badgeClass: 'bg-white/20 text-white',
  },
  {
    id: 'cel-coffee',
    category: 'celebrate',
    emoji: '☕',
    accentEmoji: '😊',
    labelFr: 'Pause Café ?',
    labelEn: 'Coffee Break?',
    subFr: 'ON SE CAPTE',
    subEn: "LET'S CATCH UP",
    bgClass: 'bg-gradient-to-br from-[#92400E] via-[#78350F] to-[#451A03]',
    borderClass: 'border-amber-300',
    textClass: 'text-white',
    badgeClass: 'bg-amber-200 text-amber-950',
  },

  // --- BUSINESS & STUDY ---
  {
    id: 'biz-deal',
    category: 'business',
    emoji: '🤝',
    accentEmoji: '✅',
    labelFr: 'Deal Conclu !',
    labelEn: 'Deal Done!',
    subFr: 'PARTENARIAT',
    subEn: 'CONFIRMED',
    bgClass: 'bg-gradient-to-br from-[#007A5E] via-[#0F766E] to-[#134E4A]',
    borderClass: 'border-[#FCD116]',
    textClass: 'text-white',
    badgeClass: 'bg-[#FCD116] text-slate-950',
  },
  {
    id: 'biz-momo',
    category: 'business',
    emoji: '💰',
    accentEmoji: '📱',
    labelFr: 'MoMo / OM Validé !',
    labelEn: 'MoMo / OM Paid!',
    subFr: 'PAIEMENT REÇU',
    subEn: 'PAYMENT SENT',
    bgClass: 'bg-gradient-to-br from-[#FCD116] via-[#EAB308] to-[#CA8A04]',
    borderClass: 'border-slate-900',
    textClass: 'text-slate-950',
    badgeClass: 'bg-slate-950 text-[#FCD116]',
  },
  {
    id: 'biz-exam',
    category: 'business',
    emoji: '🎓',
    accentEmoji: '📚',
    labelFr: 'Succès aux Examens !',
    labelEn: 'Exam Success!',
    subFr: 'BAC • ENAM • ENS',
    subEn: 'YOU GOT THIS',
    bgClass: 'bg-gradient-to-br from-[#2563EB] via-[#1D4ED8] to-[#1E3A8A]',
    borderClass: 'border-sky-200',
    textClass: 'text-white',
    badgeClass: 'bg-[#FCD116] text-slate-950',
  },
  {
    id: 'biz-rocket',
    category: 'business',
    emoji: '🚀',
    accentEmoji: '💼',
    labelFr: "C'est parti !",
    labelEn: "Let's Go!",
    subFr: 'PROJET LANCÉ',
    subEn: 'LAUNCH MODE',
    bgClass: 'bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#007A5E]',
    borderClass: 'border-emerald-300',
    textClass: 'text-white',
    badgeClass: 'bg-emerald-400 text-slate-950',
  },
];

export function getStickerById(id?: string | null): ChatStickerDef | undefined {
  if (!id) return undefined;
  return CHAT_STICKERS.find((s) => s.id === id);
}

export function getStickerPreviewText(sticker: ChatStickerDef, lang: Language): string {
  const label = lang === 'fr' ? sticker.labelFr : sticker.labelEn;
  return `${sticker.emoji} Sticker • ${label}`;
}

const RECENT_EMOJIS_KEY = 'cam_e_recent_emojis_v1';

export function getRecentEmojis(): string[] {
  try {
    const raw = safeStorage.getItem(RECENT_EMOJIS_KEY);
    const parsed = raw ? (JSON.parse(raw) as string[]) : [];
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed.slice(0, 12)
      : ['😂', '❤️', '🙏', '👍', '🔥', '🇨🇲', '🎉', '😎'];
  } catch {
    return ['😂', '❤️', '🙏', '👍', '🔥', '🇨🇲', '🎉', '😎'];
  }
}

export function rememberRecentEmoji(emoji: string): string[] {
  const prev = getRecentEmojis().filter((e) => e !== emoji);
  const next = [emoji, ...prev].slice(0, 12);
  safeStorage.setItem(RECENT_EMOJIS_KEY, JSON.stringify(next));
  return next;
}

export function formatAudioTime(seconds?: number | null): string {
  const total = Math.max(0, Math.round(seconds || 0));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
