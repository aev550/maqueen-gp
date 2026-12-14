import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isConfigured = Boolean(url && key && !url.includes('YOUR_PROJECT_REF'));
export const supabase = createClient(url || 'https://example.supabase.co', key || 'missing-key', {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});

export function loginEmail(kind: 'admin' | 'student', identifier: string) {
  const safe = identifier.trim().toLowerCase();
  return `${kind === 'admin' ? 'admin' : 'aluno'}-${safe}@maqueen.invalid`;
}

export const PALETTE = [
  { id: 'red', name: 'Vermelho Turbo', color: '#ef4444' },
  { id: 'blue', name: 'Azul Elétrico', color: '#3b82f6' },
  { id: 'emerald', name: 'Verde Néon', color: '#10b981' },
  { id: 'amber', name: 'Amarelo Relâmpago', color: '#f59e0b' },
  { id: 'purple', name: 'Roxo Cibernético', color: '#8b5cf6' },
  { id: 'cyan', name: 'Ciano Laser', color: '#06b6d4' },
  { id: 'pink', name: 'Rosa Nitro', color: '#ec4899' },
  { id: 'orange', name: 'Laranja Fogo', color: '#f97316' },
];

export type Theme = 'autodromo' | 'escalada' | 'espaco' | 'regata';
export type Profile = { id: string; role: 'admin' | 'student'; project_id: string; username: string | null; student_number: string | null; name: string; is_super: boolean };

export function themeIcon(theme: Theme) {
  return theme === 'escalada' ? '🧗' : theme === 'espaco' ? '🚀' : theme === 'regata' ? '⛵' : '🏎️';
}

export function messageOf(error: unknown) {
  return error instanceof Error ? error.message : 'Ocorreu um erro. Tenta novamente.';
}
