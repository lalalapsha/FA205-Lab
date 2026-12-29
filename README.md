# FA205 Lab

**Deutsch** · [English](./README.en.md) · [Русский](./README.ru.md)

![0.10.6 Public  Offline  DE · EN · RU](./FA205-badges.svg)

**C programmieren und direkt sehen, welche LEDs aufleuchten.** FA205 Lab simuliert eine Mikrocontroller-Platine im Browser. Für die 60 Übungen brauchst du weder Hardware noch eine Internetverbindung.

[HTML-Datei öffnen](./FA205-Lab-Public-0.10.6.html) · [Funktionen](./FA205-Lab-Funktionen.txt) · [Änderungen in 0.10.6](./FA205-Lab-0.10.6.txt)

## In zwei Minuten starten

1. Oben auf **HTML-Datei öffnen** klicken und die Datei über **Download raw file** speichern.
2. **FA205-Lab-Public-0.10.6.html** in einem aktuellen Desktop-Browser öffnen. Konto und Server sind nicht erforderlich.
3. Im **Lernzentrum** eine Aufgabe auswählen oder unter **Freies Programmieren** den Code unten einsetzen und **Starten** wählen. Die Sprache lässt sich oben rechts wechseln.

![Der C-Editor und die beiden leuchtenden LEDs X7 und X0 im Simulator](./FA205-de.png)

### Erster Versuch

```c
#include "controller.h"

int main(void)
{
    byte_init(PORTx, OUT);
    byte_write(PORTx, 0x81);
    return 0;
}
```

Bei `0x81` leuchten X7 und X0. Ersetze den Wert durch `0x18` und starte erneut. Jetzt leuchten die beiden mittleren LEDs X4 und X3. Achte auf das kleine **x** in `PORTx`.

## Was kann die Anwendung?

| Bereich | Möglichkeiten |
| --- | --- |
| Editor | Mehrere Dateien, Syntaxfarben, Vorschläge und Fehlermeldungen |
| Debugger | Einzelschritte, Haltepunkte, Variablen und Aufrufstapel |
| Simulator | LEDs, Taster, Siebensegmentanzeige, ADC, PWM, LCD und RS232 |
| Struktogramme | Aus C-Code erzeugen, drucken und als SVG speichern |
| Lernzentrum | 60 Übungen in zwölf Kapiteln, Tests, Hinweise und eigene Entwürfe |

Die Lauflichtaufgaben stehen in Kapitel 7. Vier weitere Varianten aus dem früheren Übungsmodus sind als [optionale JSON-Dateien](./extras/de/) verfügbar. Zum Hinzufügen im Lernzentrum **Aufgabe importieren** wählen.

Über **Aufgabe importieren** lässt sich [ein weiteres Beispiel zum ADC](./src/ADC-Fenster.json) laden. Das [Aufgabenformat](./src/Aufgaben-Prompt.txt) beschreibt die unterstützten Prüfungen.

## Unterrichtsmodus

In **Einstellungen → Unterrichtsmodus** kannst du die verkürzte Schreibweise aus dem Unterricht verwenden. Einzelne Aufrufe von `byte_init`, `byte_write`, `bit_init` und `bit_write` vor der Definition von `main` werden in ihrer Reihenfolge am Anfang der Funktion ausgeführt. Die Option ist standardmäßig aus. Beim Export bleibt der Text unverändert. Für einen C-Compiler die Aufrufe in den Funktionskörper verschieben.

## Eigene Daten und Unterrichtsmaterial

Entwürfe können im lokalen Browserspeicher liegen. Vor einem Update oder Rechnerwechsel das Projekt als `.fa205` sichern und in der neuen Version wieder öffnen. Projektdateien können Lösungen und den persönlichen Lernstand enthalten.

Die Ausgabe **0.10.6 Public** enthält keine Broschüre, Scans oder Schulaufgabenblätter. Seitenangaben beziehen sich auf *Technische Richtlinien FA 205*, Ausgabe vom 04.03.2016. Eine eigene PDF-Datei kann lokal im Reiter **Richtlinien** geöffnet werden. Passende Ausschnitte werden direkt aus der lokalen Datei für die Aufgaben angezeigt. Die Volltextsuche zeigt Treffer mit Seitenzahl und markiert die passende Zeile. Auf einem eigenen Gerät kann die PDF-Datei mit „Im Browser speichern“ lokal hinterlegt werden. Auf gemeinsam genutzten Rechnern wird die Nutzung ohne Speichern empfohlen. Die PDF-Datei wird nicht in Projekte exportiert. Es werden unverschlüsselte PDFs mit bis zu 100 Seiten und 25 MB unterstützt. Die Suche erfordert einen Textlayer.

Für die lokale Anzeige ist [PDF.js](https://github.com/mozilla/pdf.js) 5.6.205 der Mozilla Foundation eingebunden. Die unveränderten Module und die [Apache-2.0-Lizenz](./vendor/pdfjs/LICENSE) liegen unter `vendor/pdfjs` und sind in der HTML-Datei enthalten.

## Grenzen

Der Lerninterpreter unterstützt einen Teil von C und bildet ausgewählte Bibliotheksfunktionen vereinfacht nach. Er erzeugt keine Firmware. Automatische Tests prüfen ausgewählte Fälle. Es gibt keine Garantie für eine vollständige Fehlererkennung oder das Verhalten realer Geräte.

FA205 Lab wurde mit KI-Unterstützung entwickelt. Die Übungen sind eigenständig erstelltes Lernmaterial. Das Projekt ist unabhängig von Schulen, Prüfungsstellen und Herausgebern der Richtlinien.

## Entwicklung

Für die Nutzung genügt die HTML-Datei. Für den Build wird Node.js benötigt. Getestet mit Node.js 24, ohne zusätzliche npm-Pakete.

```sh
cd src
node build.cjs
node tests.cjs
node editor-tests.cjs
node language-tests.cjs
node integration-tests.cjs
node course-tests.cjs
node release-tests.cjs
node school-tests.cjs
```

Der Build erzeugt `FA205-Lab-Public-0.10.6.html` im Hauptverzeichnis. Die automatisierten UI-Tests arbeiten mit einem vereinfachten DOM.

## Fehler melden

Bitte in einem [neuen Issue](https://github.com/lalalapsha/FA205-Lab/issues/new) nach dieser [Vorlage](./FEHLER-MELDEN.md) die Version, den Browser, die Schritte zum Nachstellen, die genaue Meldung und möglichst ein kleines selbst geschriebenes Codebeispiel angeben. Persönliche Daten, Klassenarbeiten, fremde Unterlagen und vollständige Projektdateien bitte weglassen.
