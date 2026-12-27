<p align="right"><a href="README.md">Türkçe</a></p>

# Mürekkep

**This sheet of paper is a computer.** Take a photo of it and it boots.

<img src="belgeler/resim/kagit.jpg" alt="An A4 sheet lying on a table. It says 'Bu kâğıt bir bilgisayardır' (this paper is a computer) above an engraving of a cuttlefish made of hundreds of thousands of dots.">

The single A4 sheet in the picture holds an entire computer: the machine, its programming language, the
compiler, the operating system, the typefaces, a stringed instrument, a flight game, a storyteller who reasons, a manual,
and the source code of all of it. Photograph it with a phone and the dots turn into memory, the memory
wakes up, compiles its own source, and a notebook opens in front of you.

The paper does not hold a link. It holds the computer. The QR code in the corner only opens the page
that takes the photo, and once that page has been loaded it works offline.

- **It prints itself.** The printing press inside rebuilds the computer from its own source and puts it
  back on paper. The new sheet is identical to the one you hold, dot for dot. If you changed something
  inside, the sheet that comes out is your version: a fork, on paper.
- **It survives being torn.** Any one of the four quarters can go missing.
- **The back is enough.** If this sheet were all you had left, the recipe on its back is what you need to
  rebuild the computer from nothing. The whole machine has 32 instructions.

**[Try it now](https://ustaz34.github.io/murekkep/?dil=en)** · **[Download and print the sheet](baski/murekkep.pdf)**

> So far this sheet has only been booted from simulated photos, and the picture above is one of them. The first
> real photo could be yours. [What has been tested, and what has not](#what-has-been-tested-and-what-has-not)

*Mürekkep* is Turkish for "ink". It also means "made of several parts". The language, the interface and
the source are in Turkish; there is a [glossary](#glossary) below.

<img src="belgeler/resim/murekkep.gif" width="360" alt="A drop of ink falls on paper, an engraving appears, the page turns, the table of contents opens.">

## Try it

1. Print [`baski/murekkep.pdf`](baski/murekkep.pdf) on A4 at **actual size** (100%, not “fit to page”),
   double-sided if you can. On US Letter paper, do choose “fit to page”.
2. Scan the QR code with your phone, tap **Read the paper**, and point the camera at the sheet. When all
   four parts are filled in, it boots.
3. No printer? Open the same PDF on a large screen and photograph that, or tap **Try without paper**. The
   same computer opens.

## What is inside

The screen is a sheet of paper. There are no windows and no icons: there is a cover, a table of contents,
chapters and footnotes, and you turn the page to get from one to the next. There is no colour either. Ink
is there or it is not.

| | | |
|---|---|---|
| ![](belgeler/resim/katip.png) **Kâtip**, the scribe<br>An editor, for your own programs and for the running system itself. | ![](belgeler/resim/hattat.png) **Hattat**, the calligrapher<br>Reed pen, brush, symmetry, and a hand that writes your words stroke by stroke. | ![](belgeler/resim/sazende.png) **Sazende**, the musician<br>A stringed instrument that knows its makams. It improvises, or you play. |
| ![](belgeler/resim/hezarfen.png) **Hezarfen**<br>The flight Evliya Çelebi wrote about: from the Galata Tower to Üsküdar, on wings. | ![](belgeler/resim/mangala.png) **Mangala**<br>The old board game: forty-eight stones, three opponents. | ![](belgeler/resim/meddah.png) **Meddah**, the storyteller<br>His mind is printed on the back. Turn the paper over and show it: he chats in Turkish, says why he thinks so, invents tales, makes verse. [No language model, no stored sentences.](veri/meddah/BENIOKU.md) |
| ![](belgeler/resim/matbaa.png) **Matbaa**, the press<br>Prints this computer, or one of your files, on paper. | ![](belgeler/resim/ornekler.png) **Örnekler**, examples<br>9 short programs. | ![](belgeler/resim/kilavuz.png) **Kılavuz**, the guide<br>A small book that teaches the language from the start. |

## How it fits on a sheet

There is almost no compiled code on the paper. There is a 496-byte seed, a small model that
the seed unpacks, a compiler that can compile itself, and everything else is **source code**, comments
included. The computer recompiles all 6,588 lines every time it boots.

| | bytes |
|---|---:|
| Source of the whole system, with comments | 293,829 |
| the same after a compressor written for this job | 64,827 |
| the compiler's machine code and word list, compressed | 3,410 |
| the model that unpacks the source, compressed | 1,171 |
| the seed that starts it all, as it is | 496 |
| **total on the paper** | **69,904** |
| what the paper can hold | 70,446 |

This is what happens when you take the photo:

1. The reader finds the corner marks, measures how the paper curls, and asks every dot position one
   question: ink or paper? The size of a dot carries no data, which is where the engraving comes from.
2. Reed–Solomon codes repair the stains, and the fourth leaf stands in for a lost one.
3. The bytes go into the machine's memory. The seed wakes up first and unpacks the model; you can watch the source text pour
   into memory on the screen.
4. The compiler compiles the whole system and jumps to it. A drop of ink falls on the cover.

<a href="https://ustaz34.github.io/murekkep/rontgen.html"><img src="belgeler/resim/rontgen.png" alt="The X-ray page: the sheet with a lens over it and the names of the source files on both sides; on the right, the source lines carried by the dots under the lens."></a>

Look at any dot you like: the [X-ray](https://ustaz34.github.io/murekkep/rontgen.html) page shows which letters of which line of
source the dot you touch is carrying. The whole road, with pictures:
[From paper to screen](belgeler/en/boot.md).

The details: [the machine](belgeler/en/machine.md) · [the language](belgeler/en/language.md) ·
[the paper format](belgeler/en/paper.md) · [the operating system](belgeler/en/system.md) ·
[the back of the sheet](belgeler/en/recipe.md)

## The computer that prints itself

When you tap “Bu bilgisayarı bas” (print this computer), the machine does not copy the sheet it came from.
It has its compiler compile itself, compresses its sources again, computes the repair codes, and draws the
engraving from scratch. The [generation test](testler/kusak.test.mjs) checks this on every change: it boots a
machine, lets it print its sheet, photographs the sheet, and boots a new machine from the photo. If the
second generation is not byte for byte the first, the test fails.

Then try this: open the file `içindekiler` in Kâtip, change a word, rebuild the system, and print. The
computer that boots from the new sheet has your word in it.

## The sheet on your wall does not go stale

A sheet you have printed and framed never changes; its corner says which edition it is. Later updates come the
way old Ottoman books were continued, as a **zeyil**, a supplement: a small leaf that carries only the files that
changed. Read the sheet first, then choose “Bir yaprak oku” in Matbaa and show it the supplement. The computer
takes the changed files, recompiles itself, and from then on starts in its new form on that phone. No server and
no internet: paper updates paper. Delete the file `zeyil` in Kâtip and the original comes back. When the site reads
an older edition it asks which one to open, the one on paper or the new one.

## The language

It is called Kalem, “pen”. Its keywords are Turkish, its compiler is written in it, and that compiler is on
the paper.

```
# Çınar: a plane tree. Every branch splits in two.
iş dal(x, y, yön, boy)                  # iş: function   dal: branch
    eğer boy < 4: dön                   # eğer: if       dön: return
    u = x + boy *. sin(yön)
    v = y - boy *. kos(yön)
    çizgi(x, y, u, v)                   # line
    dal(u, v, yön - 300, boy * 3 / 4)
    dal(u, v, yön + 250, boy * 4 / 5)

dal(180, 480, 0, 90)
```

## The same machine in 18 languages

To show that the recipe is enough, the machine was written 18 separate times, in 18 languages, and all
of them pass the same [conformance suite](testler/uyum). One is written in Kalem itself: Mürekkep running inside
Mürekkep. They are compared in [`makine/`](makine/BENIOKU.md).

## What has been tested, and what has not

`npm test` runs these:

- A quarter of the sheet that the printing press made is thrown away, and a new computer is booted from a simulated
  photo of the rest. If something was changed inside, its grandchild has the change too.
- The two compilers (the one in JavaScript and the one on the paper) turn the whole system into the same code, byte
  for byte. They are also compared on a few hundred random and broken programs; before release that was three
  thousand, and they never disagreed.
- The versions of the machine whose languages are installed finish the same 296 programs with the same result
  (the run on GitHub does not have all of them). Bash, which is very slow, runs a selection of them (all with `HEPSI=1`).
- The reader page is opened in Chromium with one photo, with several photos and with a fake camera.

There are also simulated photos: a program lays the sheet on a table, lights it, and takes the whole page
once with an ordinary 12-megapixel phone. In the last run the computer booted from 14 of 15 carefully taken
photos, and from only one of 15 that were tilted, harshly lit, curled or stained. A bad shot is not wasted: the reader
collects photos, and asks for the leaf it could not read again, from closer up. The same photos can be made
again with [`testler/foto/`](testler/foto/).

Not done yet:

- The sheet has not been through a real printer and a real phone camera. The picture at the top and the
  robustness figures come from a [photo simulator](testler/foto/). You may well be the first. Please tell us
  [if it booted](../../issues/new?template=acildi.yml) and [if it did not](../../issues/new?template=acilmadi.yml).
- The music was measured, not tuned by ear.
- Safari on iPhone was not tested.

## Relatives

None of the parts is new. We have not found another project that puts them all on one sheet (December 2026); if
you know of one, [tell us](../../issues) and we will link it.

- The closest earlier idea is [The Cuneiform Tablets of 2015](https://tinlizzie.org/VPRIPapers/tr2015004_cuneiform.pdf)
  by Long Tien Nguyen and Alan Kay: leave the future a one-page description of a simple machine, and a program
  for it.
- [Uxn](https://wiki.xxiivv.com/site/uxn.html) is another small machine with 32 instructions, and
  [webuxn](https://github.com/aduros/webuxn) fits its programs into QR codes.
- [Optar](http://ronja.twibright.com/optar/) and [PaperBack](https://ollydbg.de/Paperbak/) printed hundreds of
  kilobytes on a page years ago, and read them back with a scanner.
- [stage0](https://github.com/oriansj/stage0), [Collapse OS](http://collapseos.org/) and
  [Dusk OS](http://duskos.org/) grow whole systems from tiny seeds.
- Al-Jazari finished the book describing his machines in 1206. In 1976, P. N. Haward followed it and rebuilt the
  water clock. It worked. That is why the mask on the paper starts from the number 1206.

The rest, with sources, is in [belgeler/kaynakca.md](belgeler/kaynakca.md) (in Turkish). Kalem has nothing to do
with other languages of the same name.

## Glossary

| | |
|---|---|
| **mürekkep** | ink; also “composed of several parts” |
| **kâğıt**, **yaprak** | paper, leaf (one quarter of the sheet) |
| **kalem** | pen: the programming language |
| **defter** | notebook: the operating system |
| **makine** | the virtual machine |
| **tohum** | seed: the first program that wakes up |
| **matbaa** | printing press |
| **tarif** | recipe |
| `iş` `dön` | function, return |
| `eğer` `yoksa` | if, else |
| `döngü` `çık` `geç` | loop, break, continue |
| `ve` `veya` `değil` | and, or, not |
| `sabit` `yaz` | constant, print |

## Find your way around

| | |
|---|---|
| [`kaynak/`](kaynak) | everything that is printed on the paper, in Kalem |
| [`okuyucu/`](okuyucu) | the page that takes the photo and boots the computer |
| [`js/`](js) | the first compiler, the machine in JavaScript, the code that writes and reads leaves |
| [`makine/`](makine) | the machine in the other languages |
| [`belgeler/en/`](belgeler/en) | the documents in English |
| [`veri/`](veri) | the workbenches: letters, calligraphy, engraving, instrument, Istanbul, and Meddah's mind |
| [`testler/`](testler) | the tests and the photo simulator |

Node 22 is all you need, there is nothing to install: [contributing](belgeler/en/contributing.md).

## License

MIT, and that includes the sheet: print it, hang it, fold it, give it away.
