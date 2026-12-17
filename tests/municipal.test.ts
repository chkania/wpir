// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { monthlyBurden } from '../src/core/burden';
import { keyEvents } from '../src/core/events';
import { decodeHash, diffInputs, encodeHash, exportJson, mergeInputs } from '../src/core/serialize';
import { runAll, simulate, MUNICIPAL } from '../src/core/simulation';
import type { Inputs, ScenarioResult } from '../src/core/types';
import { compareInstallTimes } from '../src/core/compare';
import { agentMarkdown } from '../src/ui/agent-export';
import { derivationHtml } from '../src/ui/derivation';
import { SECTIONS, type Field } from '../src/ui/fields';
import { reportHtml } from '../src/ui/report';
import { sensitivity } from '../src/core/sensitivity';
import { fmtEur, fmtMonth } from '../src/ui/format';
import { defaults, neutral, TODAY } from './helpers';

/** F40: municipal grant (kommunale Förderung) – reduction of the loans or special repayment (Sondertilgung). */

type Mut = (i: Inputs) => void;

/** Only the bank loan on the KfW path (no KfW-Ergänzungskredit), no subsidy as special repayment: the simple case of AK2–AK4. */
const bankOnly =
  (mut?: Mut): Mut =>
  (i) => {
    i.financing.useKfwLoan = false;
    i.financing.subsidyAsSpecialRepayment = false;
    mut?.(i);
  };

const kfw = (mut?: Mut) => simulate(neutral(mut), 'kfw');
const grant = (amount: number, use: 'reduce' | 'prepay' = 'reduce', delay = 3): Mut => {
  return (i) => {
    i.financing.municipalGrant = amount;
    i.financing.municipalGrantUse = use;
    i.financing.municipalGrantDelayMonths = delay;
  };
};
const both = (...muts: (Mut | undefined)[]): Mut => (i) => muts.forEach((m) => m?.(i));

/** Index of the installation month in `months` (first month of the heat pump system). */
const installIdx = (r: ScenarioResult) => r.months.findIndex((m) => m.system === 'wp');
const loanNamed = (r: ScenarioResult, prefix: string) => r.loans.find((l) => l.name.startsWith(prefix));
const sumInterest = (r: ScenarioResult, from: number, to: number) => r.months.slice(from, to).reduce((a, m) => a + m.interest, 0);
const field = (path: string): Field => SECTIONS.flatMap((s) => s.fields).find((f) => f.path === path)!;

describe('F40 kommunale Förderung', () => {
  it('AK1 Betrag 0 (Standard): kein Ergebnis für die Förderung, Rechnung wie vor der Änderung', () => {
    const run = runAll(neutral());
    expect(run.kfw.municipal).toBeUndefined();
    expect(run.kfw.warnings.some((w) => w.includes(MUNICIPAL))).toBe(false);
    expect(defaults().financing.municipalGrant).toBe(0);
  });

  it('AK1 Betrag 0 und Wirkung Sondertilgung: identisch zum Standard, keine Förder-Einnahme in der Spalte „Zuschuss“', () => {
    const plain = simulate(neutral(), 'kfw');
    const prepay = simulate(neutral(grant(0, 'prepay')), 'kfw');
    expect(prepay.totalCost).toBe(plain.totalCost);
    expect(prepay.months.map((m) => m.subsidy)).toEqual(plain.months.map((m) => m.subsidy));
  });

  it('AK2 Minderung nur Bankkredit: Bankkredit um 10.000 € kleiner, Zuschuss-Spalte im Einbaumonat −10.000 €, Laufzeit gleich, Zinsen niedriger', () => {
    const plain = kfw(bankOnly());
    const reduced = kfw(bankOnly(grant(10000)));
    const idx = installIdx(plain);
    expect(loanNamed(reduced, 'Bankkredit')!.principal).toBeCloseTo(loanNamed(plain, 'Bankkredit')!.principal - 10000, 6);
    expect(reduced.months[idx].subsidy - plain.months[idx].subsidy).toBeCloseTo(-10000, 6);
    // Rate (Zins + Tilgung ohne Sondertilgung) sinkt in den Monaten nach dem Einbau
    const rate = (r: ScenarioResult, m: number) => r.months[m].interest + r.months[m].principal;
    expect(rate(reduced, idx + 1)).toBeLessThan(rate(plain, idx + 1));
    expect(loanNamed(reduced, 'Bankkredit')!.payoffMonth).toBe(loanNamed(plain, 'Bankkredit')!.payoffMonth);
    expect(loanNamed(reduced, 'Bankkredit')!.totalInterest).toBeLessThan(loanNamed(plain, 'Bankkredit')!.totalInterest);
    expect(reduced.months[idx + 3].subsidy).toBe(plain.months[idx + 3].subsidy);
  });

  it('AK3 Sondertilgung nur Bankkredit mit kostenfreiem Kontingent: im Auszahlungsmonat Zuschuss −3.000 €, Tilgung +3.000 €, keine Vorfälligkeitsentschädigung, Zinsen ab Folgemonat niedriger', () => {
    const extra: Mut = (i) => {
      i.financing.bankFreePrepayAmount = 5000;
    };
    const plain = kfw(both(bankOnly(), extra));
    const paid = kfw(both(bankOnly(), extra, grant(3000, 'prepay', 3)));
    const idx = installIdx(plain) + 3;
    expect(paid.months[idx].subsidy - plain.months[idx].subsidy).toBeCloseTo(-3000, 6);
    expect(paid.months[idx].principal - plain.months[idx].principal).toBeCloseTo(3000, 6);
    expect(paid.months[idx].fees).toBe(0);
    expect(paid.months[idx + 1].interest).toBeLessThan(plain.months[idx + 1].interest);
    expect(paid.municipal!.attempts[0]).toMatchObject({ loan: 'Bankkredit', status: 'applied', applied: 3000, fee: 0 });
    expect(loanNamed(paid, 'Bankkredit')!.payoffMonth!).toBeLessThan(loanNamed(plain, 'Bankkredit')!.payoffMonth!);
  });

  it('AK3 F40.3 Sondertilgung in den tilgungsfreien Anlaufjahren: Laufzeit bleibt, Zinsen sinken', () => {
    const grace: Mut = (i) => {
      i.financing.bankGraceYears = 2;
      i.financing.bankFreePrepayAmount = 5000;
    };
    const plain = kfw(both(bankOnly(), grace));
    const paid = kfw(both(bankOnly(), grace, grant(3000, 'prepay', 3)));
    expect(loanNamed(paid, 'Bankkredit')!.payoffMonth).toBe(loanNamed(plain, 'Bankkredit')!.payoffMonth);
    expect(loanNamed(paid, 'Bankkredit')!.totalInterest).toBeLessThan(loanNamed(plain, 'Bankkredit')!.totalInterest);
  });

  it('AK4 bei gleichem Betrag sind die Zinsen vom Einbaumonat bis Einbau + 3 bei Minderung niedriger als bei Sondertilgung', () => {
    const extra: Mut = (i) => {
      i.financing.bankFreePrepayAmount = 5000;
    };
    const reduced = kfw(both(bankOnly(), extra, grant(3000, 'reduce')));
    const prepaid = kfw(both(bankOnly(), extra, grant(3000, 'prepay', 3)));
    const from = installIdx(reduced);
    expect(sumInterest(reduced, from, from + 4)).toBeLessThan(sumInterest(prepaid, from, from + 4));
  });

  it('AK5 Zielkredit Minderung: Bankkredit (6,5 %) vor dem KfW-Kredit; Betrag Bankkredit + 1.000 € → Bankkredit 0 €, KfW-Kredit um 1.000 € kleiner', () => {
    const split: Mut = (i) => {
      i.funding.loanMaxPerUnit = 20000;
      i.financing.bankRate = 0.065;
    };
    const plain = kfw(split);
    const bank = loanNamed(plain, 'Bankkredit')!.principal;
    const kfwPlain = loanNamed(plain, 'KfW-Kredit')!.principal;
    expect(bank).toBeGreaterThan(0);
    expect(kfwPlain).toBeGreaterThan(0);
    const reduced = kfw(both(split, grant(bank + 1000)));
    expect(loanNamed(reduced, 'Bankkredit')).toBeUndefined();
    expect(loanNamed(reduced, 'KfW-Kredit')!.principal).toBeCloseTo(kfwPlain - 1000, 6);
    expect(reduced.municipal!.reductions).toEqual([
      { loan: 'Bankkredit', amount: bank },
      { loan: 'KfW-Kredit 358', amount: 1000 },
    ]);
  });

  it('F40.2 Minderung: Die kostenfreie Grenze der Sondertilgung folgt dem gekürzten Bankkredit', () => {
    const share: Mut = (i) => {
      i.financing.bankFreePrepayShare = 0.1;
    };
    const plain = kfw(bankOnly(share));
    const bank = loanNamed(plain, 'Bankkredit')!.principal;
    // Einnahme-Minderung um 10.000 €; eine Sondertilgung in Höhe der alten Grenze (10 % des alten Betrags) liegt über der neuen
    const reduced = kfw(bankOnly((i) => { share(i); grant(10000)(i); i.financing.windfallAmount = 0.1 * bank; i.financing.windfallTarget = 'bank'; }));
    expect(plain.windfall).toBeUndefined();
    expect(reduced.windfall!.fees).toBeGreaterThan(0);
    const same = kfw(bankOnly((i) => { share(i); i.financing.windfallAmount = 0.1 * bank; i.financing.windfallTarget = 'bank'; }));
    expect(same.windfall!.fees).toBe(0);
  });

  it('AK5 F40.4 bei gleichem Zins zuerst der KfW-Kredit (Minderung)', () => {
    const sameRate: Mut = (i) => {
      i.funding.loanMaxPerUnit = 20000;
      i.financing.bankRate = i.financing.kfwRate358;
    };
    const reduced = kfw(both(sameRate, grant(1000)));
    expect(reduced.municipal!.reductions).toEqual([{ loan: 'KfW-Kredit 358', amount: 1000 }]);
  });

  it('AK6 Sondertilgung mit Standard-Finanzierung (nur KfW-Kredit): unter 5.000 € abgelehnt, −3.000 € bleiben Einnahme, Warnung mit Mindestbetrag', () => {
    const plain = kfw(bankOnly((i) => (i.financing.useKfwLoan = true)));
    const paid = kfw(both((i) => (i.financing.useKfwLoan = true), (i) => (i.financing.subsidyAsSpecialRepayment = false), grant(3000, 'prepay', 3)));
    const idx = installIdx(paid) + 3;
    expect(paid.municipal!.attempts).toHaveLength(1);
    expect(paid.municipal!.attempts[0]).toMatchObject({ status: 'rejected' });
    expect(paid.municipal!.attempts[0].reason).toMatch(/Mindestbetrag/);
    expect(paid.municipal!.unused).toBe(3000);
    expect(paid.warnings.some((w) => w.includes(MUNICIPAL))).toBe(false);
    const inp = neutral(both((i) => (i.financing.useKfwLoan = true), (i) => (i.financing.subsidyAsSpecialRepayment = false), grant(3000, 'prepay', 3)));
    const warn = keyEvents(inp, runAll(inp), TODAY).timeline.find((e) => e.title === `${MUNICIPAL} nicht als Sondertilgung für KfW-Kredit 358`);
    expect(warn?.level).toBe('warning');
    expect(warn?.detail).toMatch(/Mindestbetrag/);
    expect(paid.months[idx].subsidy - plain.months[idx].subsidy).toBeCloseTo(-3000, 6);
  });

  it('AK7 Sondertilgung mit Auszahlung 0 Monate: keine Sondertilgung, Betrag bleibt Einnahme im Einbaumonat, Warnung mit Begründung', () => {
    const plain = kfw(bankOnly());
    const paid = kfw(bankOnly(grant(3000, 'prepay', 0)));
    const idx = installIdx(paid);
    expect(paid.municipal!.month).toBe(paid.installMonth);
    expect(paid.municipal!.attempts[0]).toMatchObject({ status: 'rejected' });
    expect(paid.municipal!.attempts[0].reason).toMatch(/im Auszahlungsmonat nicht möglich/);
    expect(paid.municipal!.unused).toBe(3000);
    expect(paid.months[idx].subsidy - plain.months[idx].subsidy).toBeCloseTo(-3000, 6);
    expect(paid.warnings.some((w) => w.includes(MUNICIPAL))).toBe(false);
    const inp = neutral(bankOnly(grant(3000, 'prepay', 0)));
    expect(keyEvents(inp, runAll(inp), TODAY).timeline.some((e) => e.title.startsWith(`${MUNICIPAL} nicht als Sondertilgung`))).toBe(true);
  });

  it('AK8 Sondertilgung mit Auszahlung nach dem Betrachtungszeitraum: Betrag im letzten Monat in „Zuschuss“, Warnung mit „als Forderung“', () => {
    const plain = kfw((i) => (i.general.horizonYears = 3));
    const late = kfw((i) => {
      i.general.horizonYears = 3;
      grant(3000, 'prepay', 60)(i);
    });
    const last = late.months.length - 1;
    expect(late.municipal!.afterPeriod).toBe(true);
    expect(late.months[last].subsidy - plain.months[last].subsidy).toBeCloseTo(-3000, 6);
    expect(late.warnings.some((w) => w.includes('als Forderung'))).toBe(true);
    expect(late.municipal!.attempts).toHaveLength(0);
  });

  it('AK8 F40.6 Sondertilgung nach dem Betrachtungszeitraum wird nicht als Sondertilgung gerechnet', () => {
    const late = kfw((i) => {
      i.general.horizonYears = 3;
      grant(3000, 'prepay', 60)(i);
    });
    expect(late.loans.every((l) => l.extras.every((x) => x.label !== MUNICIPAL))).toBe(true);
  });

  it('AK9 Referenz und Steuer-Weg sind bei Betrag 0 und 10.000 € (beide Wirkungen) identisch', () => {
    const base = runAll(neutral());
    for (const use of ['reduce', 'prepay'] as const) {
      const run = runAll(neutral(grant(10000, use)));
      expect(run.ref.totalCost).toBe(base.ref.totalCost);
      expect(run.tax.totalCost).toBe(base.tax.totalCost);
      expect(run.ref.months).toEqual(base.ref.months);
      expect(run.tax.months).toEqual(base.tax.months);
    }
  });

  it('AK9 F40.5 Amortisation und Gesamtkosten des KfW-Wegs enthalten den Betrag; Zuschuss-Zeile der Varianten bleibt', () => {
    const plain = runAll(neutral());
    const run = runAll(neutral(grant(10000)));
    expect(run.kfw.totalCost).toBeLessThan(plain.kfw.totalCost);
    expect(run.kfw.kfw!.subsidy).toBe(plain.kfw.kfw!.subsidy);
    expect(run.breakEvenKfw ?? Infinity).toBeLessThanOrEqual(plain.breakEvenKfw ?? Infinity);
  });

  it('AK9 F40.10 JSON-Export enthält die Felder ohne neue Dateiversion', () => {
    const i = neutral(grant(3000, 'prepay', 4));
    const exported = JSON.parse(exportJson(i));
    expect(exported.financing).toMatchObject({ municipalGrant: 3000, municipalGrantUse: 'prepay', municipalGrantDelayMonths: 4 });
    expect(exported.version).toBe(JSON.parse(exportJson(neutral())).version);
  });

  it('AK9 F40.5 Vergleich der Installationszeitpunkte enthält den Betrag im KfW-Weg', () => {
    const plain = compareInstallTimes(neutral());
    const grantRun = compareInstallTimes(neutral(grant(10000)));
    expect(grantRun.rows[0].kfwTotal).toBeLessThan(plain.rows[0].kfwTotal);
  });

  it('AK9 F40.5 Steuer-Weg bleibt bei Betrag 10.000 € unverändert, nur der KfW-Weg rechnet die Förderung', () => {
    const run = runAll(neutral(grant(10000)));
    expect(run.kfw.municipal).toBeDefined();
    expect(run.tax.municipal).toBeUndefined();
  });

  it('AK10 Betrag −500 € wird auf 0 € begrenzt und gemeldet; Auszahlung 500 → 120 und Wirkung „xyz“ → „reduce“ mit Meldung', () => {
    const issues: { path: string; reason: string }[] = [];
    const d = defaults();
    const fixed = mergeInputs(d, { financing: { municipalGrant: -500, municipalGrantDelayMonths: 500, municipalGrantUse: 'xyz' } }, issues);
    expect(fixed.financing.municipalGrant).toBe(0);
    expect(fixed.financing.municipalGrantDelayMonths).toBe(120);
    expect(fixed.financing.municipalGrantUse).toBe('reduce');
    expect(issues.map((x) => x.path)).toEqual(
      expect.arrayContaining(['financing.municipalGrant', 'financing.municipalGrantDelayMonths', 'financing.municipalGrantUse']),
    );
  });

  it('AK11 Link mit Betrag 3.000 € enthält municipalGrant; Link mit Standard enthält kein municipalGrant; Datei ohne die Felder lädt mit Betrag 0 ohne Meldung', () => {
    const d = defaults();
    const withGrant = mergeInputs(d, { financing: { municipalGrant: 3000 } });
    expect(diffInputs(d, withGrant).financing).toMatchObject({ municipalGrant: 3000 });
    expect(encodeHash(d, withGrant)).not.toBe(encodeHash(d, d));
    expect(decodeHash(d, encodeHash(d, withGrant))!.financing.municipalGrant).toBe(3000);
    expect(encodeHash(d, d)).toBe(encodeHash(d, mergeInputs(d, {})));
    const issues: { path: string; reason: string }[] = [];
    const old = mergeInputs(d, { financing: { kfwEquity: 10000, windfallAmount: 0 } }, issues);
    expect(old.financing.municipalGrant).toBe(0);
    expect(issues.filter((x) => x.path.startsWith('financing.municipal'))).toHaveLength(0);
  });

  it('AK12 Sichtbarkeit: Betrag 0 zeigt nur den Betrag; Betrag > 0 und „mindern“ zeigt Wirkung; „Sondertilgung“ zusätzlich Auszahlung', () => {
    const shown = (path: string, i: Inputs) => field(path).show?.(i) ?? true;
    const zero = defaults();
    expect(shown('financing.municipalGrant', zero)).toBe(true);
    expect(shown('financing.municipalGrantUse', zero)).toBe(false);
    expect(shown('financing.municipalGrantDelayMonths', zero)).toBe(false);
    const reduce = mergeInputs(zero, { financing: { municipalGrant: 3000, municipalGrantUse: 'reduce' } });
    expect(shown('financing.municipalGrantUse', reduce)).toBe(true);
    expect(shown('financing.municipalGrantDelayMonths', reduce)).toBe(false);
    const prepay = mergeInputs(zero, { financing: { municipalGrant: 3000, municipalGrantUse: 'prepay' } });
    expect(shown('financing.municipalGrantDelayMonths', prepay)).toBe(true);
  });

  it('AK13 Rechenweg zeigt bei Betrag > 0 eine Zeile „Kommunale Förderung“ mit Betrag, Wirkung und Monat', () => {
    const i = neutral(grant(3000, 'reduce'));
    const html = derivationHtml(i, 'default').html;
    expect(html).toContain('Kommunale Förderung');
    expect(html).toContain('Finanzierungssumme mindern');
    const none = derivationHtml(neutral(), 'default').html;
    expect(none).not.toContain('Kommunale Förderung');
  });

  it('AK13 Rechenweg-Zeile nennt den Monat der Auszahlung', () => {
    const i = neutral(grant(3000, 'prepay', 3));
    const { html, run } = derivationHtml(i, 'default');
    expect(html).toContain(`Auszahlung ${fmtMonth(run.kfw.municipal!.month)}`);
  });

  it('AK13 Bericht nennt „Kommunale Förderung“ bei Betrag > 0', () => {
    const i = neutral(grant(3000, 'reduce'));
    const run = runAll(i);
    const html = reportHtml({
      inputs: i,
      defaults: neutral(),
      run,
      cmp: compareInstallTimes(i),
      events: keyEvents(i, run),
      today: TODAY,
      url: 'https://example.invalid/',
      detailsHtml: '',
    });
    expect(html).toContain('Kommunale Förderung');
  });

  it('AK13 KI-Export nennt die Förderung und das Eingabefeld mit Standard und Herkunft', () => {
    const i = neutral(grant(3000, 'prepay', 3));
    const run = runAll(i);
    const md = agentMarkdown({
      inputs: i,
      defaults: neutral(),
      run,
      cmp: compareInstallTimes(i, run),
      events: keyEvents(i, run, TODAY),
      sens: sensitivity(i, run),
      today: TODAY,
      url: 'https://example.invalid/',
      shareUrl: 'https://short.invalid/',
    });
    expect(md).toContain('Betrag der kommunalen Förderung');
    expect(md).toMatch(/Kommunale Förderung \|[^\n]*Sondertilgung/);
  });

  it('AK14 Handbuch nennt die drei Feldbezeichnungen und den Hinweis zur Kombination (F40.12, F40.8)', () => {
    const handbook = readFileSync(resolve(__dirname, '../docs/BENUTZERHANDBUCH.md'), 'utf-8');
    for (const label of ['Betrag der kommunalen Förderung', 'Wirkung', 'Auszahlung nach Inbetriebnahme', 'Finanzierungssumme mindern']) {
      expect(handbook, label).toContain(label);
    }
    expect(handbook).toContain('Steuerbonus');
  });

  it('F40.3 Sondertilgung ohne Kredit: Betrag bleibt ohne Meldung als Einnahme gebucht', () => {
    const d = simulate(neutral((i) => (i.financing.kfwEquity = 1e9, grant(3000, 'prepay', 3)(i))), 'kfw');
    expect(d.loans).toHaveLength(0);
    expect(d.municipal!.attempts).toHaveLength(0);
    expect(d.municipal!.unused).toBe(3000);
    expect(d.warnings.some((w) => w.includes(MUNICIPAL))).toBe(false);
  });

  it('F40.2 Minderung über die Kredite hinaus: der Rest mindert das Eigenkapital, die Einnahme bleibt voll gebucht', () => {
    const plain = kfw(bankOnly());
    const big = kfw(bankOnly(grant(1e6, 'reduce')));
    const idx = installIdx(big);
    expect(big.municipal!.unused).toBeGreaterThan(0);
    expect(big.months[idx].subsidy - plain.months[idx].subsidy).toBeCloseTo(-1e6, 6);
    expect(loanNamed(big, 'Bankkredit')).toBeUndefined();
  });

  it('F40.2 Minderung: Die Auszahlungsmonate haben keine Wirkung auf die Kredite', () => {
    const a = kfw(bankOnly(grant(3000, 'reduce', 0)));
    const b = kfw(bankOnly(grant(3000, 'reduce', 9)));
    expect(b.totalCost).toBe(a.totalCost);
    expect(b.municipal!.month).toBe(b.installMonth);
  });

  it('F40.4 Sondertilgung: Zielkredit ist der mit dem höchsten Zins zum Auszahlungszeitpunkt', () => {
    const split: Mut = (i) => {
      i.funding.loanMaxPerUnit = 20000;
      i.financing.bankRate = 0.065;
      i.financing.bankFreePrepayAmount = 100000;
    };
    const paid = kfw(both(split, grant(1000, 'prepay', 3)));
    expect(paid.municipal!.attempts[0].loan).toBe('Bankkredit');
  });

  it('F40.7 Ereignisse: Minderung „Kommunale Förderung mindert … um …“, Sondertilgung „Auszahlung kommunale Förderung“, Ablehnung als Warnung', () => {
    const reduced = neutral(bankOnly(grant(3000, 'reduce')));
    const runR = runAll(reduced);
    const titlesR = keyEvents(reduced, runR, TODAY).timeline.map((e) => e.title);
    expect(titlesR.some((t) => t.startsWith(`${MUNICIPAL} mindert Bankkredit um`))).toBe(true);

    const rejected = neutral(grant(3000, 'prepay', 3));
    const runP = runAll(rejected);
    const ev = keyEvents(rejected, runP, TODAY).timeline;
    expect(ev.some((e) => e.title === `${MUNICIPAL} nicht als Sondertilgung für KfW-Kredit 358`)).toBe(true);

    const accepted = neutral(both(bankOnly((i) => (i.financing.bankFreePrepayAmount = 5000)), grant(3000, 'prepay', 3)));
    const payout = keyEvents(accepted, runAll(accepted), TODAY).timeline.find((e) => e.title === 'Auszahlung kommunale Förderung');
    expect(payout).toBeDefined();
    expect(payout!.amount).toBe(-3000);
  });

  it('F40.3 teilweise Sondertilgung: nur die Restschuld wird getilgt, der Rest bleibt Einnahme und wird gemeldet', () => {
    const plain = kfw(bankOnly());
    const big = kfw(bankOnly(grant(1e6, 'prepay', 3)));
    expect(big.municipal!.attempts[0]).toMatchObject({ loan: 'Bankkredit', status: 'partial' });
    expect(big.municipal!.attempts[0].applied).toBeGreaterThan(0);
    expect(big.municipal!.unused).toBeCloseTo(1e6 - big.municipal!.attempts[0].applied, 6);
    expect(big.warnings.some((w) => w.includes(MUNICIPAL))).toBe(false);
    const inp = neutral(bankOnly(grant(1e6, 'prepay', 3)));
    const ev = keyEvents(inp, runAll(inp), TODAY).timeline.find((e) => e.title === `${MUNICIPAL} nicht als Sondertilgung für Bankkredit`);
    expect(ev?.detail).toMatch(/Restschuld/);
    const idx = installIdx(big) + 3;
    expect(big.months[idx].subsidy - plain.months[idx].subsidy).toBeCloseTo(-1e6, 6);
  });

  it('F40.7 Ereignisse: Minderung über die Kredite hinaus zeigt den Rest als Hinweis auf das Eigenkapital', () => {
    const big = neutral(bankOnly(grant(1e6, 'reduce')));
    const titles = keyEvents(big, runAll(big), TODAY).timeline.map((e) => e.title);
    expect(titles.some((t) => t.includes('übersteigen die Kredite'))).toBe(true);
  });

  it('F40.7 Rechenweg: Teilweise Sondertilgung nennt den nicht eingesetzten Rest im Text', () => {
    const i = neutral(bankOnly(grant(1e6, 'prepay', 3)));
    const { html, run } = derivationHtml(i, 'default');
    const unused = run.kfw.municipal!.unused;
    expect(unused).toBeGreaterThan(0);
    expect(html).toContain('Nicht eingesetzt');
    expect(html).toContain(fmtEur(unused));
  });

  it('F40.7 Monatliche Belastung: Minderung senkt die laufende Rate', () => {
    const plain = runAll(neutral(bankOnly()));
    const reduced = runAll(neutral(bankOnly(grant(10000, 'reduce'))));
    const a = monthlyBurden(plain);
    const b = monthlyBurden(reduced);
    expect(b.years[0].perMonth.kfw!).toBeLessThan(a.years[0].perMonth.kfw!);
  });

  it('F40.5 Hinweis: kommunale Förderung zählt nur im KfW-Weg (Ereignisse)', () => {
    const inp = neutral(grant(3000));
    const hint = keyEvents(inp, runAll(inp), TODAY).hints.find((h) => h.title === 'Kommunale Förderung nur im Weg mit KfW-Zuschuss');
    expect(hint?.detail).toContain('Steuer-Weg rechnet ohne kommunale Förderung');
    const none = neutral();
    expect(keyEvents(none, runAll(none), TODAY).hints.some((h) => h.title.includes('Kommunale Förderung'))).toBe(false);
  });

  it('F40.9 Eingabegrenzen: Betrag nicht über 10.000.000 €', () => {
    const issues: { path: string; reason: string }[] = [];
    const i = mergeInputs(defaults(), { financing: { municipalGrant: 2e7 } }, issues);
    expect(i.financing.municipalGrant).toBe(1e7);
    expect(issues.some((x) => x.path === 'financing.municipalGrant')).toBe(true);
  });

  it('F40.1 Herkunft: alle drei Felder haben einen Herkunftseintrag', async () => {
    const { DEFAULT_SOURCES } = await import('../src/core/sources');
    for (const p of ['financing.municipalGrant', 'financing.municipalGrantUse', 'financing.municipalGrantDelayMonths']) {
      expect(DEFAULT_SOURCES[p], p).toBeDefined();
    }
  });
});
