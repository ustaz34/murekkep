<p align="right"><a href="../defter.md">Türkçe (the original)</a></p>

# Defter

Defter ("notebook") is the operating system of Mürekkep: its screen is a sheet of paper and its apps are the
pages of that paper. All of its source is in [`kaynak/`](../../kaynak) and is compiled again, inside the machine,
at every start. Every job of the system can be called directly from every program written on top of it; there is
no other layer in between.

The names are Turkish, like everything on the sheet; the tables below say what they mean.

## An app

```
# Selam: dokunulan yere bir nokta koyar.    # puts a dot wherever you touch

iş selam()
    sayfa("Selam")                      # clears the page, writes the title
    yaz "Bir yere dokun."               # "Touch somewhere."
    döngü kare()                        # every turn shows the screen and collects events
        eğer Tutuyor: daire(Px, Py, 3)  # if a finger is down: a disc
```

An app is a **job** (`iş`, a function). `kare()` ("frame") waits for the next frame and returns 0 if the reader
wants to leave the page (the escape key, or "İçindekiler" at the top left); then the job ends and all the memory
it took is given back. An app does not have to close anything.

## Trying it

```bash
node araclar/dene.mjs -u selam kaynak/selam.kalem "bekle 2; dokun 100 200; çek /tmp/a.png 2"
```

This compiles the system, runs the machine without a screen and plays the scenario; `çek` writes the screen to a
PNG file, `ölç 60` measures the instructions per frame (`--profil` also tells which job takes how much). All
options are described at the top of the file. **Budget:** for a smooth 60 frames per second at most 1.5 million
instructions per frame; 3 million in heavy three-dimensional scenes.

## Core (`cekirdek.kalem`)

| | |
|---|---|
| `yer(boy)` | `boy` bytes of zeroed memory (given back by itself when the app ends; 3 MB in total) |
| `küçüğü(a, b)` `büyüğü(a, b)` `arada(x, alt, üst)` `mutlak(x)` | minimum, maximum, clamp, absolute value |
| `uzunluk(m)` `aynı(a, b)` `metin_kopyala(hedef, m)` `sayıya(m)` | length, equality, copy, text to number; texts end in 0 |
| `EN` 360 · `BOY` 512 · `ENİNE` 48 · `EKRAN` · `EKRAN_BOYU` 24576 | width, height, bytes per row, address and size of the screen |
| `ARKA` | an empty place the size of the screen (for keeping a copy, for blending two pictures) |
| `TAMPONLAR` | 16 KB for small temporary texts; put nothing lasting there |

## Numbers (`sayilar.kalem`)

Fractions are 16.16 fixed-point (`1.0` = 65536), multiplied with `*.` and divided with `/.`. A full turn is 4096
units. `sin(a)` and `kos(a)` give fractions: `radius *. sin(a)` is an integer. In a fast loop `Sinüs[a & 4095]` can
be read directly.

| | |
|---|---|
| `rastgele(n)` | random, 0 … n−1 (its seed is `Tohum`) |
| `karekök(n)` | integer square root; for a distance `karekök(x*x + y*y)` |
| `açı(dx, dy)` | the angle of a direction, 0 … 4095 |
| `kesir_böl(a, b)` | what `a /. b` calls |
| `üs2(x)` (ses.kalem) | 2ˣ, both 16.16 |

## Drawing (`cizim.kalem`)

The screen has one bit per dot; grey is a pattern of dots. `ton(t)`: from 0 (paper) to 64 (solid ink). `Kip`, the
mode: `ÖRTER` (cover, the usual one), `EKLER` (add ink), `SİLER` (erase), `TERS` (invert). Everything is drawn on
`Hedef`, the target (usually `EKRAN`).

| | |
|---|---|
| `yatay(x0, x1, y)` | horizontal run, x1 excluded; the fastest way to paint |
| `kutu(x, y, g, b)` `çerçeve(x, y, g, b)` | box, filled / outline only |
| `nokta(x, y)` `çizgi(x0, y0, x1, y1)` | dot, line |
| `daire(x, y, r)` `elips(x, y, rx, ry)` `çember(x, y, r)` | disc, ellipse, circle (outline) |
| `çokgen(p, n)` | polygon of any shape; `p`: n pairs of words (x, y) |
| `damga(resim, enine, x, y, g, b)` | stamps a 1-bit picture (`enine`: bytes per row, a multiple of 4) |
| `sil()` `ters_çevir(x, y, g, b)` | clear the page, invert a box |

For fast work write straight into the row: `p = EKRAN + y * ENİNE`; in the word `p[x >> 5]` the lowest bit is the
leftmost dot. After `ton(t)`, `Desen[y & 7]` is the pattern of that row.

## Text (`yazi.kalem`)

`yazı(hurufat, stil)` chooses typeface and style: `Defter` (proportional, 16 dots per line) or `Daktilo` ("typewriter",
every letter 6 dots wide, 12 dots per line); the style is 0 or any of `KALIN | EĞİK | ÇİZGİLİ | BEYAZ` (bold, italic,
underlined, and paper-coloured for dark ground).

| | |
|---|---|
| `konum(x, y)` | where writing begins; `x` is also the left edge of the next lines |
| `yaz "… {sayı} … {m:metin}"` | writes from there and goes to the next line at the end, unless it ends with a comma |
| `X Y Sol Sağ Üst Alt Aralık` | the tip of the pen, the borders, the height of a line |
| `en(m)` `ortala(m, y)` `sağa_yasla(m, x, y)` | width of a text, centre it, align it right |
| `paragraf(m, x, y, g)` | justified; `*italic*`, `_bold_`, blank line; returns the y where it ended |
| `yaz_harf(h)` `yaz_metin(m)` `yaz_sayı(n)` | writes a letter, a text, a number from the tip of the pen on |
| `harf_bas(h, x, y)` | a single letter, without moving the pen |
| `tampona(t)` … `tampondan()` | what `yaz` writes in between goes to address `t`, not to the screen |

Formats: `{x:metin}` text, `{x:harf}` letter, `{x:kesir}` fixed-point, `{x:onaltılık}` hexadecimal, `{x:roma}` Roman.

## Calligraphy (`hat.kalem`)

The large titles are not pictures: `veri/hat/hat.txt` holds, for each letter, the path the pen takes, and `hat` walks
that path with a broad-edged pen. The thickness is not written in the letter; it comes from the angle of the nib.

| | |
|---|---|
| `hat(m, x, y, boy)` | writes a text; `y` is the baseline, `boy` the height of small letters in dots |
| `hat_yaz(m, x, y, boy, önce, süre)` | paints only what the pen writes between two moments: let `süre` grow in every frame and the writing flows from the pen; returns 1 when finished |
| `Hat_eni` `Kalem_x` `Kalem_y` | width of the last writing; where the nib is (1/256 dot) |

Letters are painted on `Hedef` with the current `Desen` and `Kip`. The letters with codes 1 … 8 are ornaments: an
underline for titles, a corner, a divider, a leaf, a drop, three dots, a tulip, a swallow.

## Page (`sayfa.kalem`)

| | |
|---|---|
| `sayfa(ad)` | a clean page with title and rule; the content begins at y = 26 |
| `kare()` | shows the screen and collects events; 0 if the reader wants to leave |
| `Px Py Tutuyor Dokundu Kalktı` | place of the finger; is it down, did it touch in this frame, did it leave |
| `Tuş` | the last key pressed in this frame (letter code; 1 left, 2 right, 3 up, 4 down, 5 run, 8 backspace, 10 enter, 27 escape) |
| `Basılı{t}` | is key `t` down at the moment |
| `harf_al()` | the next typed letter, or 0 (for text input) |
| `Denetim` | the letter pressed together with Ctrl (small letter), or 0 |
| `Zaman` `Geçen` | ms since the start; ms since the previous frame (at most 100) |
| `Eğim_x` `Eğim_y` | tilt of the device, in 1/10 degree |
| `düğme(m, x, y, g)` | draws a button 22 dots high; 1 if it was tapped, or chosen with tab and pressed with enter. Call it in every frame |
| `Seçili_düğme` | number of the button chosen with the tab key (1 …), or 0; `sayfa()` resets it |
| `üstünde(x, y, g, b)` | is the finger inside this box |
| `sor(m, tampon, n)` | asks the reader for a line of text; 0 if they give up |

When the reader presses the stop key, or a job calls itself without end, the machine jumps to the job `kesildi()`
("interrupted"): the stack is emptied, the reader is back on the contents page, the drawer and the system stay as
they were. An app that runs other programs inside itself (Kâtip does) can put a job into `Kesilince` to tidy up
first.

Measure movement with `Geçen`, not with the number of frames: devices show 60 frames per second, or 120.
Everything must be usable by **finger** and by **keyboard**; no place may be reachable with only one of them. Touch
targets are at least 24 × 24 dots.

## Sound (`ses.kalem`)

`nota(perde, süre, şiddet)` is the ready-made instrument: pitch in hundredths of a semitone (concert A is 6900),
duration in ms, loudness 0–100. To make your own sound put a job into `Çalan`: `Çalan = üret`. `üret(t, n)` writes n
samples between −32768 and 32767 into the words from `t` on; `kare()` calls it whenever more is needed. `sus()`
silences everything.

## Drawer (`dolap.kalem`)

Files are records with a name, a text and a length; there are no folders. `d = dosya("ad")` gives the row in the table
(or 0): `d[D_METİN]` is the address of the text (a 0 follows it), `d[D_BOY]` its length, `d[D_TÜR]` its kind.
`dosya_yaz(ad, metin, boy)` writes a file and keeps it for good (names have at most 23 letters), `dosya_sil(ad)`
deletes it; if the file came from the paper, its old state returns. Writing and deleting make earlier `D_METİN`
addresses invalid.

## One inside another

Apps are jobs too; one can call another.

| | |
|---|---|
| `düzenle(ad)` | opens a file in Kâtip, the editor |
| `çalıştır(metin, uzun)` | compiles a program on top of the running system, runs it, then puts everything back; returns the place of the mistake if it does not compile, otherwise −1 |
| `oku(ad)` | sets a file like a small book: `= Name` opens a chapter, `*italic*`, `_bold_`; lines that begin with four spaces are programs |

## House style

This source is printed on paper; space is scarce, and people will read it.

- Every file begins with a short comment saying what it is. Comments tell "why" and "with what idea", not "what", in
  short and correct Turkish. Not every line gets one.
- Names are real Turkish words (`yükseklik`, `Hamle_sırası`), never invented abbreviations, but they are kept short.
  Loop counters and locals that live for a few lines may be single letters.
- Lines have at most 100 letters. Indentation is 4 spaces.
- No two pieces of code do the same work; what the system has is not written again.
- Code is short: 1 KB of source takes roughly 250 bytes on paper. But being readable comes before being short: squeezing
  four statements into a line saves no space, compression has already dealt with that.
- Instead of a large table, write the code that computes it.
- Global names are shared by the whole system. Those of an app must not clash with other files; if you are not sure,
  begin them with a word from the name of the app (`Tahta`, `Tahta_sırası`).
