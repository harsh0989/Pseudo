import type { Session } from './session';

export interface Review {
  planScore: number; summary: string;
  complexity: { stated: string; actual: string; correct: boolean };
  edgeCases: { named: string[]; missed: string[] };
  divergences: string[]; improvements: string[];
}

const body = (s: Session) => ({
  problem: s.problem, plan: s.plan, code: s.code,
  snapshots: s.events.filter(e => e.code !== undefined).map(e => ({ t: e.t, code: e.code })),
});

async function post<T>(path: string, key: string, payload: unknown): Promise<T> {
  const r = await fetch(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': key },
    body: JSON.stringify(payload),
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error ?? 'Request failed');
  return data as T;
}

export const getReview = (s: Session, key: string) => post<Review>('/api/review', key, body(s));
export const getHint = (s: Session, key: string, level: number) =>
  post<{ hint: string }>('/api/hint', key, { ...body(s), level });