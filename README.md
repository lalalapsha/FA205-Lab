# FA205 Lab

**C programmieren, Schaltungen simulieren und den eigenen Lösungsweg prüfen.**

FA205 Lab ist ein unabhängiges Lernprojekt für die Elektronikausbildung. Die Anwendung läuft offline in einer HTML-Datei. Oberfläche und Kurs sind auf Deutsch, Englisch und Russisch verfügbar.

[Anwendung im Repository](./FA205-Lab-Public-0.10.6.html) · [Funktionsübersicht](./FA205-Lab-Funktionen.txt) · [Änderungen in 0.10.6 Public](./FA205-Lab-0.10.6.txt)

## English quick start

Download **FA205-Lab-Public-0.10.6.html** and open it locally in a desktop browser. Click **Deutsch** in the top-right corner and select **English**. Open **Learning center** to try the 60 exercises. To search your own guidelines, choose **Guidelines → Open PDF**. Back up your work with **Save project** before updating. Imported exercises and PDF documents keep their original language.

The application uses a limited C interpreter for learning. It does not produce firmware. The translation files in `src/` are `de.json`, `en.json` and `ru.json`. Run the build and tests listed below with Node.js 24.

## In zwei Minuten starten

1. Oben auf **Anwendung im Repository** klicken und die Datei über **Download raw file** speichern. Alternativ die HTML-Datei aus dem aktuellen Release herunterladen.
2. **FA205-Lab-Public-0.10.6.html** lokal in einem aktuellen Desktop-Browser öffnen. Es werden weder Konto noch Server benötigt.
3. **Lernzentrum** öffnen und eine Aufgabe auswählen. Oder unter **Freies Programmieren** ein Beispiel laden und starten.

### Erster Versuch

Dieses Programm schaltet die beiden äußeren LEDs von PORTx ein. Was ändert sich bei `0x18`?

```c
#include "controller.h"

int main(void)
{
    byte_init(PORTx, OUT);
    byte_write(PORTx, 0x81);
    return 0;
}
```

Achte auf das kleine **x** in `PORTx`. Aufrufe wie `byte_init()` gehören in eine Funktion.

## Unterrichtsmodus

In **Einstellungen → Unterrichtsmodus** kannst du die verkürzte Schreibweise aus dem Unterricht verwenden. Einzelne Aufrufe von `byte_init`, `byte_write`, `bit_init` und `bit_write` vor der Definition von `main` werden in ihrer Reihenfolge am Anfang der Funktion ausgeführt. Die Option ist standardmäßig aus. Beim Export bleibt der Text unverändert. Für einen C-Compiler die Aufrufe in den Funktionskörper verschieben.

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

Bitte in einem Issue die Version, den Browser, die Schritte zum Nachstellen, die genaue Meldung und möglichst ein kleines selbst geschriebenes Codebeispiel angeben. Persönliche Daten, Klassenarbeiten, fremde Unterlagen und vollständige Projektdateien bitte weglassen.

