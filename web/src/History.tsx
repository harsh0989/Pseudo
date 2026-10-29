import { useEffect, useState } from 'react';
import { listSessions, type SavedSession } from './api';

export function History() {
  const [rows, setRows] = useState<SavedSession[] | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    listSessions().then(setRows).catch(() => setErr('History needs the database. Run: docker compose up -d'));
  }, []);

  if (err) return <p className="err">{err}</p>;
  if (!rows) return <p className="muted">Loading…</p>;
  if (!rows.length) return <p className="muted">No sessions yet. Finish a review and it shows up here.</p>;
  return (
    <div className="history">
      {rows.map(r => (
        <section className="card" key={r.id}>
          <h2>{r.slug || 'Untitled problem'}</h2>
          <p className="muted">
            {new Date(r.created_at).toLocaleString()} · {r.language} · {Math.round(r.duration_ms / 60000)} min
            {r.review ? ` · plan score ${r.review.planScore}/10` : ''}
          </p>
          {r.notes && <p>{r.notes}</p>}
          <details><summary>Plan</summary><pre className="plan-text">{r.plan}</pre></details>
        </section>
      ))}
    </div>
  );
}
