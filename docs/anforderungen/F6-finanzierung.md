# F6 – Finanzierung

- F6.1 Eigenkapitaleinsatz (€) je Szenario; Rest wird über Kredit finanziert. *(Test: simulation)*
- F6.2 KfW-Weg (kommunale Förderung mindert die Kredite oder wird als Sondertilgung eingesetzt, F40): Ergänzungskredit 358 (selbstgenutztes EFH, Haushalts-zVE ≤ 90.000 €) sonst 359; max. 120.000 € je WE; Annuitätendarlehen mit tilgungsfreien Anlaufjahren, Laufzeit, Zinsbindung, Anschlusszins. Ein darüber hinausgehender Rest läuft über den Bankkredit. Schalter „KfW-Kredit nutzen“ (Default: ja); ohne ihn läuft der gesamte Finanzierungsbedarf über den Bankkredit, der Zuschuss bleibt unverändert. Option: Zuschuss bei Auszahlung als Sondertilgung (verkürzt Laufzeit, Rate bleibt). Die Kreditvariante 358/359 wird mit dem Rechenwert des gewählten Einkommensbereichs bestimmt (F5.4); der Text oben bleibt unverändert. *(Test: loan, simulation, income-range)*
- F6.3 Steuer-Weg: freier Bankkredit (Zins, Laufzeit, tilgungsfreie Jahre). *(Test: simulation)*
- F6.4 Opportunitätszins p. a. (Default 2 %): Alle Zahlungsströme werden monatlich mit diesem Zins aufgezinst (Endwert-Betrachtung). Bei 0 % entspricht das der einfachen Summe. *(Test: simulation)*
- F6.5 Kreditzinsen sind Annahmen (die KfW veröffentlicht tagesaktuelle Zinsen) und müssen in der UI als „bitte prüfen" gekennzeichnet sein.
