import pg from 'pg';

const url = process.env.DATABASE_URL ?? 'postgres://postgres:pseudo@localhost:5432/pseudo';
export const pool = new pg.Pool({ connectionString: url });

// Stores your plan, code, review and notes. The problem statement is never stored.
export const migrate = () => pool.query(`
  create table if not exists sessions (
    id serial primary key,
    slug text not null default '',
    language text not null default '',
    plan text not null,
    code text not null,
    review jsonb,
    notes text not null default '',
    duration_ms int not null default 0,
    created_at timestamptz not null default now()
  )`);
