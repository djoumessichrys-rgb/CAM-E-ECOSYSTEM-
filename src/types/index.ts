export type Language = 'fr' | 'en';

export type UserRole =
  | 'client'
  | 'provider'
  | 'student'
  | 'teacher'
  | 'farmer'
  | 'trader'
  | 'athlete'
  | 'artist'
  | 'doctor';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  city: string;
  phone?: string | null;
  bio?: string | null;
  avatar_url?: string | null;
  preferred_language: Language;
  is_owner?: boolean;
  is_verified?: boolean;
  account_status?: 'active' | 'suspended';
  last_active_at?: string;
  owner_notes?: string | null;
  created_at?: string;
}

export interface MemberDirectoryItem {
  id: string;
  full_name: string;
  role: UserRole;
  city: string;
  bio?: string | null;
  avatar_url?: string | null;
  is_verified: boolean;
  is_owner: boolean;
  last_active_at?: string;
  created_at?: string;
}

export interface DirectConversation {
  id: string;
  participant_a: string;
  participant_b: string;
  participant_a_name: string;
  participant_b_name: string;
  last_message: string;
  last_message_at: string;
  created_at: string;
}

export type DirectMessageType = 'text' | 'voice' | 'sticker';

export interface CustomStickerPayload {
  kind: 'text' | 'image';
  image_url?: string | null;
  emoji?: string;
  accent_emoji?: string;
  label?: string;
  bg_style?: string;
}

export interface UserCustomStickerItem {
  id: string;
  user_id: string;
  creator_name: string;
  kind: 'text' | 'image';
  image_url?: string | null;
  emoji?: string | null;
  accent_emoji?: string | null;
  label: string;
  bg_style: string;
  is_public: boolean;
  created_at: string;
}

export interface DirectMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  sender_name: string;
  content: string;
  message_type?: DirectMessageType;
  media_url?: string | null;
  audio_duration?: number | null;
  sticker_id?: string | null;
  sticker_payload?: CustomStickerPayload | null;
  read_at?: string | null;
  reply_to_status_id?: string | null;
  reply_preview?: string | null;
  created_at: string;
  _sending?: boolean;
  _failed?: boolean;
}

export type StatusMediaType = 'text' | 'image' | 'video';

export interface UserStatusItem {
  id: string;
  user_id: string;
  user_name: string;
  user_avatar_url?: string | null;
  media_type: StatusMediaType;
  caption: string;
  image_url?: string | null;
  video_url?: string | null;
  media_duration_seconds?: number | null;
  bg_style: string;
  views_count: number;
  created_at: string;
  expires_at: string;
}

export interface UserStatusView {
  status_id: string;
  viewer_id: string;
  viewer_name: string;
  viewer_avatar_url?: string | null;
  viewed_at: string;
}

export interface GroupedUserStatus {
  userId: string;
  userName: string;
  userAvatarUrl?: string | null;
  statuses: UserStatusItem[];
  latestAt: string;
  hasUnviewed: boolean;
}

export type ActivityEventType =
  | 'ai_chat'
  | 'provider_chat'
  | 'user_chat'
  | 'order_created'
  | 'domain_created'
  | 'domain_visited'
  | 'exam_viewed'
  | 'exam_downloaded'
  | 'provider_registered'
  | 'auth_signup'
  | 'auth_login'
  | 'profile_updated';

export interface UserActivityLog {
  id: string;
  user_id?: string | null;
  user_email?: string | null;
  user_name?: string | null;
  session_id: string;
  event_type: ActivityEventType;
  domain_slug?: string | null;
  summary: string;
  metadata?: Record<string, unknown>;
  created_at: string;
}

export interface DomainResource {
  title_fr: string;
  title_en: string;
  category: string;
  summary_fr: string;
  summary_en: string;
}

export interface DomainItem {
  id: string;
  slug: string;
  name_fr: string;
  name_en: string;
  tagline_fr: string;
  tagline_en: string;
  description_fr: string;
  description_en: string;
  icon: string;
  accent_color: string;
  cover_gradient: string;
  ai_name_fr: string;
  ai_name_en: string;
  ai_specialty_fr: string;
  ai_specialty_en: string;
  ai_welcome_fr: string;
  ai_welcome_en: string;
  quick_prompts_fr: string[];
  quick_prompts_en: string[];
  resources: DomainResource[];
  is_custom: boolean;
  sort_order: number;
  created_at?: string;
}

export interface ProviderItem {
  id: string;
  domain_slug: string;
  user_id?: string | null;
  name: string;
  title_fr: string;
  title_en: string;
  bio_fr: string;
  bio_en: string;
  city: string;
  neighborhood?: string | null;
  price_fcfa: number;
  price_unit_fr: string;
  price_unit_en: string;
  rating: number;
  reviews_count: number;
  avatar_url: string;
  phone?: string | null;
  is_verified: boolean;
  is_online: boolean;
  response_time_fr: string;
  response_time_en: string;
  tags: string[];
  created_at?: string;
}

export type ExamType = 'BEPC' | 'PROBATOIRE' | 'BAC' | 'ENS' | 'ENAM';

export interface ExamItem {
  id: string;
  exam_type: ExamType;
  series: string;
  subject_fr: string;
  subject_en: string;
  title_fr: string;
  title_en: string;
  year: number;
  duration_minutes: number;
  coefficient: number;
  difficulty: string;
  content_fr: string;
  content_en: string;
  correction_fr: string;
  correction_en: string;
  downloads_count: number;
}

export interface ChatConversation {
  id: string;
  user_id: string;
  provider_id: string;
  domain_slug: string;
  last_message: string | null;
  last_message_at: string;
  unread_count: number;
  provider?: ProviderItem;
}

export interface ChatMessage {
  id: string;
  conversation_id: string;
  sender_type: 'user' | 'provider' | 'system';
  sender_name: string;
  content: string;
  message_type: 'text' | 'order' | 'quote' | 'voice' | 'sticker';
  metadata?: Record<string, unknown>;
  created_at: string;
}

export type PaymentMethod = 'mtn_momo' | 'orange_money';

export interface OrderItem {
  id: string;
  reference: string;
  user_id?: string | null;
  customer_name: string;
  customer_phone: string;
  provider_id?: string | null;
  provider_name: string;
  domain_slug: string;
  service_title: string;
  amount_fcfa: number;
  payment_method: PaymentMethod;
  payment_phone: string;
  city: string;
  notes?: string | null;
  status: 'pending' | 'paid' | 'completed' | 'cancelled';
  created_at: string;
}

export interface AIMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
  domain_slug?: string;
  user_id?: string | null;
  user_email?: string | null;
  user_name?: string | null;
  session_id?: string | null;
  ai_model?: string | null;
  usedLiveAI?: boolean;
  liveWeatherUsed?: boolean;
  context?: Record<string, unknown>;
}

export type PublicationCategory =
  | 'concours'
  | 'opportunite'
  | 'actualite'
  | 'publicite'
  | 'bourse';

export type PublicationStatus = 'draft' | 'pending' | 'published' | 'archived';

export interface PublicationItem {
  id: string;
  title_fr: string;
  title_en: string;
  summary_fr: string;
  summary_en: string;
  content_fr: string;
  content_en: string;
  category: PublicationCategory;
  domain_slug: string;
  target_roles: string[];
  keywords: string[];
  city: string;
  deadline?: string | null;
  source_name?: string | null;
  external_url?: string | null;
  image_url?: string | null;
  sponsor_name?: string | null;
  cta_label_fr?: string | null;
  cta_label_en?: string | null;
  status: PublicationStatus;
  is_featured: boolean;
  views_count: number;
  authorized_by?: string | null;
  authorized_at?: string | null;
  created_at: string;
  updated_at?: string;
}

export type NotificationType =
  | 'concours'
  | 'opportunite'
  | 'actualite'
  | 'publicite'
  | 'bourse'
  | 'ai_match'
  | 'chat'
  | 'order'
  | 'system';

export interface NotificationItem {
  id: string;
  user_id?: string | null;
  type: NotificationType;
  title_fr: string;
  title_en: string;
  body_fr: string;
  body_en: string;
  link?: string | null;
  domain_slug?: string | null;
  publication_id?: string | null;
  is_read: boolean;
  created_by_owner: boolean;
  created_at: string;
}

export type UserPostCategory =
  | 'general'
  | 'vente'
  | 'service'
  | 'opportunite'
  | 'question'
  | 'event';

export interface UserPostItem {
  id: string;
  user_id: string;
  user_name: string;
  user_avatar_url?: string | null;
  user_role: string;
  user_city: string;
  category: UserPostCategory;
  content: string;
  media_type: StatusMediaType;
  image_url?: string | null;
  video_url?: string | null;
  media_duration_seconds?: number | null;
  bg_style: string;
  likes_count: number;
  comments_count: number;
  views_count: number;
  created_at: string;
  updated_at?: string;
}

export interface UserPostComment {
  id: string;
  post_id: string;
  user_id: string;
  user_name: string;
  user_avatar_url?: string | null;
  content: string;
  created_at: string;
}


