import { PLAN_MIN, slugFromUrl, type Session } from './session';

interface Props {
  s: Session;
  set: (f: 'slug' | 'problem' | 'plan', v: string) => void;
  onStart: () => void;
}

export function PlanPanel({ s, set, onStart }: Props) {
  const len = s.plan.trim().length;
  const ready = len >= PLAN_MIN;
  return (
    <div className="plan-grid">
      <section className="card">
        <h2>Problem</h2>
        <label>
          Link (optional)
          <input
            placeholder="Paste a problem link"
            onChange={(e) => set('slug', slugFromUrl(e.target.value))}
          />
        </label>
        {s.slug && <span className="muted">Detected: {s.slug}</span>}
        <label>
          Statement
          <textarea
            value={s.problem}
            onChange={(e) => set('problem', e.target.value)}
            placeholder="Paste the problem here."
          />
        </label>
        <p className="muted">You paste it, it is used for your review, and it is never stored.</p>
      </section>
      <section className="card">
        <h2>Your plan</h2>
        <p className="muted">
          Approach, time and space complexity, edge cases. Write it before you touch code.
        </p>
        <textarea
          className="mono"
          value={s.plan}
          onChange={(e) => set('plan', e.target.value)}
          placeholder={'1. Brute force: ...\n2. Better: use a hash map ...\nComplexity: O(n) time, O(n) space\nEdge cases: empty input, duplicates'}
        />
        <div className={`meter${ready ? ' full' : ''}`}>
          <span style={{ width: `${Math.min(100, (len / PLAN_MIN) * 100)}%` }} />
        </div>
        <button disabled={!ready} onClick={onStart}>
          {ready ? 'Start coding' : `${PLAN_MIN - len} more characters to unlock the editor`}
        </button>
      </section>
    </div>
  );
}
