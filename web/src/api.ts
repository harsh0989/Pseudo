import type { Session } from './session';

export interface Review {
  planScore: number; summary: string;
  complexity: { stated: string; actual: string; correct: boolean };
  edgeCases: { named: string[]; missed: string[] };
  divergences: string[]; improvements: string[];
}
export interface SavedSession {
  id: number; slug: string; language: string; plan: string; notes: string;
  review: Review | null; created_at: string; duration_ms: number;
}

const body = (s: Session) => ({
  problem: s.problem, plan: s.plan, code: s.code,
  snapshots: s.events.filter(e => e.code !== undefined).map(e => ({ t: e.t, code: e.code })),
});

async function call<T>(method: string, path: string, payload?: unknown, key = ''): Promise<T> {
  const r = await fetch(path, {
    method,
    headers: { 'content-type': 'application/json', ...(key ? { 'x-api-key': key } : {}) },
    body: payload === undefined ? undefined : JSON.stringify(payload),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((data as { error?: string }).error ?? 'Request failed');
  return data as T;
}

export const getReview = (s: Session, key: string) => call<Review>('POST', '/api/review', body(s), key);
export const getHint = (s: Session, key: string, level: number) =>
  call<{ hint: string }>('POST', '/api/hint', { ...body(s), level }, key);
export const saveSession = async (p: {
  slug: string; language: string; plan: string; code: string; review: Review; durationMs: number;
}) => (await call<{ id: number }>('POST', '/api/sessions', p)).id;
export const saveNotes = (id: number, notes: string) => call('PATCH', `/api/sessions/${id}`, { notes });
export const listSessions = () => call<SavedSession[]>('GET', '/api/sessions');
