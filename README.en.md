# FA205 Lab

[Deutsch](./README.md) · **English** · [Русский](./README.ru.md)

![0.10.6 Public  Offline  DE · EN · RU](./FA205-badges.svg)

**Write C and see which LEDs light up.** FA205 Lab simulates a microcontroller board in your browser. Work through 60 exercises offline without a physical board.

[Open the HTML file](./FA205-Lab-Public-0.10.6.html) · [Features (DE/RU)](./FA205-Lab-Funktionen.txt) · [Changes in 0.10.6 (DE/RU)](./FA205-Lab-0.10.6.txt)

## Get started in two minutes

1. Follow **Open the HTML file** above and choose **Download raw file**.
2. Open **FA205-Lab-Public-0.10.6.html** in a recent desktop browser. No account or server is required. Select **Deutsch → English** in the top right.
3. Pick an exercise in **Learning center** or open **Free coding**, paste the example below and click **Run**.

![C editor alongside the simulator with LEDs X7 and X0 lit](./FA205-en.png)

### Your first experiment

```c
#include "controller.h"

int main(void)
{
    byte_init(PORTx, OUT);
    byte_write(PORTx, 0x81);
    return 0;
}
```

With `0x81`, X7 and X0 light up. Change the value to `0x18` and run again. The middle pair, X4 and X3, should now light up. Keep the **x** in `PORTx` lowercase.

## Features

| Tool | What you can do |
| --- | --- |
| Editor | Work across files with syntax highlighting, suggestions and diagnostics |
| Debugger | Step through code, set breakpoints and inspect variables and the call stack |
| Simulator | Test LEDs, buttons, a seven-segment display, ADC, PWM, LCD and RS232 |
| Structure charts | Generate Nassi–Shneiderman diagrams from C, print them or save them as SVG |
| Learning center | Explore 60 exercises across 12 chapters with tests, hints and drafts |

Chapter 7 covers running lights. Download [four extra exercises](./extras/en/) or the [ADC example in German](./src/ADC-Fenster.json) and select **Import exercise** in the learning center. The [exercise format guide](./src/Exercise-Prompt.txt) describes the available checks.

## Classroom mode

Enable **Settings → Classroom mode** to use classroom shorthand. The interpreter runs individual calls to `byte_init`, `byte_write`, `bit_init` and `bit_write` placed before the definition of `main` at the start of that function, in order. This option is off by default. Export preserves your source text. Move the calls inside the function before using a C compiler.

## Projects and reference material

Drafts may be stored in this browser. Before updating or switching computers, use **Save project** to download a `.fa205` file and reopen it in the new version. It may contain solutions and personal progress.

The public edition includes no classroom scans, worksheets or handbook. Page references follow *Technische Richtlinien FA 205* (4 March 2016). Select **Guidelines → Open PDF** to view relevant excerpts from your own copy. Search highlights matches and shows page numbers. Imported exercises and PDFs keep their original language.

Use an unencrypted PDF of up to 100 pages and 25 MB. Search requires a text layer. You can store the PDF in your browser on a personal device. Avoid saving it on shared computers. Project exports exclude the PDF.

The HTML file bundles Mozilla’s [PDF.js](https://github.com/mozilla/pdf.js) 5.6.205 for local viewing. The original modules and their [Apache 2.0 license](./vendor/pdfjs/LICENSE) are in `vendor/pdfjs`.

## Limitations

The teaching interpreter supports a subset of C and simplifies some library functions. It does not generate firmware. Tests cover selected cases and cannot guarantee correct behavior on real hardware.

FA205 Lab is an independent educational project developed with AI assistance. The exercises are original. The project is unaffiliated with schools, examination boards or the handbook publisher.

## Build and test

Only the HTML file is needed to run the simulator. To rebuild it from the repository root, use Node.js 24. No additional npm packages are required.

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

The build writes `FA205-Lab-Public-0.10.6.html` to the repository root. Automated UI tests use a simplified DOM. Translation files are in `src/` (de.json, en.json and ru.json).

## Report a bug

[Open an issue](https://github.com/lalalapsha/FA205-Lab/issues/new) with the version, browser, operating system, mode, exercise number if applicable, steps to reproduce, expected result and exact error. Include a small example you wrote. Leave out personal data, exams, third-party materials and full project files.
