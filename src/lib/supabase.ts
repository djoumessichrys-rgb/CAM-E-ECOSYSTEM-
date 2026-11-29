import { createClient } from '@supabase/supabase-js';
import type { Language, UserRole } from '../types';
import { safeStorage } from './safeStorage';

export const SUPABASE_URL =
  import.meta.env?.VITE_SUPABASE_URL || 'https://ineeyznlwjosimvoflke.supabase.co';
export const SUPABASE_ANON_KEY =
  import.meta.env?.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImluZWV5em5sd2pvc2ltdm9mbGtlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU5MTgxMjUsImV4cCI6MjExMTQ5NDEyNX0.MSuaYucEZJMQ1rVtTmA0HCX5R7m9liU5KfU6AMznn5o';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: safeStorage,
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export const CAMEROON_CITIES = [
  'Yaoundé',
  'Douala',
  'Bafoussam',
  'Bamenda',
  'Garoua',
  'Maroua',
  'Ngaoundéré',
  'Kribi',
  'Limbe',
  'Buea',
  'Dschang',
  'Foumban',
  'Bertoua',
  'Ebolowa',
  'Edéa',
  'Kumba',
  'Nkongsamba',
  'Sangmélima',
] as const;

export interface RoleMeta {
  id: UserRole;
  label_fr: string;
  label_en: string;
  desc_fr: string;
  desc_en: string;
  emoji: string;
  defaultDomain: string;
}

export const USER_ROLES: RoleMeta[] = [
  {
    id: 'client',
    label_fr: 'Client',
    label_en: 'Client',
    desc_fr: 'Trouver des services & utiliser les IA',
    desc_en: 'Find services & use domain AIs',
    emoji: '👤',
    defaultDomain: 'business-commerce',
  },
  {
    id: 'provider',
    label_fr: 'Prestataire',
    label_en: 'Provider',
    desc_fr: 'Proposer mes services en FCFA',
    desc_en: 'Offer my services in FCFA',
    emoji: '🛠️',
    defaultDomain: 'carriere-metiers',
  },
  {
    id: 'student',
    label_fr: 'Élève / Étudiant',
    label_en: 'Student',
    desc_fr: 'Répétiteur IA, BEPC, BAC & concours',
    desc_en: 'AI Tutor, BEPC, BAC & exams',
    emoji: '🎓',
    defaultDomain: 'education',
  },
  {
    id: 'teacher',
    label_fr: 'Enseignant',
    label_en: 'Teacher',
    desc_fr: 'Encadrer et proposer des cours',
    desc_en: 'Teach and offer tutoring',
    emoji: '📚',
    defaultDomain: 'education',
  },
  {
    id: 'farmer',
    label_fr: 'Agriculteur',
    label_en: 'Farmer',
    desc_fr: 'Calendriers, météo, cultures & vente',
    desc_en: 'Calendars, weather, crops & sales',
    emoji: '🌱',
    defaultDomain: 'agriculture',
  },
  {
    id: 'trader',
    label_fr: 'Commerçant',
    label_en: 'Trader',
    desc_fr: 'Vendre, prix FCFA & Mobile Money',
    desc_en: 'Sell, FCFA pricing & Mobile Money',
    emoji: '🏪',
    defaultDomain: 'business-commerce',
  },
  {
    id: 'athlete',
    label_fr: 'Athlète',
    label_en: 'Athlete',
    desc_fr: 'Coaching sportif, nutrition & clubs',
    desc_en: 'Sports coaching, nutrition & clubs',
    emoji: '⚽',
    defaultDomain: 'sport',
  },
  {
    id: 'artist',
    label_fr: 'Artiste',
    label_en: 'Artist',
    desc_fr: 'Culture, musique, art & artisanat',
    desc_en: 'Culture, music, art & crafts',
    emoji: '🎨',
    defaultDomain: 'culture',
  },
  {
    id: 'doctor',
    label_fr: 'Médecin',
    label_en: 'Doctor',
    desc_fr: 'Orientation médicale & consultations',
    desc_en: 'Medical orientation & consultations',
    emoji: '🩺',
    defaultDomain: 'sante',
  },
];

export function getRoleMeta(role: UserRole): RoleMeta {
  return USER_ROLES.find((r) => r.id === role) || USER_ROLES[0];
}

export function formatFCFA(amount: number, lang: Language = 'fr'): string {
  const formatted = new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : 'en-US').format(amount);
  return `${formatted} FCFA`;
}

export function slugifyDomain(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'nouveau-domaine';
}
