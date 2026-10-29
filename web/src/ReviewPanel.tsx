import type { Review } from './api';
import type { Session } from './session';

const mmss = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;

const List = ({ title, items }: { title: string; items: string[] }) =>
  items.length ? <><h3>{title}</h3><ul>{items.map(i => <li key={i}>{i}</li>)}</ul></> : null;

function Timeline({ s }: { s: Session }) {
  const end = Math.max(1, ...s.events.map(e => e.t));
  const x = (t: number) => 8 + (t / end) * 584;
  return (
    <svg viewBox="0 0 600 64" role="img" aria-label="Session timeline" className="timeline">
      <line x1="8" x2="592" y1="32" y2="32" stroke="var(--line)" strokeWidth="2" />
      {s.events.map((e, i) =>
        e.kind === 'snapshot'
          ? <line key={i} x1={x(e.t)} x2={x(e.t)} y1="24" y2="40" stroke="var(--accent)" strokeWidth="2" />
          : <circle key={i} cx={x(e.t)} cy="32" r="7" fill={e.kind === 'hint' ? 'var(--warn)' : 'var(--ok)'} />)}
    </svg>
  );
}

interface Props {
  review: Review | null; s: Session; notes: string;
  setNotes: (v: string) => void; onSaveNotes: () => void; busy: boolean;
}

export function ReviewPanel({ review, s, notes, setNotes, onSaveNotes, busy }: Props) {
  if (!review) return <p className="muted">Reviewing your plan and code…</p>;
  const codeAt = s.events.find(e => e.kind === 'phase' && e.note === 'code')?.t ?? 0;
  const endAt = s.events.reduce((m, e) => Math.max(m, e.t), 0);
  const hints = s.events.filter(e => e.kind === 'hint').length;
  return (
    <div className="review">
      <section className="panel">
        <h2>Plan score: {review.planScore}/10</h2>
        <p>{review.summary}</p>
        <p>You said {review.complexity.stated}. The code is {review.complexity.actual} ({review.complexity.correct ? 'match' : 'mismatch'}).</p>
        <List title="Edge cases you named" items={review.edgeCases.named} />
        <List title="Edge cases you missed" items={review.edgeCases.missed} />
        <List title="Where the code left the plan" items={review.divergences} />
        <List title="Improvements" items={review.improvements} />
      </section>
      <section className="panel">
        <h2>Session timeline</h2>
        <p className="muted">Planned for {mmss(codeAt)}, coded for {mmss(endAt - codeAt)}, {hints} hint{hints === 1 ? '' : 's'} used.</p>
        <Timeline s={s} />
        <p className="muted">Green: phase change. Red: hint. Blue ticks: code snapshots.</p>
      </section>
      <section className="panel">
        <h2>Your notes</h2>
        <textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="What tripped you up? What would you do differently?" />
        <button className="secondary" onClick={onSaveNotes} disabled={busy}>Save notes</button>
      </section>
    </div>
  );
}
