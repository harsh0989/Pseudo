import { useCallback, useState } from 'react';
import { useSession } from './session';
import { PlanPanel } from './PlanPanel';
import { CodeEditor } from './CodeEditor';
import { ReviewPanel } from './ReviewPanel';
import { getHint, getReview, type Review } from './api';

const PHASES = ['plan', 'code', 'review'] as const;

export default function App() {
  const [s, d] = useSession();
  const [key, setKey] = useState(() => sessionStorage.getItem('key') ?? '');
  const [review, setReview] = useState<Review | null>(null);
  const [hints, setHints] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const snap = useCallback(() => d({ type: 'snapshot' }), [d]);
  const current = PHASES.indexOf(s.phase);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setErr('');
    try {
      await fn();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const submit = () =>
    run(async () => {
      snap();
      d({ type: 'phase', phase: 'review' });
      setReview(await getReview(s, key));
    });
  const hint = () =>
    run(async () => {
      const level = hints.length + 1;
      d({ type: 'hint', level });
      setHints([...hints, (await getHint(s, key, level)).hint]);
    });

  return (
    <main className="app">
      <header className="top">
        <div className="brand">
          <h1>Pseudo</h1>
          <p>Write the plan before the code.</p>
        </div>
        <ol className="steps">
          {PHASES.map((p, i) => (
            <li key={p} className={i === current ? 'on' : i < current ? 'done' : ''}>
              {p}
            </li>
          ))}
        </ol>
        <input
          className="key"
          type="password"
          placeholder="Anthropic API key"
          value={key}
          onChange={(e) => {
            setKey(e.target.value);
            sessionStorage.setItem('key', e.target.value);
          }}
        />
      </header>

      {err && <p className="err">{err}</p>}

      {s.phase === 'plan' && (
        <PlanPanel
          s={s}
          set={(field, value) => d({ type: 'set', field, value })}
          onStart={() => d({ type: 'phase', phase: 'code' })}
        />
      )}

      {s.phase === 'code' && (
        <div className="work">
          <aside className="card">
            <h2>Your plan</h2>
            <pre className="plan-text">{s.plan}</pre>
            {hints.map((h, i) => (
              <div className="hint-card" key={i}>
                <strong>Hint {i + 1}</strong>
                <pre>{h}</pre>
              </div>
            ))}
          </aside>
          <div className="editor">
            <CodeEditor
              code={s.code}
              onChange={(value) => d({ type: 'set', field: 'code', value })}
              onSnapshot={snap}
            />
          </div>
          <footer>
            <button onClick={submit} disabled={busy || !key}>
              {busy ? 'Working…' : 'Submit for review'}
            </button>
            <button className="secondary" onClick={hint} disabled={busy || !key || hints.length >= 3}>
              {hints.length >= 3 ? 'No hints left' : `Hint ${hints.length + 1} of 3`}
            </button>
            {!key && <span className="muted">Add your API key to submit or ask for hints.</span>}
          </footer>
        </div>
      )}

      {s.phase === 'review' && <ReviewPanel review={review} s={s} />}
    </main>
  );
}