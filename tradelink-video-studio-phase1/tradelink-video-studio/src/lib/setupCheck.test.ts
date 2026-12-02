import { describe, expect, it } from 'vitest';
import { evaluateSetup, fill, productGaps, readiness, type JobRow, type SyncRunRow } from './setupCheck';
import type { Product } from './catalogue';

const now = new Date('2026-12-02T10:00:00Z');
const ago = (min: number) => new Date(now.getTime() - min * 60000).toISOString();
const prod = (o: Partial<Product> = {}): Product => ({
  id: 'p', name: 'Oil', description: 'd', category_id: null, supplier_id: null, brand: 'B', unit: null, package_size: '5 L', min_order_quantity: null,
  retail_price: 10, sale_price: null, stock_status: 'unknown', stock_quantity: null, image_path: 'a.jpg', image_approved: true, active: true, created_at: '', updated_at: '', ...o,
});
const run = (status: SyncRunRow['status'], min = 5): SyncRunRow => ({ status, started_at: ago(min + 1), finished_at: status === 'running' ? null : ago(min) });
const job = (o: Partial<JobRow>): JobRow => ({ status: 'succeeded', created_at: ago(60), claimed_at: null, finished_at: null, ...o });
const get = (items: ReturnType<typeof evaluateSetup>, id: string) => items.find((i) => i.id === id)!;

describe('setup check', () => {
  it('a brand-new studio shows todo items and points to the right page', () => {
    const r = evaluateSetup({ runs: [], products: [], jobs: [], now });
    expect(get(r, 'sync')).toMatchObject({ level: 'todo', to: '/catalogue/sync' });
    expect(get(r, 'catalogue').level).toBe('todo');
    expect(r.find((i) => i.id === 'gaps')).toBeUndefined();
    expect(get(r, 'renderer')).toMatchObject({ level: 'todo', text: 'setup.rend.never' });
  });
  it('sync: failed latest run warns, success is ready with its date', () => {
    expect(get(evaluateSetup({ runs: [run('failed')], products: [], jobs: [], now }), 'sync').level).toBe('warn');
    const ok = get(evaluateSetup({ runs: [run('succeeded', 30)], products: [], jobs: [], now }), 'sync');
    expect(ok.level).toBe('ok'); expect(ok.dateIso).toBeTruthy();
    expect(get(evaluateSetup({ runs: [run('failed', 1), run('succeeded', 90)], products: [], jobs: [], now }), 'sync').level).toBe('warn');
  });
  it('catalogue: products but none usable warns; usable counts shown', () => {
    expect(get(evaluateSetup({ runs: [], products: [prod({ image_approved: false })], jobs: [], now }), 'catalogue').level).toBe('warn');
    const ok = get(evaluateSetup({ runs: [], products: [prod(), prod({ active: false })], jobs: [], now }), 'catalogue');
    expect(ok).toMatchObject({ level: 'ok', vars: { u: 1, n: 2 } });
  });
  it('gaps: counts only usable products that lack brand, package size, description or price', () => {
    expect(productGaps([prod(), prod({ brand: null }), prod({ retail_price: null, sale_price: null }), prod({ active: false, brand: null })])).toBe(2);
    expect(get(evaluateSetup({ runs: [], products: [prod()], jobs: [], now }), 'gaps').level).toBe('ok');
    expect(get(evaluateSetup({ runs: [], products: [prod({ description: null })], jobs: [], now }), 'gaps')).toMatchObject({ level: 'warn', vars: { n: 1 } });
  });
  it('renderer: recent, idle and stuck are told apart from job activity', () => {
    expect(get(evaluateSetup({ runs: [], products: [], jobs: [job({ claimed_at: ago(60), finished_at: ago(3) })], now }), 'renderer').text).toBe('setup.rend.recent');
    expect(get(evaluateSetup({ runs: [], products: [], jobs: [job({ finished_at: ago(300) })], now }), 'renderer').text).toBe('setup.rend.idle');
    const stuck = get(evaluateSetup({ runs: [], products: [], jobs: [job({ status: 'queued', created_at: ago(25) })], now }), 'renderer');
    expect(stuck).toMatchObject({ level: 'warn', text: 'setup.rend.stuck', vars: { n: 1 } });
    // a queued job that is only 2 minutes old is not "stuck" yet
    expect(get(evaluateSetup({ runs: [], products: [], jobs: [job({ status: 'queued', created_at: ago(2) })], now }), 'renderer').level).toBe('todo');
    // waiting but the renderer was active 1 minute ago: busy, not stuck
    expect(get(evaluateSetup({ runs: [], products: [], jobs: [job({ status: 'queued', created_at: ago(25) }), job({ claimed_at: ago(1) })], now }), 'renderer').level).toBe('ok');
  });
  it('language item is information only and never counts against readiness', () => {
    const r = evaluateSetup({ runs: [run('succeeded')], products: [prod()], jobs: [job({ finished_at: ago(2) })], now });
    expect(get(r, 'language').level).toBe('info');
    expect(readiness(r)).toEqual({ ready: 4, total: 4 });
  });
  it('fill replaces {placeholders} and leaves unknown ones', () => {
    expect(fill('{u} of {n} {x}', { u: 1, n: 2 })).toBe('1 of 2 {x}');
  });
});
