# F40 – Kommunale Förderung (Minderung der Finanzierungssumme oder Sondertilgung)

Ziel: Eigentümer:innen, die zusätzlich zur Bundesförderung einen kommunalen Zuschuss erhalten, tragen den Betrag ein und wählen, ob er die Finanzierungssumme mindert oder bei Auszahlung als Sondertilgung eingesetzt wird. So stimmt der Weg mit KfW-Zuschuss, und die Wirkung auf Zinsen und monatliche Belastung ist sichtbar.

IDs: F40 (neu, nächste freie Nummer nach F39). Verweise auf F40 in: F6.2 (Kreditaufteilung), F12.9 (Kontingent, Reihenfolge im Monat), F5 (Hinweis Kumulierung/§ 35c). Berührt ohne Regeländerung: F7, F10, F30, F31, F32, F35, F36, F9/F37 (Ablage). Neue Annahmen A12–A14 in `annahmen.md`. Produktbeschreibung (Abgrenzung, Zweck/Hauptfunktionen) auf ausdrücklichen Auftrag des Nutzers.

## Anforderungen
- F40.1 Eingaben im neuen Abschnitt „Kommunale Förderung“ (nach „Sondertilgung aus Einmalzahlung“):
  - „Betrag der kommunalen Förderung“ (`financing.municipalGrant`, €, Default 0 = keine; Herkunft `kind: 'beispiel'`),
  - „Wirkung“ (`financing.municipalGrantUse`, Auswahl `reduce` = „Finanzierungssumme mindern“, `prepay` = „Sondertilgung“; Default `reduce`; Herkunft `kind: 'annahme'`), sichtbar bei Betrag > 0,
  - „Auszahlung nach Inbetriebnahme“ (`financing.municipalGrantDelayMonths`, Monate, Default 3, A12; Herkunft `kind: 'annahme'`), sichtbar bei Betrag > 0 und Wirkung „Sondertilgung“ (bei „mindern“ ohne Wirkung, siehe F40.2).
  Ein Satz im Abschnitt nennt, dass nur ein Betrag (Summe) eingetragen wird. *(Test: ui, sources)*
- F40.2 Minderung (`reduce`): Im Einbaumonat wird der Betrag als Einnahme (negativ) in der Spalte „Zuschuss“ gebucht, und die Kreditsumme(n) des Wegs mit KfW-Zuschuss sinken um den Betrag (Zielkredit F40.4), höchstens bis 0 €. Laufzeit, Zinsbindung und tilgungsfreie Jahre bleiben, die Rate sinkt. Was die Kredite übersteigt, mindert das Eigenkapital im Einbaumonat (die Einnahme bleibt in voller Höhe gebucht). Der Monat „Auszahlung nach Inbetriebnahme“ hat keine Wirkung. *(Test: simulation)*
- F40.3 Sondertilgung (`prepay`): Im Auszahlungsmonat (Einbaumonat + gerundete Monate) wird der Betrag als Einnahme in der Spalte „Zuschuss“ gebucht und im selben Monat als Sondertilgung eingesetzt (Regeln F12.2, F12.3, F12.9; Zielkredit F40.4; ist sie beim ersten Kredit nicht oder nur teilweise möglich, wird der andere versucht). Einnahme und Tilgung heben sich auf, bis auf eine etwaige Vorfälligkeitsentschädigung (eigene Kostenkategorie, F12.4). Die Zinsen sinken ab dem Folgemonat. Die Rate bleibt, die Laufzeit verkürzt sich (F12.4); liegt der Auszahlungsmonat in den tilgungsfreien Anlaufjahren, wird die Rate wie bisher bei Tilgungsbeginn aus der Restschuld berechnet (sie sinkt dann, die Laufzeit bleibt). Nicht einsetzbares Geld bleibt als Einnahme gebucht (anders als bei der Einmalzahlung, F12.1, die nur eingesetzt zählt) und wird als Warnung gemeldet, mit Begründung aus F12 (z. B. Mindestbetrag 5.000 €, Auszahlung im Monat der Kreditauszahlung nicht möglich). Gibt es keinen Kredit, wird der Betrag ohne Meldung als Einnahme gebucht. *(Test: prepayment, events)*
- F40.4 Zielkredit (beide Wirkungen): Die Kredite werden zuerst wie bisher aufgeteilt (F6.2: KfW-Kredit bis Höchstbetrag und förderfähige Kosten, Rest Bankkredit). Danach wirkt der Betrag zuerst auf den Kredit mit dem höchsten Zins (Minderung: Zins der ersten Zinsbindung im Einbaumonat; Sondertilgung: geltender Zins im Auszahlungsmonat, wie F12.1 „automatisch“), dann auf den anderen. Bei gleichem Zins zuerst der KfW-Kredit. Nur Kredite mit Betrag > 0 zählen. Keine Auswahl des Zielkredits. *(Test: prepayment, simulation)*
- F40.5 Der Betrag wirkt nur auf den Weg mit KfW-Zuschuss (Szenario `kfw`). Referenz und Steuer-Weg bleiben unverändert. Begründung: § 35c Abs. 3 Satz 2 EStG schließt die Steuerermäßigung aus, wenn für die Maßnahme steuerfreie Zuschüsse einer öffentlichen Förderung in Anspruch genommen werden (A14). Der Vergleich der Installationszeitpunkte (F7) und die Amortisation des Wegs mit KfW-Zuschuss enthalten den Betrag, da er am Einbaumonat hängt. *(Test: simulation, compare)*
- F40.6 Sondertilgung mit Auszahlung nach dem Betrachtungszeitraum: Wie beim KfW-Zuschuss (F5.1) wird der Betrag als Forderung im letzten Monat (Spalte „Zuschuss“) eingerechnet, ohne Sondertilgung, mit Warnung „Kommunale Förderung wird erst <Monat> ausgezahlt – als Forderung am Ende des Betrachtungszeitraums eingerechnet.“ *(Test: simulation)*
- F40.7 Ausweis:
  - Jahrestabelle: Einnahme in der Spalte „Zuschuss“ (negativ), Sondertilgung in „Tilgung“.
  - Ereignisse (F10, Szenario kfw): bei Minderung im Einbaumonat „Kommunale Förderung mindert <Kredit> um <Betrag>“; bei Sondertilgung im Auszahlungsmonat „Auszahlung kommunale Förderung“ (Betrag, getilgter Kredit); abgelehnte oder teilweise Sondertilgung als Warnung „Kommunale Förderung nicht als Sondertilgung für <Kredit>“ mit Begründung.
  - Rechenweg (F32): Zeile „Kommunale Förderung“ mit Betrag, Wirkung, Monat und je Kredit gemindertem bzw. getilgtem Betrag, nicht eingesetztem Rest; Werte nur aus dem Ergebnis von `runAll` (neues Ergebnisfeld im `ScenarioResult`).
  - Bericht (F30): bei Betrag > 0 neben „Zuschuss“ des Wegs mit KfW-Zuschuss „Kommunale Förderung <Betrag>“.
  - KI-Export (F35): Felder mit Standardwert/Herkunft (automatisch aus `fields.ts`/`sources.ts`) und die Rechenweg-Zeile.
  - Monatliche Belastung (F36): Bei Minderung sinkt die laufende Rate; die Einnahme erscheint unter den Einmalbeträgen des Einbauzeitraums. Bei Sondertilgung heben sich Einnahme und Tilgung in den Einmalbeträgen auf: Der Netto-Effekt ist 0 €, es erscheint keine Zeile; die laufende Rate folgt F40.3.
  - Variantenvergleich (F31): Zeile „Zuschuss bzw. Steuerbonus“ unverändert (KfW-Zuschuss); Gesamtkosten enthalten den Betrag.
  *(Test: events, derivation, report, agent-export, burden)*
- F40.8 Hinweis im Abschnitt und im Handbuch: Der Rechner prüft nicht, ob die kommunale Förderung mit dem KfW-Zuschuss oder anderen Förderungen kombiniert werden darf (Bedingungen des Programms und der KfW). Für dieselbe Maßnahme schließt ein öffentlicher Zuschuss den Steuerbonus nach § 35c EStG in der Regel aus; der Steuer-Weg rechnet deshalb ohne kommunale Förderung. Keine Förder- oder Steuerberatung. *(Test: help)*
- F40.9 Eingabeprüfung (`NUMBER_LIMITS`, `SELECT_VALUES`): Betrag 0 bis 10.000.000 € (A13), Auszahlung 0 bis 120 Monate (wie `financing.subsidyDelayMonths`), in der Rechnung auf ganze Monate gerundet. Werte außerhalb werden begrenzt und gemeldet (F9.5). Die Wirkung akzeptiert nur `reduce` und `prepay`, sonst Standard mit Meldung. *(Test: validate)*
- F40.10 Ablage: Der Link (`#z=`) enthält die Felder nur bei Abweichung vom Standard (bestehender Mechanismus). JSON-Export, Speicher (F9) und gespeicherte Szenarien (F37) enthalten wie alle Felder auch die neuen. Ältere Daten ohne die Felder laden mit den Standardwerten (Betrag 0) ohne Meldung. Dateiversion bleibt 1, kein Breaking Change. *(Test: serialize)*
- F40.11 Standard 0 €: Alle Ergebnisse und Regressions-Snapshots bleiben gleich. Kein Eintrag in `default-history.ts` (kein bisheriger Standard geändert); `beispiele/*.json` bleiben unverändert. *(Test: regression)*
- F40.12 Handbuch: Abschnitt zur kommunalen Förderung mit den Feldbezeichnungen wörtlich („Betrag der kommunalen Förderung“, „Wirkung“, „Auszahlung nach Inbetriebnahme“), den beiden Wirkungen, dem Zielkredit und dem Hinweis F40.8. In der Ideenliste („Mitmachen“) entfällt „Förderprogramme der Kommunen“, „Förderprogramme der Länder“ bleibt; `tests/help.test.ts` (Ideenliste) wird entsprechend angepasst. *(Test: help)*

## Akzeptanzkriterien
- AK1 Betrag 0 (Standard): alle Kennzahlen und Regressions-Snapshots identisch zum Stand vor der Änderung.
- AK2 Minderung, nur Bankkredit („KfW-Kredit nutzen“ aus), Betrag 10.000 €: Bankkredit = Investition − Eigenkapital − 10.000 €; Spalte „Zuschuss“ im Einbaumonat um −10.000 € gegenüber Betrag 0 verändert; Laufzeit gleich; Rate niedriger; Summe der Zinsen niedriger; im Monat Einbau + 3 keine zusätzliche Einnahme.
- AK3 Sondertilgung, „KfW-Kredit nutzen“ aus, „Zuschuss als Sondertilgung verwenden“ aus, kostenfreie Sondertilgung Bank 5.000 €/Jahr, Betrag 3.000 €, Auszahlung 3 Monate: im Monat Einbau + 3 gegenüber Betrag 0 Spalte „Zuschuss“ −3.000 € und „Tilgung“ +3.000 €, Vorfälligkeitsentschädigung 0 €; Zinsen ab Einbau + 4 niedriger; reguläre Rate unverändert.
- AK4 Gleicher Aufbau wie AK2/AK3 mit gleichem Betrag: Die Zinsen vom Einbaumonat bis einschließlich Einbau + 3 sind bei Minderung niedriger als bei Sondertilgung.
- AK5 Zielkredit Minderung: KfW-Kredit und Bankkredit B > 0 vorhanden (Bank 6,5 % > KfW): Betrag B + 1.000 € → Bankkredit 0 €, KfW-Kredit um 1.000 € kleiner.
- AK6 Sondertilgung mit Standard-Finanzierung (KfW-Kredit, förderfähiger Anteil 100 %, kein Bankkredit), Betrag 3.000 €: Sondertilgung abgelehnt (Mindestbetrag 5.000 €), −3.000 € bleiben Einnahme, Warnung „Kommunale Förderung nicht als Sondertilgung …“ mit „Mindestbetrag“.
- AK7 Sondertilgung, Auszahlung 0 Monate: keine Sondertilgung, Betrag bleibt Einnahme im Einbaumonat, Warnung mit Begründung.
- AK8 Sondertilgung, Auszahlung nach dem Betrachtungszeitraum: Betrag im letzten Monat in „Zuschuss“, Warnung enthält „als Forderung“.
- AK9 Referenz und Steuer-Weg sind bei Betrag 0 und 10.000 € (beide Wirkungen) identisch.
- AK10 Betrag −500 € → 0 € mit Meldung; Auszahlung 500 → 120 mit Meldung; Wirkung „xyz“ → `reduce` mit Meldung.
- AK11 Link mit Betrag 3.000 € enthält `municipalGrant`; Link mit Standard enthält kein `municipalGrant*`; Datei ohne die Felder lädt mit Betrag 0 ohne Meldung.
- AK12 Sichtbarkeit: Betrag 0 → nur Betrag sichtbar; Betrag > 0 und „mindern“ → Betrag und Wirkung; „Sondertilgung“ → zusätzlich Auszahlung.
- AK13 Rechenweg zeigt bei Betrag > 0 eine Zeile „Kommunale Förderung“ mit Betrag, Wirkung und Monat; Bericht nennt „Kommunale Förderung“.
- AK14 `tests/help.test.ts`, `tests/sources.test.ts`, `tests/validate.test.ts` und `tests/requirements-docs.test.ts` sind grün.

## Betroffene Bereiche
- Rechenkern: `src/core/types.ts` (FinancingInputs: drei Felder; ScenarioResult: Ergebnisfeld kommunale Förderung), `src/core/defaults.ts` (Block `financing`), `src/core/sources.ts` (drei Herkünfte), `src/core/validate.ts` (`NUMBER_LIMITS`: Betrag, Monate; `SELECT_VALUES`: Wirkung), `src/core/simulation.ts` (Zuschuss-Zeile ca. Z. 450–460, Kreditaufteilung Z. 462–507, Sondertilgung mit Kreditfolge analog `runLoans`/`windfallOrder` Z. 65–73 und 368–422, Warnung abgelehnter Sondertilgungen Z. 345, Ausgabe Z. 577–598), `src/core/events.ts` (Z. 144–158, `addWindfallEvents` Z. 251–259), `src/core/loan.ts` (nur gelesen: Reihenfolge gleicher Monat, Ablehnung im Kreditauszahlungsmonat), `src/core/compare.ts` (nur Prüfung), `src/core/burden.ts` (voraussichtlich keine Änderung, Prüfung).
- Oberfläche: `src/ui/fields.ts` (neuer Abschnitt nach Z. 366–393), `src/ui/app.ts` (KfW-Karte, Tabellenbezeichnung, ggf. `windfallHtml`), `src/ui/derivation.ts` (bei Z. 254), `src/ui/report.ts` (Z. 97), `src/ui/agent-export.ts`, `src/ui/burden.ts` (Erläuterung Z. 69 prüfen), `src/ui/variants.ts` (keine Änderung, Prüfung).
- Dokumentation: `docs/BENUTZERHANDBUCH.md` (Abschnitt, Feldbezeichnungen, Hinweis F40.8, Ideenliste Z. 553), `docs/anforderungen/F40-kommunale-foerderung.md` (neu), `docs/anforderungen/README.md` (Indexzeile), `aenderungsprotokoll.md`, `annahmen.md` (A12–A14), `quellen.md` (§ 35c EStG, BMF-Schreiben), `produktbeschreibung.md` (Z. 45: „Förderprogramme der Länder“ bleibt, Kommunen entfallen; Zweck/Hauptfunktionen: kommunale Förderung als ein Betrag), `F6-finanzierung.md` (F6.2 Verweis), `F12-sondertilgung-aus-einmalzahlung.md` (F12.9 Verweis), `F5-foerderung-und-steuer.md` (Verweis).
- Tests: `tests/help.test.ts` (Ideenliste anpassen), neue Fälle in simulation, prepayment, events, derivation, report, agent-export, burden, validate, serialize, ui, compare.
- Commit-Typ: `feat:` (Minor).

## Annahmen
- A12 Auszahlung der kommunalen Förderung 3 Monate nach Inbetriebnahme (Default). Nicht belegt, wie `financing.subsidyDelayMonths`; Programme der Kommunen unterscheiden sich.
- A13 Obergrenze Betrag 10.000.000 €, gleich der vorhandenen Grenze für Beträge (`financing.bankFreePrepayAmount`); keine fachliche Quelle, nur Schutz vor unsinnigen Werten aus Link/Datei.
- A14 § 35c Abs. 3 Satz 2 EStG (Wortlaut, gesetze-im-internet.de) und BMF-Schreiben vom 14.01.2021, Rz. 58 („vollständig ausgeschlossen“ bei zinsverbilligtem Darlehen oder steuerfreien Zuschüssen; „öffentliche Förderung, z. B. durch die KfW“) unterscheiden nicht nach dem Fördergeber. Angenommen: Ein kommunaler Zuschuss schließt den Steuerbonus für dieselbe Maßnahme aus. Offen bleibt nur, ob ein einzelnes Programm „steuerfrei“ im Sinne der Vorschrift ist. Das BMF-Schreiben vom 21.08.2025 ersetzt das von 2021; die dortige Randnummer ist nicht geprüft (PDF nicht abrufbar).

Festlegungen ohne Annahme-ID (in den Anforderungen): Betrag positiv eingegeben, als Einnahme gebucht (Konvention); keine Preissteigerung auf den Betrag (fester Euro-Betrag); keine neue Kostenkategorie (Spalte „Zuschuss“).

## Abgrenzung
- Mehrere Programme oder Listen (nur ein Betrag als Summe).
- Prüfung von Förderbedingungen, Antragsfristen, Bewilligung, Verwendungsnachweis; keine Vorfinanzierung bis zur Auszahlung.
- Kürzung oder Anrechnung auf die förderfähigen Kosten des KfW-Zuschusses; keine Kumulierungsprüfung, kein Grenzwert (z. B. 60 %).
- Wirkung auf den Steuer-Weg.
- Förderprogramme der Länder.
- Berechnung der Förderhöhe aus Kriterien.
- Auswahl des Zielkredits durch den Nutzer.
- Keine Änderung an `docs/ANGEBOT.md`, `angebot.html` und F39 (deren Abgrenzung betrifft nur die Angebotsseite), an `index.html` (F33.1) und `public/llms.txt` (keine neue Hauptfunktion).

## Entschieden
- Buchung der Einnahme bei „Finanzierungssumme mindern“ im Einbaumonat (Nutzerentscheidung; Alternativen Überbrückung aus Eigenmitteln und Minderung erst bei Auszahlung verworfen).
