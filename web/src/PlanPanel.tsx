import { PLAN_MIN, slugFromUrl, type Session } from './session';

interface Props {
  s: Session;
  set: (f: 'slug' | 'problem' | 'plan', v: string) => void;
  onStart: () => void;
}

export function PlanPanel({ s, set, onStart }: Props) {
  const ready = s.plan.trim().length >= PLAN_MIN;
  return (
    <section className="panel">
      <label>Problem link
        <input placeholder="Paste a problem link (optional)" onChange={e => set('slug', slugFromUrl(e.target.value))} />
      </label>
      {s.slug && <span className="muted">Detected: {s.slug}</span>}
      <label>Problem statement
        <textarea value={s.problem} onChange={e => set('problem', e.target.value)} placeholder="Paste the problem here. It is used for your review and never stored." />
      </label>
      <label>Your plan
        <textarea value={s.plan} onChange={e => set('plan', e.target.value)} placeholder="Approach, expected time and space complexity, edge cases." />
      </label>
      <button disabled={!ready} onClick={onStart}>Start coding</button>
      {!ready && <span className="muted">Write at least {PLAN_MIN} characters of plan to unlock the editor.</span>}
    </section>
  );
}