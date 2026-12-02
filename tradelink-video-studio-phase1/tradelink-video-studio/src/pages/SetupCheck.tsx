import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { formatDate, type Product } from '../lib/catalogue';
import { evaluateSetup, fill, readiness, type JobRow, type SetupItem, type SyncRunRow } from '../lib/setupCheck';
import { Loading } from '../components/Loading';
import { useI18n } from '../i18n/i18n';

const MARK: Record<SetupItem['level'], string> = { ok: '✔', warn: '⚠', todo: '○', info: 'ℹ' };

/** Read-only "is everything ready?" page, in plain words. Changes no data. */
export function SetupCheck() {
  const { t } = useI18n();
  const [items, setItems] = useState<SetupItem[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    if (!supabase) return;
    const db = supabase;
    setFailed(false);
    const [r, p, j] = await Promise.all([
      db.from('sync_runs').select('status, started_at, finished_at').order('started_at', { ascending: false }).limit(10),
      db.from('products').select('id, name, description, brand, package_size, retail_price, sale_price, active, image_approved, image_path'),
      db.from('render_jobs').select('status, created_at, claimed_at, finished_at').order('created_at', { ascending: false }).limit(50),
    ]);
    // sync_runs is owner-only: for other roles it comes back empty, which must not read as a failure.
    if (p.error || j.error) return setFailed(true);
    setItems(evaluateSetup({ runs: (r.data ?? []) as SyncRunRow[], products: (p.data ?? []) as Product[], jobs: (j.data ?? []) as JobRow[], now: new Date() }));
  }, []);
  useEffect(() => { void load(); }, [load]);

  if (failed) return <p className="error" role="alert">{t('setup.load.error')}</p>;
  if (!items) return <Loading />;
  const { ready, total } = readiness(items);
  return (
    <div className="stack" data-testid="setup-check">
      <section className="hero">
        <div>
          <h1>{t('setup.title')}</h1>
          <p>{t('setup.intro')}</p>
          <p className="muted" data-testid="setup-score">{ready} / {total}</p>
        </div>
        <button type="button" className="btn" onClick={() => { setItems(null); void load(); }}>{t('setup.refresh')}</button>
      </section>
      <ul className="setup-list">
        {items.map((it) => (
          <li key={it.id} className={`card setup-item lvl-${it.level}`} data-testid={`setup-${it.id}`}>
            <span className="lvl-mark" aria-hidden="true">{MARK[it.level]}</span>
            <div className="setup-body">
              <h2>{t(it.label)} <span className={`lvl-tag lvl-${it.level}`}>{t(`setup.lvl.${it.level}` as 'setup.lvl.ok')}</span></h2>
              <p>{fill(t(it.text), { ...it.vars, ...(it.dateIso ? { date: formatDate(it.dateIso) } : {}) })}</p>
              {it.id === 'renderer' && <p className="muted small">{t('setup.rend.note')}</p>}
              {it.to && it.go && <Link className="btn" to={it.to}>{t(it.go)}</Link>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
