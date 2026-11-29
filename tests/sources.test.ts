import { describe, expect, it } from 'vitest';
import { DEFAULT_SOURCES, OFFICIAL_REFS, REFERENCE_ONLY_SOURCES, SOURCE_KIND_LABEL } from '../src/core/sources';
import { SECTIONS } from '../src/ui/fields';

// Free-text fields (scenario name, notes) have no default value with an origin
const paths = SECTIONS.flatMap((s) => s.fields.filter((f) => !f.noSource).map((f) => f.path));

describe('F11 Herkunft der Standardwerte', () => {
  it('jedes Eingabefeld hat eine Herkunftsangabe', () => {
    expect(paths.filter((p) => !DEFAULT_SOURCES[p])).toEqual([]);
  });

  it('keine verwaisten Einträge: ohne Formularfeld nur die Referenzschlüssel (F11.3, A8)', () => {
    expect(Object.keys(DEFAULT_SOURCES).filter((p) => !paths.includes(p))).toEqual([...REFERENCE_ONLY_SOURCES]);
  });

  it('A8 jeder Referenzschlüssel hat einen DEFAULT_SOURCES-Eintrag mit https-URL und asOf und ist kein Formularfeld', () => {
    expect(REFERENCE_ONLY_SOURCES).toEqual(['funding.approvalMonths']);
    for (const key of REFERENCE_ONLY_SOURCES) {
      const s = DEFAULT_SOURCES[key];
      expect(s, key).toBeDefined();
      expect(s.url, key).toMatch(/^https:\/\//);
      expect(s.asOf, key).toBeTruthy();
      expect(paths, key).not.toContain(key);
    }
  });

  it('A9 Quellentexte: Bewilligungsfrist, Zinsbindung und Auszahlung sind korrekt beschrieben', () => {
    expect(DEFAULT_SOURCES['funding.approvalMonths'].text).toContain('36 Monaten');
    expect(DEFAULT_SOURCES['funding.approvalMonths'].text).toContain('Stand 09/2026');
    expect(DEFAULT_SOURCES['funding.approvalMonths'].text).toContain('S. 7');
    expect(DEFAULT_SOURCES['financing.kfwFixYears'].text).toContain('bis 10 Jahre');
    expect(DEFAULT_SOURCES['financing.kfwFixYears'].text).toContain('11 bis 35 Jahren');
    expect(DEFAULT_SOURCES['financing.subsidyDelayMonths'].text).toContain('nicht belegt');
    const refs = OFFICIAL_REFS['financing.subsidyDelayMonths'];
    expect(refs).toHaveLength(1);
    expect(refs[0].label).toContain('S. 9');
    expect(refs[0].label).not.toContain('S. 7');
  });

  it('offizielle Quellen haben Link und Stand; Texte sind nicht leer', () => {
    for (const [path, s] of Object.entries(DEFAULT_SOURCES)) {
      expect(SOURCE_KIND_LABEL[s.kind], path).toBeDefined();
      expect(s.text.length, path).toBeGreaterThan(10);
      if (s.kind === 'quelle' || s.kind === 'markt') {
        expect(s.url, path).toMatch(/^https:\/\//);
        expect(s.asOf, path).toBeTruthy();
      }
    }
  });

  it('F11.4 offizielle Fundstellen: nur für bekannte Felder, mit https-Link', () => {
    for (const [path, refs] of Object.entries(OFFICIAL_REFS)) {
      expect(DEFAULT_SOURCES[path], path).toBeDefined();
      for (const r of refs) expect(r.url, path).toMatch(/^https:\/\//);
    }
    // every KfW funding rule refers to the guideline (Richtlinie) or fact sheet (Merkblatt)
    for (const p of paths.filter((x) => x.startsWith('funding.'))) {
      expect(OFFICIAL_REFS[p]?.some((r) => /Richtlinie|Merkblatt/.test(r.label)), p).toBe(true);
    }
    expect(OFFICIAL_REFS['building.hasChild'].map((r) => r.label).join()).toMatch(/Nr\. 8\.4\.5/);
  });

  it('Schätzungen und Annahmen sind als solche gekennzeichnet', () => {
    expect(DEFAULT_SOURCES['oldHeating.replacementCost'].text).toMatch(/Keine amtliche Kostenerhebung/);
    expect(DEFAULT_SOURCES['heatPump.investment'].kind).toBe('schaetzung');
    expect(DEFAULT_SOURCES['financing.followUpRate'].kind).toBe('annahme');
  });
});

describe('F1.5 Antragsmonat Herkunft (AK11)', () => {
  it('AK11 heatPump.applicationMonth hat eine Herkunftsangabe; heatPump.leadMonths ist entfernt', () => {
    expect(DEFAULT_SOURCES['heatPump.applicationMonth']).toBeDefined();
    expect(DEFAULT_SOURCES['heatPump.applicationMonth'].text).toContain('4 Monate');
    expect(OFFICIAL_REFS['heatPump.applicationMonth']).toBeDefined();
    expect(DEFAULT_SOURCES['heatPump.leadMonths']).toBeUndefined();
    expect(OFFICIAL_REFS['heatPump.leadMonths']).toBeUndefined();
    expect(paths).toContain('heatPump.applicationMonth');
    expect(paths).not.toContain('heatPump.leadMonths');
  });
});
