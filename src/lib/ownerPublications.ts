import { supabase, SUPABASE_ANON_KEY, SUPABASE_URL } from './supabase';
import { compressImageFile } from './communityHub';
import type { PublicationItem } from '../types';

export async function uploadPublicationBanner(
  file: File
): Promise<{ url?: string; error?: string }> {
  if (!file.type.startsWith('image/')) {
    return { error: 'Format image requis (JPG, PNG, WebP).' };
  }
  try {
    const compressed = await compressImageFile(file, 1280, 0.85);
    const filePath = `banners/pub-${Date.now()}.jpg`;
    const { error: uploadError } = await supabase.storage
      .from('publication-media')
      .upload(filePath, compressed, {
        contentType: 'image/jpeg',
        upsert: true,
        cacheControl: '3600',
      });
    if (uploadError) return { error: uploadError.message };
    const { data: pub } = supabase.storage.from('publication-media').getPublicUrl(filePath);
    return { url: pub.publicUrl };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Erreur upload bannière' };
  }
}

export async function fetchCameroonNewsDraftsForOwner(
  topic: 'all' | 'concours' | 'business' | 'agriculture' = 'all'
): Promise<{
  drafts: Array<Partial<PublicationItem>>;
  error?: string;
}> {
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.access_token) {
      return { drafts: [], error: 'Session propriétaire requise.' };
    }
    const res = await fetch(`${SUPABASE_URL}/functions/v1/cameroon-news-curator`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ topic }),
    });
    const json = await res.json();
    if (!res.ok || !json?.ok) {
      return { drafts: [], error: json?.error || 'Impossible de récupérer les actualités.' };
    }
    return { drafts: (json.drafts as Array<Partial<PublicationItem>>) || [] };
  } catch (err) {
    return {
      drafts: [],
      error: err instanceof Error ? err.message : 'Erreur réseau actualités',
    };
  }
}
