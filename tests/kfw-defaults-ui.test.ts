// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { mountApp, STORAGE_KEY } from '../src/ui/app';
import { defaults, TODAY } from './helpers';

// UI cases for the KfW defaults in their own file.

class MemoryStorage implements Storage {
  private m = new Map<string, string>();
  get length() { return this.m.size; }
  clear() { this.m.clear(); }
  getItem(k: string) { return this.m.get(k) ?? null; }
  key(i: number) { return [...this.m.keys()][i] ?? null; }
  removeItem(k: string) { this.m.delete(k); }
  setItem(k: string, v: string) { this.m.set(k, String(v)); }
}
const store = new MemoryStorage();

function mount() {
  document.body.innerHTML = '<div id="app"></div>';
  const root = document.getElementById('app')!;
  const app = mountApp(root, { storage: store, today: TODAY, debounceMs: 0 });
  return { root, app };
}

describe('F22.4/F6.2 KfW-Zinsstandards im Formular und im Hinweis „Neue Standardwerte“ (AK3, AK6)', () => {
  beforeEach(() => {
    store.clear();
    history.replaceState(null, '', '/');
  });

  it('AK3 Speicherstand vom 18.11.2026 mit alten KfW-Zinsen: Hinweis nennt beide Zinsen; Übernehmen setzt 2,53 % und 4,62 %', () => {
    const i = defaults();
    i.financing.kfwRate358 = 0.022;
    i.financing.kfwRate359 = 0.046;
    store.setItem(STORAGE_KEY, JSON.stringify({ ...i, defaultsAsOf: '2026-11-18' }));
    const { root, app } = mount();
    const items = [...root.querySelectorAll('.notice-defaults li')].map((li) => li.textContent);
    expect(items).toHaveLength(2);
    expect(items[0]).toContain('Zins KfW 358 (zinsverbilligt): 2,2 % → 2,53 %');
    expect(items[1]).toContain('Zins KfW 359: 4,6 % → 4,62 %');
    root.querySelector<HTMLButtonElement>('[data-notice="defaults-apply"]')!.click();
    expect(app.getInputs().financing.kfwRate358).toBe(0.0253);
    expect(app.getInputs().financing.kfwRate359).toBe(0.0462);
  });

  it('AK3 eigener KfW-Zins bleibt beim Übernehmen der neuen Standardwerte', () => {
    const i = defaults();
    i.financing.kfwRate358 = 0.03;
    i.financing.kfwRate359 = 0.046;
    store.setItem(STORAGE_KEY, JSON.stringify({ ...i, defaultsAsOf: '2026-11-18' }));
    const { root, app } = mount();
    const items = [...root.querySelectorAll('.notice-defaults li')].map((li) => li.textContent);
    expect(items).toHaveLength(1);
    expect(items[0]).toContain('Zins KfW 359');
    root.querySelector<HTMLButtonElement>('[data-notice="defaults-apply"]')!.click();
    expect(app.getInputs().financing.kfwRate358).toBe(0.03);
    expect(app.getInputs().financing.kfwRate359).toBe(0.0462);
  });

  it('AK3 Speicherstand vom 29.11.2026 mit alten KfW-Zinsen zeigt keinen Hinweis', () => {
    const i = defaults();
    i.financing.kfwRate358 = 0.022;
    i.financing.kfwRate359 = 0.046;
    store.setItem(STORAGE_KEY, JSON.stringify({ ...i, defaultsAsOf: '2026-11-29' }));
    expect(mount().root.querySelector('.notice-defaults')).toBeNull();
  });

  it('AK6 Formular: Zinsfelder KfW 358 und 359 mit Schrittweite 0.01 zeigen 2,53 bzw. 4,62; Bank- und Anschlusszins 0.1', () => {
    const { root } = mount();
    const field = (p: string) => root.querySelector<HTMLInputElement>(`[data-path="${p}"]`)!;
    expect(field('financing.kfwRate358').step).toBe('0.01');
    expect(field('financing.kfwRate359').step).toBe('0.01');
    expect(field('financing.kfwRate358').value).toMatch(/^2[,.]53$/);
    expect(field('financing.kfwRate359').value).toMatch(/^4[,.]62$/);
    expect(field('financing.bankRate').step).toBe('0.1');
    expect(field('financing.followUpRate').step).toBe('0.1');
  });
});
