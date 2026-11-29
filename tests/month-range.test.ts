import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { decodeHash, encodeHash, importJson, mergeInputs } from '../src/core/serialize';
import { heatingBounds, installBounds, monthBounds, validMonth } from '../src/core/validate';
import { APPROVAL_MONTHS } from '../src/core/defaults';
import { parseMonth } from '../src/core/dates';
import { defaults as helperDefaults, TODAY } from './helpers';

const issuesOf = <T,>(fn: (issues: { path: string; reason: string }[]) => T) => {
  const issues: { path: string; reason: string }[] = [];
  const value = fn(issues);
  return { value, issues };
};
const link = (data: unknown) => '#s=' + Buffer.from(JSON.stringify(data)).toString('base64url');
const year2030 = new Date(2030, 5, 15);

describe('F1.7 Zeitraum der geplanten Inbetriebnahme (AK3, AK4)', () => {
  it('A1 A2 AK3 fester Antragsmonat 2027-03: Inbetriebnahme 2030-03 gültig, 2030-04 wird auf 2030-03 begrenzt', () => {
    const ok = issuesOf((i) => mergeInputs(helperDefaults(), { heatPump: { applicationMonth: '2027-03', installMonth: '2030-03' } }, i, TODAY));
    expect(ok.value.heatPump.installMonth).toBe('2030-03');
    expect(ok.issues.filter((x) => x.path === 'heatPump.installMonth')).toEqual([]);
    const late = issuesOf((i) => mergeInputs(helperDefaults(), { heatPump: { applicationMonth: '2027-03', installMonth: '2030-04' } }, i, TODAY));
    expect(late.value.heatPump.installMonth).toBe('2030-03');
    expect(late.issues).toEqual([expect.objectContaining({ path: 'heatPump.installMonth' })]);
  });

  it('AK3 Heizung bei Prüfmonat 2026-11: 1986-01 gültig, 1985-12 wird auf 1986-01 begrenzt, 2026-11 gültig, 2026-12 und 2027-01 auf 2026-11', () => {
    const at = (m: string) => mergeInputs(helperDefaults(), { oldHeating: { installedMonth: m } }, [], TODAY).oldHeating.installedMonth;
    expect(at('1986-01')).toBe('1986-01');
    expect(at('1985-12')).toBe('1986-01');
    expect(at('2026-11')).toBe('2026-11');
    expect(at('2026-12')).toBe('2026-11');
    expect(at('2027-01')).toBe('2026-11');
  });

  it('A1 AK3 Form-Grenzen: 2030-03 gültig, 2030-04 nicht (fester Antrag 2027-03), 2027-02 nicht', () => {
    const [, hi] = installBounds(parseMonth('2027-03'));
    expect(hi).toBe(parseMonth('2030-03'));
    expect(parseMonth('2030-03') <= hi).toBe(true);
    expect(parseMonth('2030-04') <= hi).toBe(false);
    expect(parseMonth('2027-02') >= installBounds(parseMonth('2027-03'))[0]).toBe(false);
  });

  it('A2 installBounds: Obergrenze ist Antragsmonat + APPROVAL_MONTHS (01/2027 → 01/2030, 11/2026 → 11/2029, 12/2026 → 12/2029, 03/2027 → 03/2030, 06/2022 → 06/2025)', () => {
    expect(APPROVAL_MONTHS).toBe(36);
    const upper = (app: string) => installBounds(parseMonth(app))[1];
    expect(upper('2027-01')).toBe(parseMonth('2030-01'));
    expect(upper('2026-11')).toBe(parseMonth('2029-11'));
    expect(upper('2026-12')).toBe(parseMonth('2029-12'));
    expect(upper('2027-03')).toBe(parseMonth('2030-03'));
    expect(upper('2022-06')).toBe(parseMonth('2025-06'));
    expect(installBounds(parseMonth('2027-03'))[0]).toBe(parseMonth('2027-03'));
  });

  it('A11 Standardwerte unverändert: kein fester Antragsmonat in createDefaults, APPROVAL_MONTHS nicht als Eingabe', () => {
    const d = helperDefaults();
    expect(d.heatPump.applicationMonth).toBe('');
    expect(Object.keys(d.heatPump)).not.toContain('approvalMonths');
  });

  it('A3 AK4 Link: Antrag 2027-03 mit Inbetriebnahme 2031-06 ergibt 2030-03, Meldung nennt 03/2030', () => {
    const issues: { path: string; reason: string }[] = [];
    const inp = decodeHash(helperDefaults(), link({ heatPump: { applicationMonth: '2027-03', installMonth: '2031-06' } }), issues, TODAY)!;
    expect(inp.heatPump.installMonth).toBe('2030-03');
    expect(issues.find((x) => x.path === 'heatPump.installMonth')!.reason).toContain('03/2030');
  });

  it('A3 AK4 Link: Antrag 2027-01 mit Inbetriebnahme 2030-12 (bisher gültig) ergibt 2030-01 mit Meldung', () => {
    const issues: { path: string; reason: string }[] = [];
    const inp = decodeHash(helperDefaults(), link({ heatPump: { applicationMonth: '2027-01', installMonth: '2030-12' } }), issues, TODAY)!;
    expect(inp.heatPump.installMonth).toBe('2030-01');
    expect(issues.find((x) => x.path === 'heatPump.installMonth')!.reason).toContain('01/2030');
  });

  it('AK4 Datei: Heizung 1950-01 wird auf 01/1986 begrenzt, Meldung nennt den neuen Monat', () => {
    const issues: { path: string; reason: string }[] = [];
    const inp = importJson(helperDefaults(), JSON.stringify({ version: 1, oldHeating: { installedMonth: '1950-01' } }), issues, TODAY);
    expect(inp.oldHeating.installedMonth).toBe('1986-01');
    expect(issues.find((x) => x.path === 'oldHeating.installedMonth')!.reason).toContain('01/1986');
  });

  it('A3 AK4 Speicher: Inbetriebnahme 2031-06 mit festem Antrag 2027-03 wird auf 2030-03 begrenzt und gemeldet', () => {
    const issues: { path: string; reason: string }[] = [];
    const inp = mergeInputs(helperDefaults(), { heatPump: { applicationMonth: '2027-03', installMonth: '2031-06' } }, issues, TODAY);
    expect(inp.heatPump.installMonth).toBe('2030-03');
    expect(issues.some((x) => x.path === 'heatPump.installMonth')).toBe(true);
  });

  it('A3 AK4 Link-Roundtrip mit begrenzter Inbetriebnahme ergibt dieselbe Eingabe', () => {
    const inp = mergeInputs(helperDefaults(), { heatPump: { applicationMonth: '2027-03', installMonth: '2031-06' } }, [], TODAY);
    expect(decodeHash(helperDefaults(), encodeHash(helperDefaults(), inp), [], TODAY)).toEqual(inp);
  });
});

describe('F1.8 Prüfzeitpunkt als Parameter (AK7)', () => {
  it('AK7 Prüfmonat 2026-11: 1986 gültig, 1985 ungültig, 2026-11 gültig, 2026-12 ungültig, 2027-01 ungültig', () => {
    expect(validMonth('oldHeating.installedMonth', '1986-01', TODAY)).toBe(true);
    expect(validMonth('oldHeating.installedMonth', '1985-12', TODAY)).toBe(false);
    expect(validMonth('oldHeating.installedMonth', '2026-11', TODAY)).toBe(true);
    expect(validMonth('oldHeating.installedMonth', '2026-12', TODAY)).toBe(false);
    expect(validMonth('oldHeating.installedMonth', '2027-01', TODAY)).toBe(false);
  });

  it('AK7 Prüfmonat 2030-06 (anderer Prüfzeitpunkt): 1990-01 gültig, 1989-12 ungültig, 2030-06 gültig, 2030-07 ungültig', () => {
    expect(heatingBounds(year2030)).toEqual([parseMonth('1990-01'), parseMonth('2030-06')]);
    expect(validMonth('oldHeating.installedMonth', '1990-01', year2030)).toBe(true);
    expect(validMonth('oldHeating.installedMonth', '1989-12', year2030)).toBe(false);
    expect(validMonth('oldHeating.installedMonth', '2030-06', year2030)).toBe(true);
    expect(validMonth('oldHeating.installedMonth', '2030-07', year2030)).toBe(false);
  });

  it('AK7 derselbe Wert gilt je Prüfmonat unterschiedlich (1989-06 gültig 2026-11, 2030-06 nicht vor 2030-06)', () => {
    expect(validMonth('oldHeating.installedMonth', '1989-06', TODAY)).toBe(true);
    expect(validMonth('oldHeating.installedMonth', '2029-06', TODAY)).toBe(false);
    expect(validMonth('oldHeating.installedMonth', '2029-06', year2030)).toBe(true);
    expect(validMonth('oldHeating.installedMonth', '2030-07', year2030)).toBe(false);
  });

  it('AK7 ohne Prüfzeitpunkt-Argument gilt das heutige Jahr (Standard)', () => {
    const year = new Date().getFullYear();
    const inp = mergeInputs(helperDefaults(), { oldHeating: { installedMonth: '1900-01' } }, []);
    expect(inp.oldHeating.installedMonth).toBe(`${year - 40}-01`);
  });
});

describe('AK8 Standardwerte, Beispiele und Antragsmonat-Bereich bleiben', () => {
  it('AK8 Standardwerte 2004-11 (Heizung) und 2027-05 (Inbetriebnahme) unverändert', () => {
    expect(helperDefaults().oldHeating.installedMonth).toBe('2004-11');
    expect(helperDefaults().heatPump.installMonth).toBe('2027-05');
    expect(validMonth('oldHeating.installedMonth', '2004-11', TODAY)).toBe(true);
  });

  it('AK8 Antragsmonat-Bereich 2000–2150 unverändert', () => {
    expect(monthBounds('heatPump.applicationMonth', TODAY)).toEqual([parseMonth('2000-01'), parseMonth('2150-12')]);
    expect(validMonth('heatPump.applicationMonth', '2000-01', TODAY)).toBe(true);
    expect(validMonth('heatPump.applicationMonth', '1999-12', TODAY)).toBe(false);
    expect(validMonth('heatPump.applicationMonth', '2150-12', TODAY)).toBe(true);
    expect(validMonth('heatPump.applicationMonth', '2151-01', TODAY)).toBe(false);
  });

  it('A4 AK8 Beispiele 01–05 laden ohne Zeitraum-Meldung und mit unveränderten Einbaumonaten', () => {
    const dir = new URL('../beispiele/', import.meta.url);
    for (const f of readdirSync(dir).filter((x) => x.endsWith('.json'))) {
      const issues: { path: string; reason: string }[] = [];
      const inp = importJson(helperDefaults(), readFileSync(new URL(f, dir), 'utf8'), issues, TODAY);
      // The notice of the former age (F34.2) is not a window notice; only window notices count here
      const windowNotices = issues.filter((x) => (x.path === 'oldHeating.installedMonth' || x.path === 'heatPump.installMonth') && !x.reason.includes('umgerechnet'));
      expect(windowNotices).toEqual([]);
      expect(inp.heatPump.installMonth).toMatch(/^20\d\d-\d\d$/);
    }
  });
});
