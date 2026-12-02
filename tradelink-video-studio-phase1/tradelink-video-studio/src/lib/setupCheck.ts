// Setup check (Phase 5, Stage D): turns what the Studio can see into plain-words readiness items.
// Pure and read-only: nothing here changes data. The Studio cannot see the renderer directly, so its
// "last activity" is inferred from render jobs (when one was last taken or finished).
import { videoEligible, type Product } from './catalogue';
import type { MessageKey } from '../i18n/en';

export type Level = 'ok' | 'warn' | 'todo' | 'info';
export type SetupId = 'sync' | 'catalogue' | 'gaps' | 'renderer' | 'language';
export interface SetupItem { id: SetupId; level: Level; label: MessageKey; text: MessageKey; vars?: Record<string, string | number>; dateIso?: string; to?: string; go?: MessageKey }
export interface SyncRunRow { status: 'running' | 'succeeded' | 'failed'; started_at: string; finished_at: string | null }
export interface JobRow { status: string; created_at: string; claimed_at: string | null; finished_at: string | null }
export interface SetupInput { runs: SyncRunRow[]; products: Product[]; jobs: JobRow[]; now: Date }

export const STUCK_MINUTES = 10;
const ms = (iso: string | null) => (iso ? Date.parse(iso) : NaN);

/** Usable products that lack brand, package size, description or any price: their videos get fewer scenes. */
export function productGaps(products: Product[]): number {
  return products.filter((p) => videoEligible(p) && (!p.brand || !p.package_size || !p.description || (p.retail_price == null && p.sale_price == null))).length;
}

export function lastActivity(jobs: JobRow[]): string | null {
  let best = NaN; let iso: string | null = null;
  for (const j of jobs) for (const v of [j.claimed_at, j.finished_at]) { const t = ms(v); if (!Number.isNaN(t) && (Number.isNaN(best) || t > best)) { best = t; iso = v; } }
  return iso;
}

export function evaluateSetup(i: SetupInput): SetupItem[] {
  const out: SetupItem[] = [];
  // 1. Sync
  const lastOk = i.runs.find((r) => r.status === 'succeeded');
  const latest = i.runs[0];
  if (!latest) out.push({ id: 'sync', level: 'todo', label: 'setup.sync.label', text: 'setup.sync.none', to: '/catalogue/sync', go: 'setup.sync.go' });
  else if (latest.status === 'failed') out.push({ id: 'sync', level: 'warn', label: 'setup.sync.label', text: 'setup.sync.failed', to: '/catalogue/sync', go: 'setup.sync.go' });
  else if (lastOk) out.push({ id: 'sync', level: 'ok', label: 'setup.sync.label', text: 'setup.sync.ok', dateIso: lastOk.finished_at ?? lastOk.started_at, to: '/catalogue/sync', go: 'setup.sync.go' });
  else out.push({ id: 'sync', level: 'todo', label: 'setup.sync.label', text: 'setup.sync.none', to: '/catalogue/sync', go: 'setup.sync.go' });
  // 2. Catalogue
  const usable = i.products.filter(videoEligible).length;
  if (i.products.length === 0) out.push({ id: 'catalogue', level: 'todo', label: 'setup.cat.label', text: 'setup.cat.empty', to: '/catalogue/products', go: 'setup.cat.go' });
  else if (usable === 0) out.push({ id: 'catalogue', level: 'warn', label: 'setup.cat.label', text: 'setup.cat.none', vars: { n: i.products.length }, to: '/catalogue/products', go: 'setup.cat.go' });
  else out.push({ id: 'catalogue', level: 'ok', label: 'setup.cat.label', text: 'setup.cat.ok', vars: { u: usable, n: i.products.length } });
  // 3. Data gaps (only meaningful when something is usable)
  if (usable > 0) {
    const g = productGaps(i.products);
    out.push(g === 0 ? { id: 'gaps', level: 'ok', label: 'setup.gaps.label', text: 'setup.gaps.ok' }
      : { id: 'gaps', level: 'warn', label: 'setup.gaps.label', text: 'setup.gaps.some', vars: { n: g }, to: '/catalogue/products', go: 'setup.gaps.go' });
  }
  // 4. Renderer (inferred from jobs)
  const act = lastActivity(i.jobs);
  const actAge = act ? (i.now.getTime() - ms(act)) / 60000 : Infinity;
  const waiting = i.jobs.filter((j) => j.status === 'queued' && (i.now.getTime() - ms(j.created_at)) / 60000 > STUCK_MINUTES).length;
  if (waiting > 0 && actAge > STUCK_MINUTES) out.push({ id: 'renderer', level: 'warn', label: 'setup.rend.label', text: 'setup.rend.stuck', vars: { n: waiting } });
  else if (!act) out.push({ id: 'renderer', level: 'todo', label: 'setup.rend.label', text: 'setup.rend.never' });
  else if (actAge <= STUCK_MINUTES) out.push({ id: 'renderer', level: 'ok', label: 'setup.rend.label', text: 'setup.rend.recent', dateIso: act });
  else out.push({ id: 'renderer', level: 'ok', label: 'setup.rend.label', text: 'setup.rend.idle', dateIso: act });
  out.push({ id: 'language', level: 'info', label: 'setup.lang.label', text: 'setup.lang.body' });
  return out;
}

export function fill(text: string, vars: Record<string, string | number> = {}): string {
  return text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

/** Overall: how many of the real checks (not 'info') are ready. */
export function readiness(items: SetupItem[]): { ready: number; total: number } {
  const real = items.filter((x) => x.level !== 'info');
  return { ready: real.filter((x) => x.level === 'ok').length, total: real.length };
}
