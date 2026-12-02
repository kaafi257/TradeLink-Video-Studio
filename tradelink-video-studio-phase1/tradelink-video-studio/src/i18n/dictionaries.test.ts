import { describe, expect, it } from 'vitest';
import { en } from './en';
import { am, AM_DRAFT } from './am';
import { so, SO_DRAFT } from './so';

describe('dictionaries', () => {
  it('Amharic has exactly the same keys as English', () => {
    expect(Object.keys(am).sort()).toEqual(Object.keys(en).sort());
  });
  it('no string is empty', () => {
    for (const v of Object.values(en)) expect(v.trim().length > 0).toBe(true);
    for (const v of Object.values(am)) expect(v.trim().length > 0).toBe(true);
  });
  it('Amharic stays flagged DRAFT until a native speaker approves it', () => {
    expect(AM_DRAFT).toBe(true);
  });
  it('Somali only uses real keys, has no empty strings and stays DRAFT', () => {
    const keys = new Set(Object.keys(en));
    for (const [k, v] of Object.entries(so)) {
      expect(keys.has(k), k).toBe(true);
      expect((v ?? '').trim().length > 0, k).toBe(true);
    }
    expect(SO_DRAFT).toBe(true);
  });
  it('Somali keeps the {placeholders} of the English text', () => {
    const ph = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
    for (const [k, v] of Object.entries(so)) expect(ph(v ?? ''), k).toBe(ph(en[k as keyof typeof en]));
  });
  it('Amharic keeps the {placeholders} of the English text', () => {
    const ph = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
    for (const [k, v] of Object.entries(am)) expect(ph(v), k).toBe(ph(en[k as keyof typeof en]));
  });
});
