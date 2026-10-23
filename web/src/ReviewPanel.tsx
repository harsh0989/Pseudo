import type { Review } from './api';
import type { Session } from './session';

const mmss = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;

const List = ({ title, items }: { title: string; items: string[] }) =>
  items.length ? <><h3>{title}</h3><ul>{items.map(i => <li key={i}>{i}</li>)}</ul></> : null;

export function ReviewPanel({ review, s }: { review: Review | null; s: Session }) {
  if (!review) return <p className="muted">Reviewing your plan and code…</p>;
  return (
    <section className="panel">
      <h2>Plan score: {review.planScore}/10</h2>
      <p>{review.summary}</p>
      <p>You said {review.complexity.stated}. The code is {review.complexity.actual} ({review.complexity.correct ? 'match' : 'mismatch'}).</p>
      <List title="Edge cases you named" items={review.edgeCases.named} />
      <List title="Edge cases you missed" items={review.edgeCases.missed} />
      <List title="Where the code left the plan" items={review.divergences} />
      <List title="Improvements" items={review.improvements} />
      <h3>Session timeline</h3>
      <ul>
        {s.events.filter(e => e.kind !== 'snapshot').map((e, i) => (
          <li key={i}>{mmss(e.t)}: {e.kind === 'hint' ? `hint ${e.note}` : `${e.note} phase`}</li>
        ))}
      </ul>
    </section>
  );
}