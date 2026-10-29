import { useCallback, useState } from 'react';
import { useSession } from './session';
import { PlanPanel } from './PlanPanel';
import { CodeEditor } from './CodeEditor';
import { ReviewPanel } from './ReviewPanel';
import { History } from './History';
import { getHint, getReview, saveNotes, saveSession, type Review } from './api';

const PHASES = ['plan', 'code', 'review'] as const;
const LANGS = [['python', 'Python'], ['javascript', 'JavaScript'], ['typescript', 'TypeScript'], ['java', 'Java'], ['cpp', 'C++']];

export default function App() {
  const [s, d] = useSession();
  const [key, setKey] = useState(() => sessionStorage.getItem('key') ?? '');
  const [lang, setLang] = useState('python');
  const [view, setView] = useState<'practice' | 'history'>('practice');
  const [review, setReview] = useState<Review | null>(null);
  const [hints, setHints] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [savedId, setSavedId] = useState<number | null>(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const snap = useCallback(() => d({ type: 'snapshot' }), [d]);
  const current = PHASES.indexOf(s.phase);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setErr(''); setNotice('');
    try { await fn(); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  const submit = () => run(async () => {
    snap(); d({ type: 'phase', phase: 'review' });
    const r = await getReview(s, key);
    setReview(r);
    try {
      setSavedId(await saveSession({ slug: s.slug, language: lang, plan: s.plan, code: s.code, review: r, durationMs: Date.now() - s.startedAt }));
    } catch {
      setNotice('Review done, but it could not be saved. Start the database to keep history.');
    }
  });
  const hint = () => run(async () => {
    const level = hints.length + 1;
    d({ type: 'hint', level });
    setHints([...hints, (await getHint(s, key, level)).hint]);
  });
  const saveNote = () => run(async () => {
    if (savedId === null) { setNotice('Notes need the database. Start it to save them.'); return; }
    await saveNotes(savedId, notes);
    setNotice('Notes saved.');
  });

  return (
    <main className="app">
      <header className="top">
        <div className="brand"><h1>Pseudo</h1><p>Write the plan before the code.</p></div>
        <ol className="steps">
          {PHASES.map((p, i) => <li key={p} className={i === current ? 'on' : i < current ? 'done' : ''}>{p}</li>)}
        </ol>
        <div className="right">
          <input className="key" type="password" placeholder="Anthropic API key" value={key}
            onChange={e => { setKey(e.target.value); sessionStorage.setItem('key', e.target.value); }} />
          <button className="secondary" onClick={() => setView(view === 'history' ? 'practice' : 'history')}>
            {view === 'history' ? 'Practice' : 'History'}
          </button>
        </div>
      </header>

      {err && <p className="err">{err}</p>}
      {notice && <p className="muted">{notice}</p>}

      {view === 'history' && <History />}

      {view === 'practice' && s.phase === 'plan' && (
        <PlanPanel s={s} set={(field, value) => d({ type: 'set', field, value })} onStart={() => d({ type: 'phase', phase: 'code' })} />
      )}

      {view === 'practice' && s.phase === 'code' && (
        <div className="work">
          <aside className="card">
            <h2>Your plan</h2>
            <pre className="plan-text">{s.plan}</pre>
            {hints.map((h, i) => <div className="hint-card" key={i}><strong>Hint {i + 1}</strong><pre>{h}</pre></div>)}
          </aside>
          <div className="editor">
            <CodeEditor code={s.code} language={lang} onChange={value => d({ type: 'set', field: 'code', value })} onSnapshot={snap} />
          </div>
          <footer>
            <select value={lang} onChange={e => setLang(e.target.value)} aria-label="Language">
              {LANGS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
            <button onClick={submit} disabled={busy || !key}>{busy ? 'Working…' : 'Submit for review'}</button>
            <button className="secondary" onClick={hint} disabled={busy || !key || hints.length >= 3}>
              {hints.length >= 3 ? 'No hints left' : `Hint ${hints.length + 1} of 3`}
            </button>
            {!key && <span className="muted">Add your API key to submit or ask for hints.</span>}
          </footer>
        </div>
      )}

      {view === 'practice' && s.phase === 'review' && (
        <>
          <ReviewPanel review={review} s={s} notes={notes} setNotes={setNotes} onSaveNotes={saveNote} busy={busy} />
          {!review && err && <button onClick={submit} disabled={busy}>Try again</button>}
          {review && <button className="secondary" onClick={() => window.location.reload()}>New session</button>}
        </>
      )}
    </main>
  );
}
