import { createServerClient as createSsrServerClient } from '@supabase/ssr';
import { createClient as createJsClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

export function isSupabaseConfigured(): boolean {
  return Boolean(url && anon && !url.includes('xyzcompany'));
}

/** Client-side (browser). Em modo sem credenciais retorna null -> app usa store local/offline. */
export function getBrowserClient() {
  if (!isSupabaseConfigured()) return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return createJsClient(url, anon) as any;
}

export async function createServerClient(cookieStore: {
  getAll: () => { name: string; value: string }[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setAll: (cookies: { name: string; value: string; options?: any }[]) => void;
}) {
  if (!isSupabaseConfigured()) return null;
  return createSsrServerClient(url, anon, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (cookiesToSet: { name: string; value: string; options?: object }[]) => cookieStore.setAll(cookiesToSet),
    },
  });
}
