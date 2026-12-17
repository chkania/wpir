import { readFileSync, readdirSync, statSync } from 'node:fs';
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

describe('AK Zinsstandards KfW 358/359 (KfW-Produktseite, Stand 29.11.2026)', () => {
  const r358 = DEFAULT_SOURCES['financing.kfwRate358'];
  const r359 = DEFAULT_SOURCES['financing.kfwRate359'];

  it('AK5 beide Zinsfelder: Quelle KfW-Produktseite 358/359, Stand 29.11.2026, Band 11–25 Jahre', () => {
    for (const s of [r358, r359]) {
      expect(s.kind).toBe('quelle');
      expect(s.url).toBe(r358.url);
      expect(s.url).toMatch(/kfw\.de\/.*358-359/);
      expect(s.asOf).toBe('29.11.2026');
      expect(s.text).toContain('11 bis 25 Jahren');
      expect(s.text).toContain('1 bis 3 tilgungsfreie');
      expect(s.text).toContain('Tag der Zusage');
      expect(s.text).not.toMatch(/hausvoraus|MCP/);
    }
  });

  it('AK5 Texte nennen den Satz des Bandes (Soll- und effektiver Zins) und die übrigen Bänder', () => {
    expect(r358.text).toContain('2,53 % Sollzins');
    expect(r358.text).toContain('2,56 % effektiv');
    expect(r358.text).toContain('6–10 Jahre 1,48 %, 26–35 Jahre 2,68 %');
    expect(r359.text).toContain('4,62 % Sollzins');
    expect(r359.text).toContain('4,72 % effektiv');
    expect(r359.text).toContain('6–10 Jahre 4,53 %, 26–35 Jahre 4,63 %');
  });

  it('AK5 OFFICIAL_REFS der Zinsfelder: genau ein Verweis auf die Produktseite, Richtlinie 8.5.2 a, kein Merkblatt-Verweis', () => {
    for (const key of ['financing.kfwRate358', 'financing.kfwRate359']) {
      const refs = OFFICIAL_REFS[key];
      expect(refs.filter((x) => x.url === r358.url)).toHaveLength(1);
      expect(refs.filter((x) => x.label.includes('8.5.2 a'))).toHaveLength(1);
      expect(refs.filter((x) => x.label.includes('Merkblatt 358/359'))).toHaveLength(0);
    }
  });

  it('AK8 Kopfkommentar defaults.ts nennt die KfW-Produktseite (29.11.2026, Band 11–25 Jahre), nicht hausvoraus', () => {
    const head = readFileSync('src/core/defaults.ts', 'utf8').split('export ')[0];
    expect(head).toContain('KfW product page 358/359 (retrieved 2026-11-29), band 11 to 25 years');
    expect(head).not.toMatch(/hausvoraus/i);
  });

  it('AK10 kein Verweis auf hausvoraus in src und docs; Änderungsprotokoll hat den Eintrag 2026-11-29', () => {
    const walk = (dir: string): string[] =>
      readdirSync(dir).flatMap((f) => (statSync(`${dir}/${f}`).isDirectory() ? walk(`${dir}/${f}`) : [`${dir}/${f}`]));
    const files = [...walk('src'), ...walk('docs')].filter((f) => /\.(ts|md|html|css|json)$/.test(f));
    const hits = files.filter((f) => /hausvoraus/i.test(readFileSync(f, 'utf8')));
    expect(hits).toEqual([]);
    expect(readFileSync('docs/anforderungen/aenderungsprotokoll.md', 'utf8')).toContain('2026-11-29');
  });
});

