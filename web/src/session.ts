import { useReducer } from 'react';

export type Phase = 'plan' | 'code' | 'review';
export interface Ev { t: number; kind: 'phase' | 'snapshot' | 'hint'; note?: string; code?: string }
export interface Session {
  phase: Phase; startedAt: number; slug: string;
  problem: string; plan: string; code: string; events: Ev[];
}
type Field = 'slug' | 'problem' | 'plan' | 'code';
type Action =
  | { type: 'set'; field: Field; value: string }
  | { type: 'phase'; phase: Phase }
  | { type: 'snapshot' }
  | { type: 'hint'; level: number };

export const PLAN_MIN = 40; // plan lock: characters required before coding

export const slugFromUrl = (u: string) =>
  u.match(/problems\/([\w-]+)/)?.[1] ?? '';

const initial = (): Session => ({
  phase: 'plan', startedAt: Date.now(), slug: '',
  problem: '', plan: '', code: '', events: [],
});

const stamp = (s: Session, kind: Ev['kind'], extra: Partial<Ev> = {}): Ev =>
  ({ t: Date.now() - s.startedAt, kind, ...extra });

function reducer(s: Session, a: Action): Session {
  switch (a.type) {
    case 'set':
      return { ...s, [a.field]: a.value };
    case 'phase':
      if (a.phase === 'code' && s.plan.trim().length < PLAN_MIN) return s;
      return { ...s, phase: a.phase, events: [...s.events, stamp(s, 'phase', { note: a.phase })] };
    case 'snapshot':
      return { ...s, events: [...s.events, stamp(s, 'snapshot', { code: s.code })] };
    case 'hint':
      return { ...s, events: [...s.events, stamp(s, 'hint', { note: String(a.level) })] };
  }
}

export const useSession = () => useReducer(reducer, undefined, initial);
