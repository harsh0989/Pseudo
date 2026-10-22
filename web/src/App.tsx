import { useCallback } from 'react';
import { useSession } from './session';
import { PlanPanel } from './PlanPanel';
import { CodeEditor } from './CodeEditor';

const PHASES = ['plan', 'code', 'review'] as const;

export default function App() {
  const [s, d] = useSession();
  const snap = useCallback(() => d({ type: 'snapshot' }), [d]);
  return (
    <main>
      <header>
        <h1>Plan first</h1>
        <ol className="phases">{PHASES.map(p => <li key={p} className={p === s.phase ? 'on' : ''}>{p}</li>)}</ol>
      </header>
      {s.phase === 'plan' && (
        <PlanPanel s={s} set={(field, value) => d({ type: 'set', field, value })} onStart={() => d({ type: 'phase', phase: 'code' })} />
      )}
      {s.phase === 'code' && (
        <div className="work">
          <aside className="panel"><h2>Your plan</h2><pre>{s.plan}</pre></aside>
          <div className="editor"><CodeEditor code={s.code} onChange={value => d({ type: 'set', field: 'code', value })} onSnapshot={snap} /></div>
          <footer><button onClick={() => { snap(); d({ type: 'phase', phase: 'review' }); }}>Submit for review</button></footer>
        </div>
      )}
      {s.phase === 'review' && <p className="muted">Review comes next.</p>}
    </main>
  );
}