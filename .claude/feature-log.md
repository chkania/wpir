# Laufbuch der Agentenkette `/feature`

Je Lauf ein Abschnitt, neueste unten. Der Skill `feature` hängt ihn nach Schritt 7 an; `/feature-retro` wertet das Laufbuch aus. Tokens und Dauer aus den Abschluss-Meldungen der Agenten (Summe aller Durchgänge), gerundet.

Felder:
- **Stufen:** je Stufe Modell, Durchgänge, Tokens, Dauer.
- **Spät gefunden:** Befunde, die erst in einer späteren Stufe auffielen – mit der Stufe, die sie hätte verhindern können.
- **Nutzer:** Rückfragen und Eingriffe.
- **Notiz:** Besonderheiten des Laufs (z. B. Prozessänderungen danach).

## 2026-11-19 – F37 Gespeicherte Szenarien (PR #62)

- Stufen:
  - Anforderung (Haiku): 2 Durchgänge, 105 k, 3 min
  - Anforderungs-Review (Opus): 2 Durchgänge, 90 k, 5 min
  - Umsetzung (Haiku): 4 Runden, 385 k, 18 min
  - Code-Review (Opus): 2 Durchgänge (beide OK, nur geringe Befunde), 100 k, 4 min
  - QA (Opus): 2 Durchgänge (1. Mängel), 95 k, 8 min
- Spät gefunden:
  - Code-Review: Lesefehler des Speichers konnte beim Speichern alle Einträge ersetzen → Umsetzung.
  - Code-Review: Invariante „lesbar ⇒ Import wirft nicht“ ohne Test → Umsetzung.
  - QA: 13 Zeilen / 11 Verzweigungen in `app.ts` ohne Test, A14-Teil ohne Test → Umsetzung.
  - QA: Bundle +5,2 % ohne Begründung → Umsetzung.
  - Anforderungs-Review: 15 Befunde (u. a. Warnfenster vor Abrufen, F22.4, Datenschutz, Grenzfälle) → Anforderung.
- Nutzer: 6 Rückfragen (Anforderung), 2 (Review), 1 Push-Entscheidung.
- Notiz: Lauf vor der Verschlankung. Danach: gezielte Tests, Review nur am Diff/Delta, QA mit einem Coverage-Lauf und Basis-Messung, Sonnet für Code-Review und QA, geringe Befunde gebündelt, Berichte ≤ 30 Zeilen.

## 2026-11-19 – F38 Werkzeugleiste mit Menüs

- Stufen:
  - Anforderung (Haiku): 2 Durchgänge, 105 k, 3 min
  - Anforderungs-Review (Opus): 1 Durchgang (2 Runden), 84 k, 4 min
  - Umsetzung (Haiku): 3 Runden, 350 k, 13 min
  - Code-Review (Sonnet): 2 Durchgänge (1. Änderungen), 60 k, 2 min
  - QA (Sonnet): 1 Durchgang (Freigabe, mit Browserprüfung), 40 k, 2 min
- Spät gefunden:
  - Code-Review: neue CSS-Regel wirkte auf die Doku-Seiten (Leiste in eigener Zeile) → Umsetzung (Abgrenzung stand in der Anforderung).
  - Code-Review: `box-shadow` am Menüpanel trotz „ohne Schatten“ → Umsetzung.
  - Code-Review: Fokusrückgabe-Tests (Warnfenster, Export, Dateiauswahl-cancel) fehlten → Umsetzung.
  - Anforderungs-Review: 10 Befunde (zwei Dialogtexte mit altem Ort, Fokus bei abgeschaltetem Hinweis, CSS-Selektoren, Layout „darunter“) → Anforderung.
- Nutzer: 2 Rückfragen (Anforderung), 0 im Review.
- Notiz: erster Lauf nach der Verschlankung. Weniger Durchgänge und Tokens als F37 (Umsetzung 350 k statt 385 k, QA 40 k statt 95 k, Code-Review 60 k statt 100 k); die QA-Mängel aus F37 (Testlücken, Bundle-Begründung) traten nicht mehr auf.

## 2026-11-20 – F39 Weg zum Angebot und zur Förderung

- Stufen:
  - Anforderung (Haiku): 2 Durchgänge, 132 k, 5 min
  - Anforderungs-Review (Opus): 1 Durchgang (2 Runden), 128 k, 6 min
  - Umsetzung (Haiku): 3 Runden, 318 k, 11 min (Tests/Build durch Bash-Sperre nur teilweise selbst ausgeführt, Hauptsitzung übernahm)
  - Code-Review (Sonnet): 3 Durchgänge (1. und 2. Änderungen), ≈ 170 k, 3 min
  - QA (Sonnet): 1 Durchgang (Freigabe, mit Browser: 400 px, Druck, ohne JS), ≈ 60 k, 6 min
- Spät gefunden:
  - Anforderungs-Review: Reihenfolge der Förderschritte stimmte nicht mit dem Merkblatt (BzA → Vertrag → Antrag) → Anforderung (Merkblatt nicht gelesen, A16 als Lücke offen gelassen).
  - Anforderungs-Review: Dokumentseiten druckten leer (Druckregel) → Anforderung.
  - Code-Review: dieselbe Förderreihenfolge in ANGEBOT.md erneut falsch, kein Reihenfolge-Test → Umsetzung.
  - Code-Review: Leerzeichen im Seitenfuß, Aussage zum Link-Inhalt ohne Fundstelle → Umsetzung.
  - Code-Review: Druckfix im Dunkelmodus erzeugte neuen hohen Fehler (geerbte Textfarbe) → Umsetzung; nur im echten Browser nachprüfbar.
- Nutzer: 4 Rückfragen (Anforderung), 2 Zwischenfreigaben, 0 im Review.
- Notiz: Neue Freigaben (Kurzfassung, geprüfte Anforderung) vor Umsetzung eingehalten. Bash-Sperren behinderten den Implementierer; Muster zum Prüfen für die Retro: Haiku-Umsetzer ohne eigenen Testlauf.

## 2026-11-20 – Haushaltseinkommen als Auswahl von Einkommensbereichen (F5.4)

- Stufen:
  - Anforderung (Haiku): 2 Durchgänge, 121 k, 12 min
  - Anforderungs-Review (Opus): 1 Durchgang (2 Runden), 106 k, 5 min
  - Umsetzung (Haiku): 2 Runden, 261 k, 11 min
  - Code-Review (Sonnet): 1 Durchgang (OK), 50 k, 1 min
  - QA (Sonnet): 2 Durchgänge (1. Mangel: Test fehlte), 80 k, 6 min (mit Browser: Altdaten aus Speicher, Link, Datei)
- Spät gefunden:
  - Anforderungs-Review: Lücke in den Bereichen (Durchschnitt mit 50 Cent, „30.001–40.000“ ließ 30.000,50 € unzugeordnet) → Anforderung.
  - Anforderungs-Review: Handbuchzeile „Grenzen steigen um 10.000 €“ galt nach Quelle nur für den Einkommensbonus, nicht für KfW 358 → Anforderung (Familienzuschlag-Frage im Original geklärt).
  - Anforderungs-Review: Beispieldateien beispiele/*.json fehlten in den betroffenen Bereichen → Anforderung.
  - QA: Test zu „Expertengrenzen“ (F5.4) fehlte, obwohl in der Anforderung gefordert → Umsetzung.
- Nutzer: 3 Rückfragen (Anforderung), 2 Freigaben, 0 im Review.
- Notiz: Wie bei F39 führte die Hauptsitzung Tests/Build aus; der Umsetzer konnte sie diesmal selbst ausführen. Keine Snapshot-Änderung (Kernvorgabe).

## 2026-11-22 – Antragsmonat-Feld statt Vorlauf in Monaten (F1.4–F1.6)

- Stufen:
  - Anforderung (Haiku): 3 Durchgänge, ≈ 440 k, ≈ 6 min (erster Lauf nach Nutzer-Rückfragen zum Umfang)
  - Umsetzung (Haiku): 5 Läufe inkl. Bugfix, ≈ 1,4 M, Dauer nicht verlässlich (Wartezeiten)
  - Code-Review (Standard): 2 Durchgänge (1. OK, nur geringe Befunde; 2. Delta der Testkorrekturen OK), ≈ 75 k, ≈ 1 min
  - QA (Standard): 2 Durchgänge (1. Mängel: Testlücken AK6/AK8, 2. Freigabe), ≈ 108 k
- Spät gefunden:
  - QA: AK6-Test war tautologisch, AK8 (Szenarien/Varianten) ohne Test → Umsetzung.
  - Code-Review: JSDoc-Platzierung, Konstante für Vorlauf-Text → Umsetzung (gering).
  - Nach Freigabe: komplett geleertes Antragsfeld zeigte Eingabefehler (Chromium setzt bei Teil-Leeren badInput, beim vollständigen Leeren kein Ereignis) → Bugfix, Chromium-Messung vor Umsetzung.
  - Profil fehlte nach Branch-Wechsel (lag nur auf chore/sdlc-plugin) → Hauptsitzung stellte es wieder her.
- Nutzer: 4 Rückfragen zum Umfang und Verhalten (Abstand 4, Vergleich, Migration, Vorbelegung), 2 zu Rechenweg-Format und Leerfeld-Text, 1 Freigabe Anforderung, 1 Freigabe Bugfix; Branch-Basis über fetch-Auflösung.
- Notiz: Bash-Sperre durch rtk-Hook im Auto-Modus blockierte Tests und Commits, bis der Auto-Modus verlassen wurde. Tests und Build führte die Hauptsitzung nach Entsperrung selbst aus.

Retro 2026-11-20: 4 Läufe (F37, F38, F39, F5.4). Der Anforderungs-Review fand in 4 von 4 Läufen 3 bis 15 Befunde (Quellen und Bestandsfundorte nicht geprüft), und in 4 von 4 Läufen fehlte ein von der Anforderung verlangter Test. Übernommen: V1 Fundort-Suche und Quellenprüfung im Autor, V2 Abgleich Anforderung gegen Tests und Abgrenzung im Implementer, V3 nur eine Prüfrunde im Autor. Messen bei den nächsten zwei Läufen: Tokens des Autors und Zahl der Review-Befunde; zeigt sich mehr Review-Aufwand, V3 zurücknehmen. Nutzer-Rückfragen lassen sich aus dem Laufbuch nicht als Standardannahmen ableiten (nur Anzahl, kein Inhalt) – künftig den Inhalt der Rückfragen im Laufbuch festhalten.

## 2026-11-24 – N10 Automatisierte Browser nicht erfassen (Matomo)

- Stufen:
  - Anforderung (requirements-author): 1 Durchgang, 76 k, 1 min
  - Anforderungs-Review (requirements-reviewer): 1 Durchgang (2 Runden intern), 58 k, 2 min
  - Umsetzung (implementer): 2 Durchgänge (Umsetzung, Befunde aus Review/QA), 154 k, 4 min
  - Code-Review (code-reviewer): 1 Durchgang (OK, nur geringe Befunde), 29 k, <1 min
  - QA (qa): 1 Durchgang (APPROVED), 31 k, 2 min
- Spät gefunden:
  - Anforderungs-Review: happy-dom liefert `navigator.webdriver === true`, zwei bestehende Tests wären rot geworden; Annahme im Entwurf falsch → Anforderung.
  - Anforderungs-Review: Matomo-Details (Teilstring-Abgleich, neuer Chrome-Headless ohne `HeadlessChrome`) nicht belegt → Anforderung.
  - Code-Review/QA: Testtiefe bei Stub ohne `navigator` (Skript nicht geprüft), Testname falsch zugeordnet → Umsetzung.
- Nutzer: Anforderung übernehmen (1), Anforderung freigeben (1), Agentenkette nach Neuladen fortsetzen (1).
- Notiz: Agenten waren nach Ausführung der Kette nicht mehr verfügbar; nach `/reload-plugins` wieder da. Profil lag bereits auf origin/main (#77); eigenes Entwurfsprofil nicht übernommen. Reviewer hat keine Datei schreiben können; Freigabe-Fassung von mir gespeichert.

## 2026-11-28 – Einflussgrößen mit Schiebereglern (F27.2–F27.14, F30.2)

- Stufen:
  - Anforderung (requirements-author): 3 Durchgänge (Rückfragen, 2 Überarbeitungen), ca. 320 k, ca. 4 min
  - Anforderungs-Review (requirements-reviewer): 2 Durchgänge (Prüfung, Überarbeitung Kombination), ca. 200 k, ca. 6 min
  - Umsetzung (implementer): 2 Durchgänge (Umsetzung, neun Befunde), ca. 600 k, ca. 24 min
  - Code-Review (code-reviewer): 1 Durchgang (OK, nur geringe Befunde), 50 k, <1 min
  - QA (qa): 1 Durchgang (APPROVED), 62 k, ca. 30 min
- Spät gefunden:
  - Anforderungs-Review: Positionen nicht auf Voreinstellung erreichbar (Schrittweite), Grenzen für negative Werte fehlten, Obergrenze nicht aus NUMBER_LIMITS, Kennzahlenbeschriftung wechselte mit dem Vorzeichen → Anforderung.
  - Umsetzung: Fehleranzeige weicht von F27.12 ab (Zellen „–“, Meldung darunter); Tests in eigener Datei wegen Speicherlimit → Anforderung/Umsetzung, Entscheidung des Nutzers: umgesetzte Fassung.
  - Code-Review/QA: Schriftgröße in der Karte zu klein, Hinweistext mit fester Spanne, Obergrenze fest im Code → Umsetzung.
- Nutzer:
  - Spannen: Steigerungen ±20 PP, CO₂ ±30 %, JAZ ±2, Zinsen und Opportunitätszins ±5 PP; Gas/Öl heute entfällt (Rückfrage Bezugsgröße: jährlich).
  - Darstellung: gemeinsamer Ergebnisblock; Reihenfolge: fest; KI-Export: bleibt.
  - Mechanik: Eingabe links = Voreinstellung des Reglers (Freitext).
  - Regler-Zusammenwirkung: kombinieren (statt ein Regler wirkt).
  - CO₂-Anzeige: letzter Stützpunkt.
  - Fehleranzeige: umgesetzte Fassung.
  - Anforderung: akzeptiert, freigegeben.
- Notiz: Reviewer und Author ohne Schreibwerkzeug; Dateien von der Koordination gespeichert. Testdatei aus Speichergründen getrennt (Test-Speicher je gemounteter App ~40 MB in happy-dom, Vorbestand).

## 2026-11-29 – KfW-458-Bewilligungsfrist als Obergrenze, Referenzschlüssel funding.approvalMonths

- Stufen:
  - Anforderung (requirements-author): 2 Durchgänge (Rückfragen, Überarbeitung nach Entscheidungen), ca. 280 k, ca. 5 min
  - Anforderungs-Review (requirements-reviewer): 1 Durchgang (2 Runden intern, Merkblatt am PDF geprüft), ca. 160 k, ca. 7 min
  - Umsetzung (implementer): 2 Durchgänge (Umsetzung, gebündelte Befunde), ca. 310 k, ca. 8 min
  - Code-Review (code-reviewer): 1 Durchgang (OK, nur geringe Befunde), 43 k, <1 min
  - QA (qa): 1 Durchgang (DEFECTS, nur A7-Wortlaut), 42 k, ca. 1 min; Befund ohne erneuten Review/QA umgesetzt (nur Testtext)
- Spät gefunden:
  - Anforderungs-Review: Konstante gehört nach defaults.ts (N2), nicht sources.ts → Anforderung.
  - Anforderungs-Review: Bestandseingaben ändern ihr Ergebnis je nach Antragsmonat (bis 11 Monate enger) → Anforderung.
  - Anforderung: Quellentexte falsch (kfwFixYears „ab 6 Jahren“, Dauer 3 Monate nicht im Merkblatt) → Quellenpflege (F11) hätte früher prüfen können.
  - QA: A7 und A13 widersprachen sich (Wächterdatei tests/help.test.ts) → Anforderung.
- Nutzer:
  - A10: „an Merkblatt-Frist anpassen“ (Ursprung der Dreijahresregel nachgefragt: Nutzervorgabe aus PR #75).
  - Näherung: 36 Monate ab Antragsmonat (statt genau ab Zusage).
  - Testkonflikt verwaiste Einträge: Ausnahmeliste (nach Rückfrage „warum verwaist?“).
  - Konstante umsetzen statt Server-Wert nur als Referenz.
  - Anforderung freigegeben.
- Notiz: Die Anforderung war zuerst als Referenz-only geplant; durch die Entscheidung zur Grenze wurde die Konstante Rechenregel. Verhaltensänderung für Bestandseingaben im Änderungsprotokoll.

## 2026-12-02 – KfW-Zinsstandards 358/359 an den MCP-Server (Quelle KfW-Produktseite)

- Stufen:
  - Anforderung (requirements-author): 2 Durchgänge (Quellenklärung, Überarbeitung), ca. 290 k, ca. 6 min
  - Anforderungs-Review (requirements-reviewer): 1 Durchgang (2 Runden intern, Sachfehler korrigiert), ca. 120 k, ca. 6 min
  - Umsetzung (implementer): 2 Durchgänge (Umsetzung, gebündelte Befunde), ca. 360 k, ca. 70 min (inkl. Wartezeit auf Hintergrundlauf)
  - Code-Review (code-reviewer): 1 Durchgang (OK, nur geringe Befunde), 42 k, <1 min
  - QA (qa): 1 Durchgang (APPROVED), 36 k, ca. 45 min
- Spät gefunden:
  - Anforderung: KfW-Produktseite zeigt keine Zinssätze (nur Platzhalter); Quelle war der Konditionenanzeiger, dann per Serverangabe auf die Produktseite → Anforderung.
  - Anforderung-Review: Band 11–25 Jahre gilt für 1–3 tilgungsfreie Jahre; Schrittweite gehört zu F6 statt F27.5; Ergebnisänderungen in Rechenweg, KI-Export und Monatsbelastung nicht benannt → Anforderung.
  - Umsetzung: Heap-Limit von tests/ui.test.ts nicht gemessen, Testfälle in eigene Datei verschoben → Umsetzung.
  - QA/Code-Review: Kommentar zur Heap-Begründung ungeprüft, AK3-Fall überladen → Umsetzung (gebündelt, ohne erneuten Review).
- Nutzer:
  - Quelle: dem MCP-Server vertrauen (Produktseite statt Konditionenanzeiger).
  - Laufzeitbänder: nur Standardsatz 11–25 Jahre.
  - Zinsstandard: auf Server-Werte umstellen (Entscheidung nach Ersparnis −369 €).
  - Anforderung: akzeptiert, Reviewer-Fassung freigegeben.
- Notiz: Der Auftrag verlangte Prüfung der Quelle selbst; das Quellenportal war nicht abrufbar. Umsetzung auf Basis der Serverangabe; die Bandwerte sind auf dem Server als bestätigt geführt.

## 2026-12-17 – Kommunale Förderung (F40): Minderung oder Sondertilgung

- Stufen:
  - Anforderung (requirements-author): 2 Durchgänge (Fragen OP1–OP5, dann Abschluss), ca. 153 k + 161 k, ca. 4 min + ca. 4 min
  - Anforderungs-Review (requirements-reviewer): 1 Durchgang (QUESTIONS, Rechenfehler + Überarbeitung), ca. 120 k, ca. 6 min
  - Umsetzung (implementer): 1 Durchgang + 1 Nachlauf (gebündelte Befunde), ca. 259 k + 278 k, ca. 25 min + ca. 3 min
  - Code-Review (code-reviewer): 1 Durchgang (OK, nur geringe Befunde), 57 k, ca. 1 min
  - QA (qa): 1 Durchgang (APPROVED), 51 k, ca. 1,5 min
- Spät gefunden:
  - Anforderung: Einnahme bei „Finanzierungssumme mindern“ fehlte (Betrag ging verloren) → Anforderung (Reviewer).
  - Anforderung: Sondertilgung-Zinswirkung ab Folgemonat, Mindestbetrag 5.000 € für KfW, tilgungsfreie Anlaufjahre → Anforderung (Reviewer).
  - Anforderung: § 35c-Quelle war zu schwach belegt (BMF-Schreiben 2021 Rz. 58 nicht unterschieden) → Anforderung (Reviewer).
  - Umsetzung: Speicherproblem in tests/ui.test.ts (vorher vorhanden), Test-Harness-Umgehung → Umsetzung; Basis-Tests vorher rot durch veraltete node_modules (npm ci).
  - Code-Review: doppelte Warnung, Ereignistext ohne Kredit, kostenfreie Grenze nach Minderung → Umsetzung (gebündelt, ohne erneuten Review).
- Nutzer:
  - Kommunale Programme: ein Betrag als Summe.
  - Auszahlung: Monate nach Inbetriebnahme.
  - Wirkung: Minderung ab Einbau, Sondertilgung im Auszahlungsmonat.
  - Steuer-Weg: nur KfW-Szenario; Begründung § 35c ins Requirement (nach Rückfrage mit Recherche).
  - Einnahme bei Minderung: im Einbaumonat (Reviewer-Empfehlung).
  - Anforderung: angenommen, dann nach Überarbeitung freigegeben.
- Notiz: Auftrag widersprach der Produktbeschreibung (Kommunen waren ausgeschlossen); Änderung ausdrücklich beauftragt, im Änderungsprotokoll vermerkt.
