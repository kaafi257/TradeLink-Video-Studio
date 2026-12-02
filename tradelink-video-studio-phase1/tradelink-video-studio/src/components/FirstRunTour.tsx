import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '../i18n/i18n';
import { fill } from '../lib/setupCheck';
import type { MessageKey } from '../i18n/en';

const KEY = 'studio.tour';
export const TOUR_STEPS = [
  { n: 1, to: '/catalogue/sync' },
  { n: 2, to: '/videos/quick' },
  { n: 3, to: '/videos' },
  { n: 4, to: '/setup' },
] as const;

function readHidden(): boolean {
  try { return window.localStorage.getItem(KEY) === 'hidden'; } catch { return false; }
}
function writeHidden(v: boolean) {
  try { window.localStorage.setItem(KEY, v ? 'hidden' : 'shown'); } catch { /* keep in memory only */ }
}

/** Guided first run: Sync -> Create -> Review -> Queue. Shown until hidden; can be brought back. */
export function FirstRunTour() {
  const { t } = useI18n();
  const [hidden, setHidden] = useState(readHidden);
  const [i, setI] = useState(0);
  const set = (v: boolean) => { writeHidden(v); setHidden(v); setI(0); };

  if (hidden) {
    return (
      <p className="row"><button type="button" className="btn btn-quiet" onClick={() => set(false)}>{t('tour.show')}</button></p>
    );
  }
  const s = TOUR_STEPS[i];
  const k = (part: string) => `tour.s${s.n}.${part}` as MessageKey;
  return (
    <section className="card tour" aria-labelledby="tour-h" data-testid="tour">
      <h2 id="tour-h">{t('tour.title')}</h2>
      <ol className="tour-dots" aria-label={fill(t('tour.step'), { n: s.n })}>
        {TOUR_STEPS.map((x, idx) => (
          <li key={x.n} className={idx === i ? 'on' : idx < i ? 'done' : ''}>
            <button type="button" onClick={() => setI(idx)} aria-current={idx === i ? 'step' : undefined}>
              <span className="tour-n">{x.n}</span>
              <span className="tour-t">{t(`tour.s${x.n}.title` as MessageKey)}</span>
            </button>
          </li>
        ))}
      </ol>
      <p className="muted small">{fill(t('tour.step'), { n: s.n })}</p>
      <p data-testid="tour-body">{t(k('body'))}</p>
      <p className="row">
        <Link className="btn btn-primary" to={s.to}>{t(k('go'))}</Link>
        {i > 0 && <button type="button" className="btn" onClick={() => setI(i - 1)}>{t('tour.back')}</button>}
        {i < TOUR_STEPS.length - 1 && <button type="button" className="btn" onClick={() => setI(i + 1)}>{t('tour.next')}</button>}
        <button type="button" className="btn btn-quiet" onClick={() => set(true)}>{t('tour.hide')}</button>
      </p>
    </section>
  );
}
