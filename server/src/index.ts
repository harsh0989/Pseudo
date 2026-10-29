import express from 'express';
import { migrate, pool } from './db.js';

const app = express();
app.use(express.json({ limit: '300kb' }));

const PROVIDER = process.env.PROVIDER ?? 'anthropic'; // 'anthropic' | 'local'
const MODEL = process.env.MODEL ?? (PROVIDER === 'local' ? '' : 'claude-sonnet-5-5');
const LOCAL_URL = process.env.LOCAL_URL ?? 'http://localhost:11434/v1'; // Ollama default

const REVIEW_SYS = `You are a strict but kind coding-interview coach. Return ONLY JSON:
{"planScore":0-10,"summary":string,"complexity":{"stated":string,"actual":string,"correct":boolean},
"edgeCases":{"named":string[],"missed":string[]},"divergences":string[],"improvements":string[]}.
Compare the written plan with the final code and the code snapshots (oldest to newest).
divergences = where the code departed from the plan and why that likely happened.
Never write full solution code.`;

const HINT_SYS = (level: number) => `You are a coding coach giving hint level ${level} of 3.
Level 1: name the pattern family only. Level 2: the key insight in two sentences.
Level 3: outline the approach in steps. Never write code. Use the user's plan so you don't repeat what they already know.`;

// The user's key is forwarded per request. Nothing is stored or logged.
async function askAnthropic(key: string, system: string, user: string): Promise<string> {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: MODEL, max_tokens: 1500, system, messages: [{ role: 'user', content: user }] }),
  });
  if (!r.ok) throw new Error(r.status === 401 ? 'Invalid API key' : `Model call failed (${r.status})`);
  const d: any = await r.json();
  return d.content.filter((b: any) => b.type === 'text').map((b: any) => b.text).join('');
}

// Any OpenAI-compatible server (Ollama, llama.cpp, vLLM).
async function askLocal(system: string, user: string): Promise<string> {
  if (!MODEL) throw new Error('Set MODEL to your local model name');
  const r = await fetch(`${LOCAL_URL}/chat/completions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model: MODEL, max_tokens: 1500, messages: [{ role: 'system', content: system }, { role: 'user', content: user }] }),
  });
  if (!r.ok) throw new Error(`Local model failed (${r.status})`);
  const d: any = await r.json();
  return d.choices[0].message.content;
}

const ask = (key: string, system: string, user: string) =>
  PROVIDER === 'local' ? askLocal(system, user) : askAnthropic(key, system, user);

function context(b: any): string {
  const snaps = (b.snapshots ?? []).slice(-6).map((s: any) => `[${Math.round(s.t / 1000)}s]\n${s.code}`).join('\n---\n');
  return `PROBLEM:\n${b.problem}\n\nPLAN:\n${b.plan}\n\nFINAL CODE:\n${b.code}\n\nCODE SNAPSHOTS:\n${snaps}`;
}

const route = (fn: (b: any, key: string) => Promise<unknown>) =>
  async (req: express.Request, res: express.Response): Promise<void> => {
    const key = req.header('x-api-key') ?? '';
    if (!key && PROVIDER !== 'local') { res.status(400).json({ error: 'Add your API key first' }); return; }
    try { res.json(await fn(req.body, key)); }
    catch (e) { res.status(502).json({ error: (e as Error).message }); }
  };

app.post('/api/review', route(async (b, key) => {
  const t = await ask(key, REVIEW_SYS, context(b));
  return JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
}));

app.post('/api/hint', route(async (b, key) => {
  const level = Math.min(3, Math.max(1, Number(b.level) || 1));
  return { hint: await ask(key, HINT_SYS(level), context(b)) };
}));

// Session history (single user, local use).
app.post('/api/sessions', route(async (b) => {
  const r = await pool.query(
    'insert into sessions (slug, language, plan, code, review, duration_ms) values ($1,$2,$3,$4,$5,$6) returning id',
    [b.slug ?? '', b.language ?? '', b.plan ?? '', b.code ?? '', b.review ?? null, b.durationMs ?? 0],
  );
  return { id: r.rows[0].id };
}));

app.get('/api/sessions', route(async () =>
  (await pool.query('select id, slug, language, plan, notes, review, duration_ms, created_at from sessions order by id desc limit 50')).rows,
));

app.patch('/api/sessions/:id', async (req, res) => {
  try {
    await pool.query('update sessions set notes = $1 where id = $2', [req.body.notes ?? '', Number(req.params.id)]);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: (e as Error).message }); }
});

migrate().catch(e => console.error('Database unavailable (history disabled):', e.message));
app.listen(8787, () => console.log(`API on :8787 (${PROVIDER})`));
