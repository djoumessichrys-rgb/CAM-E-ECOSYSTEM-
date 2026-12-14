import { safeStorage } from './safeStorage';
import type { Language } from '../types';

export interface EmojiCategory {
  id: string;
  icon: string;
  labelFr: string;
  labelEn: string;
  keywords: string;
  emojis: string[];
}

export const EMOJI_CATEGORIES: EmojiCategory[] = [
  {
    id: 'smileys',
    icon: '😀',
    labelFr: 'Visages',
    labelEn: 'Smileys',
    keywords: 'smile happy laugh lol mdr rire triste cry angry love cool wink visage emotion',
    emojis: [
      '😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂', '🙂', '🙃', '🫠', '😉',
      '😊', '😇', '🥰', '😍', '🤩', '😘', '😗', '😚', '😙', '🥲', '😋', '😛',
      '😜', '🤪', '😝', '🤑', '🤗', '🤭', '🫢', '🫣', '🤫', '🤔', '🫡', '🤐',
      '🤨', '😐', '😑', '😶', '🫥', '😏', '😒', '🙄', '😬', '😮‍💨', '🤥', '😌',
      '😔', '😪', '🤤', '😴', '😷', '🤒', '🤕', '🤢', '🤮', '🤧', '🥵', '🥶',
      '🥴', '😵', '😵‍💫', '🤯', '🤠', '🥳', '🥸', '😎', '🤓', '🧐', '😕', '🫤',
      '😟', '🙁', '😮', '😯', '😲', '😳', '🥺', '🥹', '😦', '😧', '😨', '😰',
      '😥', '😢', '😭', '😱', '😖', '😣', '😞', '😓', '😩', '😫', '🥱', '😤',
      '😡', '😠', '🤬', '😈', '👿', '💀', '☠️', '💩', '🤡', '👹', '👺', '👻',
      '👽', '👾', '🤖', '😺', '😸', '😹', '😻', '😼', '😽', '🙀', '😿', '😾',
    ],
  },
  {
    id: 'people',
    icon: '👋',
    labelFr: 'Gestes & Gens',
    labelEn: 'People',
    keywords: 'hand main salut bonjour hello merci pray ok bravo clap muscle family people',
    emojis: [
      '👋', '🤚', '🖐️', '✋', '🖖', '🫱', '🫲', '🫳', '🫴', '👌', '🤌', '🤏',
      '✌️', '🤞', '🫰', '🤟', '🤘', '🤙', '👈', '👉', '👆', '🖕', '👇', '☝️',
      '🫵', '👍', '👎', '✊', '👊', '🤛', '🤜', '👏', '🙌', '🫶', '👐', '🤲',
      '🤝', '🙏', '✍️', '💅', '🤳', '💪', '🦾', '🦵', '🦶', '👂', '👃', '🧠',
      '👀', '👁️', '👅', '👄', '🫦', '💋', '👶', '🧒', '👦', '👧', '🧑', '👱',
      '👨', '🧔', '👩', '🧓', '👴', '👵', '🙍', '🙎', '🙅', '🙆', '💁', '🙋',
      '🧏', '🙇', '🤦', '🤷', '👮', '🕵️', '💂', '👷', '🤴', '👸', '👳', '🧕',
      '🤵', '👰', '🤰', '🤱', '👼', '🎅', '🦸', '🦹', '🧙', '🧚', '💃', '🕺',
      '🏃', '🚶', '🧎', '🧍', '👫', '👬', '👭', '💑', '👩‍❤️‍👨', '👨‍👩‍👧', '👨‍👩‍👧‍👦', '🗣️',
    ],
  },
  {
    id: 'hearts',
    icon: '❤️',
    labelFr: 'Amour & Signes',
    labelEn: 'Love & Signs',
    keywords: 'coeur heart love amour fire feu 100 star etoile ok check oui non yes no music',
    emojis: [
      '❤️', '🩷', '🧡', '💛', '💚', '💙', '🩵', '💜', '🤎', '🖤', '🩶', '🤍',
      '💔', '❤️‍🔥', '❤️‍🩹', '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '💟',
      '💌', '💢', '💥', '💫', '💦', '💨', '🕳️', '💬', '💭', '🗯️', '💤', '🔥',
      '💯', '⚡', '✨', '🌟', '⭐', '🌠', '👑', '💎', '🎵', '🎶', '🔔', '🔕',
      '✅', '☑️', '✔️', '❌', '❎', '➕', '➖', '➗', '✖️', '‼️', '⁉️', '❓',
      '❔', '❕', '❗', '⚠️', '🚫', '⛔', '🔞', '♻️', '⚜️', '🔱', '🔰', '⭕',
      '🔴', '🟠', '🟡', '🟢', '🔵', '🟣', '🟤', '⚫', '⚪', '🟥', '🟧', '🟨',
      '🟩', '🟦', '🟪', '🔶', '🔷', '🔺', '🔻', '⬆️', '⬇️', '⬅️', '➡️', '🔄',
    ],
  },
  {
    id: 'animals',
    icon: '🦁',
    labelFr: 'Animaux & Nature',
    labelEn: 'Nature',
    keywords: 'lion animal chat cat chien dog fleur flower soleil sun pluie rain arbre tree',
    emojis: [
      '🦁', '🐯', '🐆', '🐘', '🦒', '🦓', '🦍', '🐒', '🐶', '🐱', '🐭', '🐹',
      '🐰', '🦊', '🐻', '🐼', '🐨', '🐮', '🐷', '🐸', '🐴', '🦄', '🐝', '🦋',
      '🐌', '🐞', '🐜', '🦟', '🐢', '🐍', '🦎', '🐊', '🐋', '🐬', '🐟', '🐠',
      '🦈', '🐙', '🦀', '🦐', '🐓', '🐔', '🐣', '🐤', '🦅', '🦉', '🦜', '🕊️',
      '🦚', '🦩', '🦢', '🐧', '🦆', '🦇', '🐺', '🐗', '🦌', '🐪', '🐫', '🐐',
      '🐑', '🐕', '🐈', '🌸', '🌺', '🌻', '🌹', '🥀', '🌷', '🌼', '💐', '🌱',
      '🌿', '☘️', '🍀', '🌴', '🌳', '🌲', '🌵', '🌾', '🍁', '🍂', '🍃', '☀️',
      '🌤️', '⛅', '🌥️', '☁️', '🌦️', '🌧️', '⛈️', '🌩️', '🌈', '🌙', '⭐', '🌊',
    ],
  },
  {
    id: 'food',
    icon: '🍲',
    labelFr: 'Cuisine & Boissons',
    labelEn: 'Food & Drink',
    keywords: 'manger food eat repas poulet chicken poisson fish cafe coffee fruit biere gateau',
    emojis: [
      '🍏', '🍎', '🍐', '🍊', '🍋', '🍌', '🍉', '🍇', '🍓', '🫐', '🍈', '🍒',
      '🍑', '🥭', '🍍', '🥥', '🥝', '🍅', '🥑', '🍆', '🥔', '🥕', '🌽', '🌶️',
      '🫑', '🥒', '🥬', '🥦', '🧄', '🧅', '🥜', '🫘', '🍞', '🥐', '🥖', '🫓',
      '🥞', '🧇', '🧀', '🍖', '🍗', '🥩', '🥓', '🍔', '🍟', '🍕', '🌭', '🥪',
      '🌮', '🌯', '🥙', '🥚', '🍳', '🥘', '🍲', '🥣', '🥗', '🍿', '🧈', '🧂',
      '🍚', '🍛', '🍜', '🍝', '🍠', '🍢', '🍣', '🍤', '🐟', '🍦', '🍧', '🍨',
      '🍩', '🍪', '🎂', '🍰', '🧁', '🥧', '🍫', '🍬', '🍭', '🍯', '🍼', '🥛',
      '☕', '🫖', '🍵', '🧃', '🥤', '🧋', '🍺', '🍻', '🥂', '🍷', '🥃', '🍸',
    ],
  },
  {
    id: 'sports',
    icon: '⚽',
    labelFr: 'Sport & Fête',
    labelEn: 'Sports & Fun',
    keywords: 'foot football soccer basket sport fete party cadeau gift anniversaire musique jeu',
    emojis: [
      '⚽', '🏀', '🏈', '⚾', '🥎', '🎾', '🏐', '🏉', '🥏', '🎱', '🏓', '🏸',
      '🏒', '🥊', '🥋', '🥅', '⛳', '⛸️', '🎣', '🤿', '🎽', '🎿', '🛹', '🛼',
      '🏋️', '🤼', '🤸', '⛹️', '🤺', '🤾', '🏌️', '🏇', '🧘', '🏄', '🏊', '🚴',
      '🏆', '🥇', '🥈', '🥉', '🏅', '🎖️', '🎗️', '🎟️', '🎫', '🎪', '🎭', '🎨',
      '🎬', '🎤', '🎧', '🎼', '🎹', '🥁', '🪘', '🎷', '🎺', '🎸', '🪕', '🎻',
      '🎲', '♟️', '🎯', '🎳', '🎮', '🕹️', '🧩', '🎉', '🎊', '🎈', '🎁', '🎀',
      '🪅', '🪩', '🎆', '🎇', '🧨', '✨', '🎄', '🎃', '🎏', '🎐', '🧧', '🪄',
    ],
  },
  {
    id: 'travel',
    icon: '🚗',
    labelFr: 'Voyage & Lieux',
    labelEn: 'Travel',
    keywords: 'voiture car moto avion plane maison house ville city voyage plage beach terre world',
    emojis: [
      '🚗', '🚕', '🚙', '🚌', '🚎', '🏎️', '🚓', '🚑', '🚒', '🚐', '🛻', '🚚',
      '🚛', '🚜', '🏍️', '🛵', '🚲', '🛴', '🚨', '🚦', '🛑', '⛽', '⚓', '⛵',
      '🛶', '🚤', '🛳️', '⛴️', '🚢', '✈️', '🛫', '🛬', '🚁', '🚀', '🛸', '🚂',
      '🚆', '🚇', '🚊', '🚉', '🏠', '🏡', '🏢', '🏣', '🏥', '🏦', '🏨', '🏪',
      '🏫', '🏬', '🏭', '🏯', '🏰', '💒', '🗼', '🗽', '⛪', '🕌', '🛕', '🕍',
      '⛲', '⛺', '🏕️', '🏖️', '🏜️', '🏝️', '🏞️', '🏟️', '🏛️', '🏗️', '🧱', '🗺️',
      '🧭', '🌍', '🌎', '🌏', '🌐', '🏔️', '⛰️', '🌋', '🗻', '🌅', '🌄', '🌃',
    ],
  },
  {
    id: 'objects',
    icon: '💼',
    labelFr: 'Business & Objets',
    labelEn: 'Work & Objects',
    keywords: 'argent money momo phone telephone pc travail work ecole school livre book sante',
    emojis: [
      '💼', '📱', '📲', '💻', '⌨️', '🖥️', '🖨️', '🖱️', '💾', '💿', '📷', '📸',
      '📹', '🎥', '📞', '☎️', '📟', '📺', '📻', '🎙️', '⏰', '⏱️', '⏲️', '⏳',
      '⌛', '📡', '🔋', '🔌', '💡', '🔦', '🕯️', '💸', '💵', '💴', '💶', '💷',
      '🪙', '💰', '💳', '💎', '🧾', '📈', '📉', '📊', '📋', '📌', '📍', '📎',
      '📏', '📐', '✂️', '🗂️', '📅', '📆', '🗒️', '🗓️', '📇', '📚', '📖', '📗',
      '📘', '📙', '📓', '📒', '📃', '📜', '📄', '📰', '🗞️', '🔖', '🏷️', '✉️',
      '📧', '📨', '📩', '📤', '📥', '📦', '📫', '✏️', '✒️', '🖋️', '🖊️', '🖌️',
      '🖍️', '📝', '🎓', '🔑', '🗝️', '🔨', '🪓', '⛏️', '🔧', '🪛', '🔩', '⚙️',
      '⚖️', '🩺', '💊', '💉', '🩹', '🧬', '🔬', '🔭', '🔒', '🔓', '🛡️', '🛒',
    ],
  },
  {
    id: 'flags',
    icon: '🇨🇲',
    labelFr: 'Drapeaux',
    labelEn: 'Flags',
    keywords: 'cameroun cameroon afrique africa france usa drapeau flag pays country 237',
    emojis: [
      '🇨🇲', '🇳🇬', '🇬🇦', '🇨🇬', '🇨🇩', '🇹🇩', '🇨🇫', '🇬🇶', '🇨🇮', '🇸🇳', '🇲🇱', '🇧🇫',
      '🇧🇯', '🇹🇬', '🇳🇪', '🇬🇭', '🇬🇳', '🇲🇦', '🇩🇿', '🇹🇳', '🇪🇬', '🇿🇦', '🇰🇪', '🇪🇹',
      '🇹🇿', '🇺🇬', '🇷🇼', '🇧🇮', '🇦🇴', '🇲🇿', '🇲🇬', '🇿🇲', '🇿🇼', '🇧🇼', '🇳🇦', '🇲🇺',
      '🇨🇻', '🇸🇱', '🇱🇷', '🇬🇲', '🇲🇷', '🇸🇩', '🇸🇸', '🇩🇯', '🇸🇴', '🇪🇷', '🇰🇲', '🇸🇹',
      '🇫🇷', '🇧🇪', '🇨🇭', '🇨🇦', '🇺🇸', '🇬🇧', '🇩🇪', '🇮🇹', '🇪🇸', '🇵🇹', '🇳🇱', '🇸🇪',
      '🇧🇷', '🇦🇷', '🇲🇽', '🇨🇴', '🇯🇵', '🇨🇳', '🇰🇷', '🇮🇳', '🇦🇪', '🇸🇦', '🇶🇦', '🇹🇷',
      '🇷🇺', '🇦🇺', '🇳🇿', '🇮🇱', '🇱🇧', '🇵🇰', '🇮🇩', '🇹🇭', '🇻🇳', '🇵🇭', '🇺🇳', '🇪🇺',
    ],
  },
];

// Bilingual emoji keyword lookup for instant search across all categories
const EMOJI_SEARCH_MAP: Record<string, string[]> = {
  '😀': ['sourire', 'smile', 'happy', 'content', 'joie'],
  '😂': ['rire', 'laugh', 'lol', 'mdr', 'ptdr', 'drole', 'funny'],
  '🤣': ['rire', 'laugh', 'lol', 'mdr', 'ptdr', 'rofl', 'drole'],
  '😍': ['amour', 'love', 'coeur', 'heart', 'amoureux'],
  '🥰': ['amour', 'love', 'tendresse', 'cute', 'mignon'],
  '😘': ['bisou', 'kiss', 'amour', 'love'],
  '😎': ['cool', 'classe', 'lunettes', 'boss', 'tranquille'],
  '🥳': ['fete', 'party', 'anniversaire', 'birthday', 'bravo'],
  '😢': ['triste', 'sad', 'pleurer', 'cry'],
  '😭': ['pleurer', 'cry', 'triste', 'sad'],
  '😡': ['colere', 'angry', 'enerve', 'mad'],
  '🤔': ['penser', 'think', 'question', 'hmm'],
  '😴': ['dormir', 'sleep', 'nuit', 'night', 'fatigue'],
  '🙏': ['merci', 'thanks', 'priere', 'pray', 'pardon', 'svp'],
  '👍': ['ok', 'oui', 'yes', 'bien', 'good', 'like', 'top'],
  '👎': ['non', 'no', 'dislike', 'bad'],
  '👏': ['bravo', 'clap', 'felicitations', 'congrats'],
  '🤝': ['accord', 'deal', 'partenaire', 'handshake', 'ensemble'],
  '💪': ['force', 'strong', 'courage', 'muscle', 'sport'],
  '👋': ['bonjour', 'salut', 'hello', 'hi', 'coucou', 'bye'],
  '❤️': ['amour', 'love', 'coeur', 'heart', 'rouge'],
  '💚': ['coeur', 'vert', 'cameroun', 'green', 'heart'],
  '💛': ['coeur', 'jaune', 'or', 'yellow', 'heart'],
  '🔥': ['feu', 'fire', 'chaud', 'hot', 'incroyable', 'lit'],
  '💯': ['100', 'parfait', 'perfect', 'top', 'valide'],
  '🎉': ['fete', 'party', 'felicitations', 'congrats', 'bravo'],
  '🇨🇲': ['cameroun', 'cameroon', '237', 'yaounde', 'douala', 'flag', 'drapeau'],
  '🦁': ['lion', 'lions', 'indomptables', 'cameroun', 'cameroon'],
  '⚽': ['foot', 'football', 'soccer', 'goal', 'but', 'match', 'sport'],
  '💰': ['argent', 'money', 'momo', 'fcfa', 'payer', 'pay', 'cash'],
  '📱': ['telephone', 'phone', 'mobile', 'momo', 'appel', 'call'],
  '🎓': ['etude', 'study', 'ecole', 'school', 'bac', 'examen', 'concours', 'diplome'],
  '☕': ['cafe', 'coffee', 'pause', 'matin', 'morning'],
  '🍲': ['manger', 'food', 'repas', 'ndole', 'cuisine', 'eat'],
  '🚀': ['fusee', 'rocket', 'go', 'projet', 'launch', 'succes'],
  '👑': ['roi', 'king', 'queen', 'reine', 'boss', 'champion'],
  '🏆': ['trophee', 'trophy', 'victoire', 'win', 'champion'],
  '🌹': ['rose', 'fleur', 'flower', 'amour', 'love'],
  '☀️': ['soleil', 'sun', 'bonjour', 'jour', 'day'],
  '🌙': ['lune', 'moon', 'nuit', 'night', 'bonne nuit'],
  '🚗': ['voiture', 'car', 'route', 'taxi', 'voyage'],
  '🏍️': ['moto', 'benskin', 'route', 'livraison'],
  '✈️': ['avion', 'plane', 'voyage', 'travel', 'vol'],
  '🏥': ['hopital', 'sante', 'health', 'docteur', 'doctor'],
  '💼': ['travail', 'work', 'business', 'emploi', 'job'],
};

export function searchEmojis(query: string): string[] {
  const q = query
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
  if (!q) return [];

  const matched = new Set<string>();

  // 1) Direct emoji keyword hits
  for (const [emoji, words] of Object.entries(EMOJI_SEARCH_MAP)) {
    if (emoji.includes(q) || words.some((w) => w.includes(q))) {
      matched.add(emoji);
    }
  }

  // 2) Category keyword hits
  for (const cat of EMOJI_CATEGORIES) {
    const catText = `${cat.labelFr} ${cat.labelEn} ${cat.keywords}`
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
    if (catText.includes(q)) {
      for (const e of cat.emojis) matched.add(e);
    }
  }

  return Array.from(matched).slice(0, 96);
}

// ============================================================================
// STICKERS: 50 BUILT-IN STICKERS + 10 CUSTOM STICKER THEMES (UNLIMITED MAKER)
// ============================================================================

export type StickerCategoryId =
  | 'my_stickers'
  | 'community'
  | 'cameroon'
  | 'reactions'
  | 'love'
  | 'celebrate'
  | 'business'
  | 'sport';

export interface ChatStickerDef {
  id: string;
  category: Exclude<StickerCategoryId, 'my_stickers' | 'community'>;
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

export const CUSTOM_STICKER_STYLES: Array<{
  id: string;
  labelFr: string;
  labelEn: string;
  hex: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
  badgeClass: string;
}> = [
  {
    id: 'emerald',
    labelFr: 'Émeraude 237',
    labelEn: '237 Emerald',
    hex: '#007A5E',
    bgClass: 'bg-gradient-to-br from-[#007A5E] via-[#005C46] to-[#02382B]',
    borderClass: 'border-[#FCD116]',
    textClass: 'text-white',
    badgeClass: 'bg-[#FCD116] text-slate-950',
  },
  {
    id: 'gold',
    labelFr: 'Or Soleil',
    labelEn: 'Solar Gold',
    hex: '#F59E0B',
    bgClass: 'bg-gradient-to-br from-[#FCD116] via-[#F59E0B] to-[#D97706]',
    borderClass: 'border-white',
    textClass: 'text-slate-950',
    badgeClass: 'bg-[#007A5E] text-white',
  },
  {
    id: 'crimson',
    labelFr: 'Rouge Lions',
    labelEn: 'Lions Red',
    hex: '#CE1126',
    bgClass: 'bg-gradient-to-br from-[#CE1126] via-[#B91C1C] to-[#7F1D1D]',
    borderClass: 'border-[#FCD116]',
    textClass: 'text-white',
    badgeClass: 'bg-[#FCD116] text-slate-950',
  },
  {
    id: 'pink',
    labelFr: 'Rose Amour',
    labelEn: 'Love Pink',
    hex: '#EC4899',
    bgClass: 'bg-gradient-to-br from-[#EC4899] via-[#DB2777] to-[#9D174D]',
    borderClass: 'border-pink-200',
    textClass: 'text-white',
    badgeClass: 'bg-white text-pink-700',
  },
  {
    id: 'ocean',
    labelFr: 'Bleu Kribi',
    labelEn: 'Kribi Blue',
    hex: '#0284C7',
    bgClass: 'bg-gradient-to-br from-[#0EA5E9] via-[#0284C7] to-[#0369A1]',
    borderClass: 'border-sky-200',
    textClass: 'text-white',
    badgeClass: 'bg-white/25 text-white',
  },
  {
    id: 'purple',
    labelFr: 'Violet Royal',
    labelEn: 'Royal Purple',
    hex: '#7C3AED',
    bgClass: 'bg-gradient-to-br from-[#7C3AED] via-[#6D28D9] to-[#4C1D95]',
    borderClass: 'border-[#FCD116]',
    textClass: 'text-white',
    badgeClass: 'bg-[#FCD116] text-slate-950',
  },
  {
    id: 'orange',
    labelFr: 'Feu Mango',
    labelEn: 'Mango Flame',
    hex: '#F97316',
    bgClass: 'bg-gradient-to-br from-[#F97316] via-[#EA580C] to-[#C2410C]',
    borderClass: 'border-amber-200',
    textClass: 'text-white',
    badgeClass: 'bg-white text-orange-700',
  },
  {
    id: 'midnight',
    labelFr: 'Nuit Boss',
    labelEn: 'Midnight Boss',
    hex: '#0F172A',
    bgClass: 'bg-gradient-to-br from-[#1E293B] via-[#0F172A] to-[#020617]',
    borderClass: 'border-[#FCD116]',
    textClass: 'text-white',
    badgeClass: 'bg-[#FCD116] text-slate-950',
  },
  {
    id: 'teal',
    labelFr: 'Menthe Pro',
    labelEn: 'Pro Teal',
    hex: '#0D9488',
    bgClass: 'bg-gradient-to-br from-[#14B8A6] via-[#0D9488] to-[#115E59]',
    borderClass: 'border-teal-100',
    textClass: 'text-white',
    badgeClass: 'bg-white/20 text-white',
  },
  {
    id: 'indigo',
    labelFr: 'Galaxie',
    labelEn: 'Galaxy',
    hex: '#4F46E5',
    bgClass: 'bg-gradient-to-br from-[#6366F1] via-[#4F46E5] to-[#1E1B4B]',
    borderClass: 'border-indigo-200',
    textClass: 'text-white',
    badgeClass: 'bg-amber-300 text-slate-950',
  },
];

export function getCustomStickerStyle(id?: string | null) {
  return CUSTOM_STICKER_STYLES.find((s) => s.id === id) || CUSTOM_STICKER_STYLES[0];
}

export const STICKER_CATEGORIES: Array<{
  id: StickerCategoryId;
  icon: string;
  labelFr: string;
  labelEn: string;
}> = [
  { id: 'my_stickers', icon: '⭐', labelFr: 'Mes Stickers', labelEn: 'My Stickers' },
  { id: 'community', icon: '🌍', labelFr: 'Communauté', labelEn: 'Community' },
  { id: 'cameroon', icon: '🇨🇲', labelFr: 'Cameroun', labelEn: 'Cameroon' },
  { id: 'reactions', icon: '😂', labelFr: 'Réactions', labelEn: 'Reactions' },
  { id: 'love', icon: '❤️', labelFr: 'Amour', labelEn: 'Love' },
  { id: 'celebrate', icon: '🎉', labelFr: 'Fêtes', labelEn: 'Celebrate' },
  { id: 'business', icon: '💼', labelFr: 'Business', labelEn: 'Work & Study' },
  { id: 'sport', icon: '⚽', labelFr: 'Sport & Force', labelEn: 'Sport & Hype' },
];

export const CHAT_STICKERS: ChatStickerDef[] = [
  // --- 🇨🇲 CAMEROON 237 (10) ---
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
  {
    id: 'cm-wandaful',
    category: 'cameroon',
    emoji: '🤯',
    accentEmoji: '🇨🇲',
    labelFr: 'Je wanda !',
    labelEn: 'Mind blown!',
    subFr: '237 VIBES',
    subEn: 'NO WAY',
    bgClass: 'bg-gradient-to-br from-[#7C3AED] via-[#6D28D9] to-[#4C1D95]',
    borderClass: 'border-[#FCD116]',
    textClass: 'text-white',
    badgeClass: 'bg-[#FCD116] text-slate-950',
  },
  {
    id: 'cm-ndole',
    category: 'cameroon',
    emoji: '🍲',
    accentEmoji: '😋',
    labelFr: 'Bon Ndolé / Plantain !',
    labelEn: 'Delicious Meal!',
    subFr: 'BON APPÉTIT',
    subEn: 'ENJOY FOOD',
    bgClass: 'bg-gradient-to-br from-[#D97706] via-[#B45309] to-[#78350F]',
    borderClass: 'border-amber-200',
    textClass: 'text-white',
    badgeClass: 'bg-amber-200 text-amber-950',
  },
  {
    id: 'cm-force237',
    category: 'cameroon',
    emoji: '💪',
    accentEmoji: '🇨🇲',
    labelFr: 'Force & Courage !',
    labelEn: 'Stay Strong!',
    subFr: 'ON LÂCHE RIEN',
    subEn: 'KEEP GOING',
    bgClass: 'bg-gradient-to-br from-[#0F766E] via-[#007A5E] to-[#064E3B]',
    borderClass: 'border-emerald-200',
    textClass: 'text-white',
    badgeClass: 'bg-[#FCD116] text-slate-950',
  },
  {
    id: 'cm-semaine',
    category: 'cameroon',
    emoji: '🌟',
    accentEmoji: '🙌',
    labelFr: 'Excellente Semaine !',
    labelEn: 'Blessed Week!',
    subFr: 'BÉNÉDICTION',
    subEn: 'GOOD VIBES',
    bgClass: 'bg-gradient-to-br from-[#0284C7] via-[#0369A1] to-[#1E3A8A]',
    borderClass: 'border-sky-200',
    textClass: 'text-white',
    badgeClass: 'bg-[#FCD116] text-slate-950',
  },
  {
    id: 'cm-capte',
    category: 'cameroon',
    emoji: '🤙',
    accentEmoji: '📍',
    labelFr: 'On se capte !',
    labelEn: 'Catch you soon!',
    subFr: 'À PLUS',
    subEn: 'SEE YA',
    bgClass: 'bg-gradient-to-br from-[#1E293B] via-[#0F172A] to-[#007A5E]',
    borderClass: 'border-[#FCD116]',
    textClass: 'text-white',
    badgeClass: 'bg-[#FCD116] text-slate-950',
  },

  // --- 😂 REACTIONS (10) ---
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
  {
    id: 'rx-serieux',
    category: 'reactions',
    emoji: '😲',
    accentEmoji: '❓',
    labelFr: 'Sérieux ?!',
    labelEn: 'For Real?!',
    subFr: 'VRAIMENT ?',
    subEn: 'OMG',
    bgClass: 'bg-gradient-to-br from-[#0EA5E9] via-[#0369A1] to-[#0C4A6E]',
    borderClass: 'border-white',
    textClass: 'text-white',
    badgeClass: 'bg-[#FCD116] text-slate-950',
  },
  {
    id: 'rx-sorry',
    category: 'reactions',
    emoji: '🥺',
    accentEmoji: '🙏',
    labelFr: 'Désolé / Pardon !',
    labelEn: 'So Sorry!',
    subFr: 'EXCUSES',
    subEn: 'FORGIVE ME',
    bgClass: 'bg-gradient-to-br from-[#64748B] via-[#475569] to-[#1E293B]',
    borderClass: 'border-slate-200',
    textClass: 'text-white',
    badgeClass: 'bg-white/20 text-white',
  },
  {
    id: 'rx-bienvu',
    category: 'reactions',
    emoji: '👏',
    accentEmoji: '👍',
    labelFr: 'Bien vu !',
    labelEn: 'Well Played!',
    subFr: 'GÉNIE',
    subEn: 'SMART',
    bgClass: 'bg-gradient-to-br from-[#14B8A6] via-[#0D9488] to-[#115E59]',
    borderClass: 'border-teal-100',
    textClass: 'text-white',
    badgeClass: 'bg-[#FCD116] text-slate-950',
  },
  {
    id: 'rx-wait',
    category: 'reactions',
    emoji: '⏳',
    accentEmoji: '👀',
    labelFr: '2 minutes stp !',
    labelEn: 'Just 2 mins!',
    subFr: 'PATIENCE',
    subEn: 'HOLD ON',
    bgClass: 'bg-gradient-to-br from-[#F59E0B] via-[#D97706] to-[#92400E]',
    borderClass: 'border-amber-200',
    textClass: 'text-white',
    badgeClass: 'bg-slate-950 text-[#FCD116]',
  },
  {
    id: 'rx-mind',
    category: 'reactions',
    emoji: '🤩',
    accentEmoji: '✨',
    labelFr: "J'adore ça !",
    labelEn: 'I Love It!',
    subFr: 'MAGNIFIQUE',
    subEn: 'AWESOME',
    bgClass: 'bg-gradient-to-br from-[#D946EF] via-[#A21CAF] to-[#701A75]',
    borderClass: 'border-fuchsia-200',
    textClass: 'text-white',
    badgeClass: 'bg-[#FCD116] text-slate-950',
  },

  // --- ❤️ LOVE & FRIENDSHIP (8) ---
  {
    id: 'cel-love',
    category: 'love',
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
    id: 'love-miss',
    category: 'love',
    emoji: '🥰',
    accentEmoji: '💌',
    labelFr: 'Tu me manques !',
    labelEn: 'I Miss You!',
    subFr: 'PENSÉES',
    subEn: 'THINKING OF U',
    bgClass: 'bg-gradient-to-br from-[#F43F5E] via-[#E11D48] to-[#9F1239]',
    borderClass: 'border-rose-200',
    textClass: 'text-white',
    badgeClass: 'bg-white text-rose-700',
  },
  {
    id: 'love-kiss',
    category: 'love',
    emoji: '😘',
    accentEmoji: '💋',
    labelFr: 'Gros Bisous !',
    labelEn: 'Big Kisses!',
    subFr: 'TENDRESSE',
    subEn: 'XOXO',
    bgClass: 'bg-gradient-to-br from-[#E879F9] via-[#C026D3] to-[#86198F]',
    borderClass: 'border-fuchsia-100',
    textClass: 'text-white',
    badgeClass: 'bg-white text-fuchsia-800',
  },
  {
    id: 'love-hug',
    category: 'love',
    emoji: '🤗',
    accentEmoji: '💛',
    labelFr: 'Câlin Virtuel !',
    labelEn: 'Virtual Hug!',
    subFr: 'AMITIÉ',
    subEn: 'BIG HUG',
    bgClass: 'bg-gradient-to-br from-[#FB7185] via-[#F43F5E] to-[#BE123C]',
    borderClass: 'border-amber-200',
    textClass: 'text-white',
    badgeClass: 'bg-[#FCD116] text-slate-950',
  },
  {
    id: 'love-bestie',
    category: 'love',
    emoji: '🫶',
    accentEmoji: '🌟',
    labelFr: 'Merci d’être là !',
    labelEn: 'Grateful for You!',
    subFr: 'VRAI AMI',
    subEn: 'BESTIE',
    bgClass: 'bg-gradient-to-br from-[#8B5CF6] via-[#7C3AED] to-[#4C1D95]',
    borderClass: 'border-violet-200',
    textClass: 'text-white',
    badgeClass: 'bg-white/25 text-white',
  },
  {
    id: 'love-rose',
    category: 'love',
    emoji: '🌹',
    accentEmoji: '✨',
    labelFr: 'Pour Toi !',
    labelEn: 'Just For You!',
    subFr: 'SPÉCIAL',
    subEn: 'SPECIAL',
    bgClass: 'bg-gradient-to-br from-[#BE123C] via-[#9F1239] to-[#4C0519]',
    borderClass: 'border-rose-300',
    textClass: 'text-white',
    badgeClass: 'bg-[#FCD116] text-slate-950',
  },
  {
    id: 'love-bless',
    category: 'love',
    emoji: '🕊️',
    accentEmoji: '🙏',
    labelFr: 'Que Dieu te bénisse !',
    labelEn: 'God Bless You!',
    subFr: 'PAIX & GRÂCE',
    subEn: 'BLESSINGS',
    bgClass: 'bg-gradient-to-br from-[#0284C7] via-[#0EA5E9] to-[#007A5E]',
    borderClass: 'border-white',
    textClass: 'text-white',
    badgeClass: 'bg-[#FCD116] text-slate-950',
  },
  {
    id: 'love-crown',
    category: 'love',
    emoji: '👑',
    accentEmoji: '💎',
    labelFr: 'Mon Roi / Ma Reine !',
    labelEn: 'King / Queen!',
    subFr: 'ROYALTY',
    subEn: 'ROYALTY',
    bgClass: 'bg-gradient-to-br from-[#F59E0B] via-[#B45309] to-[#451A03]',
    borderClass: 'border-[#FCD116]',
    textClass: 'text-white',
    badgeClass: 'bg-[#FCD116] text-slate-950',
  },

  // --- 🎉 CELEBRATE (8) ---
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
    id: 'cel-bday',
    category: 'celebrate',
    emoji: '🎂',
    accentEmoji: '🎈',
    labelFr: 'Joyeux Anniversaire !',
    labelEn: 'Happy Birthday!',
    subFr: 'LONGUE VIE',
    subEn: 'HBD!',
    bgClass: 'bg-gradient-to-br from-[#EC4899] via-[#A855F7] to-[#6366F1]',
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
  {
    id: 'cel-weekend',
    category: 'celebrate',
    emoji: '🌴',
    accentEmoji: '🥳',
    labelFr: 'Bon Week-end !',
    labelEn: 'Happy Weekend!',
    subFr: 'DÉTENTE',
    subEn: 'RELAX TIME',
    bgClass: 'bg-gradient-to-br from-[#10B981] via-[#0EA5E9] to-[#0284C7]',
    borderClass: 'border-white',
    textClass: 'text-white',
    badgeClass: 'bg-[#FCD116] text-slate-950',
  },
  {
    id: 'cel-welcome',
    category: 'celebrate',
    emoji: '🎊',
    accentEmoji: '🤝',
    labelFr: 'Bienvenue !',
    labelEn: 'Welcome!',
    subFr: 'CAM-E FAMILY',
    subEn: 'WELCOME',
    bgClass: 'bg-gradient-to-br from-[#007A5E] via-[#10B981] to-[#059669]',
    borderClass: 'border-[#FCD116]',
    textClass: 'text-white',
    badgeClass: 'bg-[#FCD116] text-slate-950',
  },
  {
    id: 'cel-music',
    category: 'celebrate',
    emoji: '🥁',
    accentEmoji: '🎶',
    labelFr: 'Ambiance Totale !',
    labelEn: 'Party Time!',
    subFr: 'ON DANSE',
    subEn: 'GOOD MUSIC',
    bgClass: 'bg-gradient-to-br from-[#F97316] via-[#E11D48] to-[#7C3AED]',
    borderClass: 'border-amber-200',
    textClass: 'text-white',
    badgeClass: 'bg-white text-rose-700',
  },
  {
    id: 'cel-cheers',
    category: 'celebrate',
    emoji: '🥂',
    accentEmoji: '✨',
    labelFr: 'Santé & Succès !',
    labelEn: 'Cheers to Success!',
    subFr: 'TCHEERS !',
    subEn: 'CHEERS!',
    bgClass: 'bg-gradient-to-br from-[#CA8A04] via-[#A16207] to-[#713F12]',
    borderClass: 'border-yellow-200',
    textClass: 'text-white',
    badgeClass: 'bg-yellow-200 text-amber-950',
  },

  // --- 💼 BUSINESS & STUDY (8) ---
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
  {
    id: 'biz-call',
    category: 'business',
    emoji: '📞',
    accentEmoji: '⚡',
    labelFr: 'Appelle-moi !',
    labelEn: 'Call Me!',
    subFr: 'URGENT',
    subEn: 'QUICK CALL',
    bgClass: 'bg-gradient-to-br from-[#059669] via-[#047857] to-[#064E3B]',
    borderClass: 'border-emerald-200',
    textClass: 'text-white',
    badgeClass: 'bg-[#FCD116] text-slate-950',
  },
  {
    id: 'biz-delivery',
    category: 'business',
    emoji: '📦',
    accentEmoji: '🛵',
    labelFr: 'Livraison en cours !',
    labelEn: 'Out for Delivery!',
    subFr: 'EXPRESS',
    subEn: 'ON THE WAY',
    bgClass: 'bg-gradient-to-br from-[#EA580C] via-[#C2410C] to-[#7C2D12]',
    borderClass: 'border-amber-200',
    textClass: 'text-white',
    badgeClass: 'bg-white text-orange-800',
  },
  {
    id: 'biz-5star',
    category: 'business',
    emoji: '⭐',
    accentEmoji: '🏆',
    labelFr: 'Service 5 Étoiles !',
    labelEn: '5-Star Service!',
    subFr: 'EXCELLENCE',
    subEn: 'TOP RATED',
    bgClass: 'bg-gradient-to-br from-[#1E293B] via-[#334155] to-[#0F172A]',
    borderClass: 'border-[#FCD116]',
    textClass: 'text-white',
    badgeClass: 'bg-[#FCD116] text-slate-950',
  },
  {
    id: 'biz-meeting',
    category: 'business',
    emoji: '💻',
    accentEmoji: '📅',
    labelFr: 'En réunion, je reviens !',
    labelEn: 'In a meeting!',
    subFr: 'MODE PRO',
    subEn: 'BUSY NOW',
    bgClass: 'bg-gradient-to-br from-[#334155] via-[#1E293B] to-[#0F172A]',
    borderClass: 'border-sky-300',
    textClass: 'text-white',
    badgeClass: 'bg-sky-400 text-slate-950',
  },

  // --- ⚽ SPORT & MOTIVATION (6) ---
  {
    id: 'sp-goal',
    category: 'sport',
    emoji: '⚽',
    accentEmoji: '🔥',
    labelFr: 'GOAAAAL !!',
    labelEn: 'GOAAAAL!!',
    subFr: 'BUT MAGNIFIQUE',
    subEn: 'WHAT A GOAL',
    bgClass: 'bg-gradient-to-br from-[#007A5E] via-[#16A34A] to-[#14532D]',
    borderClass: 'border-[#FCD116]',
    textClass: 'text-white',
    badgeClass: 'bg-[#FCD116] text-slate-950',
  },
  {
    id: 'sp-victory',
    category: 'sport',
    emoji: '🏆',
    accentEmoji: '🥇',
    labelFr: 'Victoire Totale !',
    labelEn: 'Total Victory!',
    subFr: 'CHAMPIONS',
    subEn: 'WINNERS',
    bgClass: 'bg-gradient-to-br from-[#EAB308] via-[#CA8A04] to-[#854D0E]',
    borderClass: 'border-white',
    textClass: 'text-slate-950',
    badgeClass: 'bg-slate-950 text-[#FCD116]',
  },
  {
    id: 'sp-boss',
    category: 'sport',
    emoji: '🦁',
    accentEmoji: '👑',
    labelFr: 'Mode Boss Activé !',
    labelEn: 'Boss Mode On!',
    subFr: 'INDOMPTABLE',
    subEn: 'UNSTOPPABLE',
    bgClass: 'bg-gradient-to-br from-[#0F172A] via-[#7F1D1D] to-[#CE1126]',
    borderClass: 'border-[#FCD116]',
    textClass: 'text-white',
    badgeClass: 'bg-[#FCD116] text-slate-950',
  },
  {
    id: 'sp-focus',
    category: 'sport',
    emoji: '🎯',
    accentEmoji: '💯',
    labelFr: '100% Focus !',
    labelEn: '100% Focused!',
    subFr: 'OBJECTIF',
    subEn: 'LOCKED IN',
    bgClass: 'bg-gradient-to-br from-[#1D4ED8] via-[#1E40AF] to-[#172554]',
    borderClass: 'border-amber-300',
    textClass: 'text-white',
    badgeClass: 'bg-[#FCD116] text-slate-950',
  },
  {
    id: 'sp-train',
    category: 'sport',
    emoji: '🏋️',
    accentEmoji: '⚡',
    labelFr: 'Entraînement !',
    labelEn: 'Workout Time!',
    subFr: 'DISCIPLINE',
    subEn: 'NO EXCUSES',
    bgClass: 'bg-gradient-to-br from-[#EA580C] via-[#DC2626] to-[#7F1D1D]',
    borderClass: 'border-white',
    textClass: 'text-white',
    badgeClass: 'bg-white text-red-800',
  },
  {
    id: 'sp-never',
    category: 'sport',
    emoji: '✊',
    accentEmoji: '🌟',
    labelFr: 'Ne jamais abandonner !',
    labelEn: 'Never Give Up!',
    subFr: 'MENTAL D’ACIER',
    subEn: 'KEEP FIGHTING',
    bgClass: 'bg-gradient-to-br from-[#007A5E] via-[#047857] to-[#022C22]',
    borderClass: 'border-[#FCD116]',
    textClass: 'text-white',
    badgeClass: 'bg-[#FCD116] text-slate-950',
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

const RECENT_EMOJIS_KEY = 'cam_e_recent_emojis_v2';

export function getRecentEmojis(): string[] {
  try {
    const raw = safeStorage.getItem(RECENT_EMOJIS_KEY);
    const parsed = raw ? (JSON.parse(raw) as string[]) : [];
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed.slice(0, 24)
      : ['😂', '❤️', '🙏', '👍', '🔥', '🇨🇲', '🎉', '😎', '🦁', '⚽', '💪', '😍'];
  } catch {
    return ['😂', '❤️', '🙏', '👍', '🔥', '🇨🇲', '🎉', '😎', '🦁', '⚽', '💪', '😍'];
  }
}

export function rememberRecentEmoji(emoji: string): string[] {
  const prev = getRecentEmojis().filter((e) => e !== emoji);
  const next = [emoji, ...prev].slice(0, 24);
  safeStorage.setItem(RECENT_EMOJIS_KEY, JSON.stringify(next));
  return next;
}

export function formatAudioTime(seconds?: number | null): string {
  const total = Math.max(0, Math.round(seconds || 0));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
