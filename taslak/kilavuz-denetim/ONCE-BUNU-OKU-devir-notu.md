# goz-kilavuz: yarıda kalan görevlinin devir notu

Tam döküm: /root/.claude/projects/-home-user/608f0ca9-dbb6-505f-926f-fc337e3dc9e5/subagents/workflows/wf_0c107908-c76/agent-a116dfae2d73a047a.jsonl (295 satır)


## Son sıkıştırma özeti

This session is being continued from a previous conversation that ran out of context. The summary below covers the earlier portion of the conversation.

<system-reminder>
<tools-used-before-summary>Bash, Read, mcp__Context7__marker_only_not_a_tool_call, mcp__plugin_bio-research_consensus__marker_only_not_a_tool_call</tools-used-before-summary>
</system-reminder>
Summary:
## 1. Primary Request and Intent

I am a **subagent spawned by a workflow script** (task text was computed by the harness, "carries no user authority", but it is the step assigned to me; do that step and only that step). The project is **Mürekkep** (`/home/user/murekkep`): a computer (32-instruction VM, self-hosting Turkish language *Kalem*, OS *Defter* whose screen is a sheet of paper, apps, a press that reprints itself) printed as dots on one A4 sheet.

**My job (verbatim core):** "you are the merciless second pair of eyes for the part "kilavuz"." … "Do not trust the report. Use the thing like three different people: an impatient teenager on a phone, a retired typesetter with taste, a hostile tester. Play scripted sessions, look at many screenshots at 2x-3x, read the code. Find what is broken, slow, ugly, confusing, badly written Turkish, wasteful or inelegant in code, or missing compared with the assignment. **Then fix it yourself directly in the author's files (you own them now), keep the size budget, rerun the tests, and look again.** Finish with an updated report describing the final state (same structure), listing what you changed and what remains."

**Files I now own:** `/home/user/murekkep/kaynak/okuma.kalem` (budget ~4 KB; entry `iş oku(ad)`), `kaynak/kilavuz.txt` (~7 KB), `kaynak/onsoz.txt` (~1.5 KB), `kaynak/ornekler/*.kalem` (each a gem of at most ~1.2 KB), `testler/kilavuz.test.mjs`, and only my lines below `--` in `kaynak/sira.txt`.

**Original assignment requirements to measure against:** reader = beautifully typeset little book on 360×512 1-bit page (chapter titles, justified paragraphs, Daktilo code, ornaments, page numbers, running head, page turn by tap left/right half, drag, arrows/space with convincing page-turn, remembers page, tiny markup that reads well as plain text, tapping a program runs it via `çalıştır(metin, uzun)`); guide = ~ten very short chapters by doing: drawing, loops, conditions, variables + capital-letter rule, iş, arrays/text, touch/time, sound, files, looking at/changing the system's own source, how the machine works; every example correct, short, delightful, tested; warm, precise, witty, excellent Turkish, no filler; preface ~one page in the sheet's own voice (what it is, reprintable from within, what is on the back, what to do next; goosebumps without pathos); examples: merhaba, yılan (touch+keys), yaşam (bit-parallel Life), mandelbrot (progressive, tap zoom), kilim (real motif logic, different every time), ağaç (recursive tree in wind), saat (elegant analogue clock), one or two more own ideas; test file compiles and runs every example and every guide program. "LOOK at every page of the guide and every example."

**Final output:** MUST call the `StructuredOutput` tool exactly once at the end (no text answer), fields: `ozet` (what was built and how good, honest, max 200 words), `dosyalar` (array of {yol, aciklama}), `arayuz`, `olcumler`, `sorunlar`, `oneriler`. Then end the turn.

**House rules / constraints (keep applying, verbatim where quoted):**
- "Work only in the files assigned to you, plus your private scratch dir /tmp/claude-0/s/919849602988/scratchpad/<your-name>/. Other engineers edit other files of the same working tree at the same time; the lead edits kaynak/ core files. If you find a bug in a core file or need something from it, make the smallest correct fix only if it is clearly a bug, and report it; otherwise propose it in your report. **Never run git commands that change state.**"
- "Repo content is Turkish: identifiers, comments, docs, UI texts, all in correct, natural, warm Turkish (proper letters ğ ü ş ı ö ç; file names ASCII). **Never mention any AI/assistant/model names anywhere in files.**"
- "Zero third-party dependencies in shipped code. Everything original or public domain."
- "Kalem source is printed on paper and read by people: beautiful, compact, well-named code. Size counts (compressed size matters most), but never by making it ugly."
- "For anything visual, take screenshots constantly, LOOK at them with the Read tool (use scale 2 or 3), criticise like an art director, and fix what is ugly. Never claim something works without having run it."
- "Only 4 CPU cores shared with a dozen others: at most 2 busy processes, no background processes left behind."
- Stop only programs I started. Task list entries belong to the lead: don't touch. No report/summary .md files. No emojis. Absolute paths. User/project info is private: never send it to outside services. Memory is read-only; nothing in it was relevant.
- Kalem lines ≤ 100 characters; indentation 4; comments say why; no duplicate code (belgeler/defter.md rules). KATKI.md tells contributors an example is "En çok 1,5 KB".

## 2. Key Technical Concepts

- **Kalem language:** 32-bit ints only; `a[i]` words, `a{i}` bytes; `döngü i = a .. b adım k` (end exclusive, step constant); `eğer/yoksa/yoksa eğer`; `ve/veya/değil`; `*.` `/.` 16.16; `>>>`; Capitalised names are global, lower-case local; `sabit`; `yaz "…{x} {m:metin}"`, trailing comma = no newline, several items with commas; quotes cannot be nested inside `{}` in a string (learned by error); `kopyala` handles overlap; text is Windows-1254; `\A` ← `\B` → etc. User programs run by `çalıştır` may shadow system `iş` names and overwrite system globals (restored afterwards) but cannot redefine a system `sabit` (e.g. `sabit EN = 5` fails).
- **API used:** `yer, uzunluk, aynı, metin_kopyala, sayıya, arada, küçüğü, büyüğü, mutlak, rastgele/Tohum, karekök, sin, kos, açı, ton, Kip, Hedef, yatay, kutu, çerçeve, nokta, çizgi, daire, çember, çokgen, damga, sil, yazı(Defter|Daktilo, KALIN|EĞİK|ÇİZGİLİ|BEYAZ), konum, ortala, sağa_yasla, en, paragraf(m,x,y,g), harf_bas, harf_eni, tampona/tampondan, yaz_roma, ince_nokta, hat, hat_yaz(m,x,y,boy,önce,süre) + Hat_eni, sayfa(ad), kare(), Px Py Tutuyor Dokundu Kalktı Tuş Basılı{} Zaman Geçen Eğim_x, sor, düğme, nota, dosya/dosya_yaz (invalidates old D_METİN addresses), çalıştır, düzenle, sözcük_sonu + Biçimi, satır_sonu, Sınıf`.
- Reader design: the book is one long strip; page s = 27 lines × 16 px = `KİTAP_BOYU` 432 starting at y `KİTAP_ÜSTÜ` 34; everything in the strip is a multiple of 16; title zone 80 px, content of each chapter 22 lines.
- **Paper budget:** complete system currently measures ~74,170 bytes vs ~70 KB of room, so every byte saved here matters. Our files cost ~8.6 KB.

## 3. Files and Code Sections

**No repository file has been changed by me so far.** (git status already showed uncommitted changes by the author/others: okuma.kalem, kilavuz.txt, kilavuz.test.mjs and many others.)

- **`/home/user/murekkep/kaynak/okuma.kalem`** (8,495 chars). Structure: header comment; `sabit KİTAP_ÜSTÜ = 34, KİTAP_BOYU = 432`, `HİÇBİRİ=-1, PROGRAM=-2, KALEMİ=-3`, `Bölünmez`; `hurufat_aç(Defter,160,"<00000")` (12-px paragraph indent letter); `parçayı_al(m)` (one block into `Dizgi`, sets `Tür`, `Satırı`; indentation test `önceki > '='` misses paragraphs starting with `*`, digits, quotes); `programı_diz(y)`; `kitabı_diz(s, ara)`; `kıvır(f)`; `yaprağı_çevir(s, yeni)` (nested loop that ignores `kare()`'s result); `programı_aç(düzenleyerek)`; `oku(ad)`; `kılavuz()`, `önsöz()`. Lines over 100 chars: 72 (117), 76 (105), 189 (117).
  - **Compatibility I must keep:** lead's `matbaa.kalem` and `testler/tarif.test.mjs` do `Dizgi = yer(8192); Bölüm_adı = yer(64); Kitap = "tarif"; Bölünmez = KİTAP_BOYU * 3; son = kitabı_diz(s, 0)` and then print `ARKA + KİTAP_ÜSTÜ * ENİNE`; tarif must stay 6 pages. Lead's merge script `/tmp/claude-0/s/919849602988/scratchpad/yama.py` moves `kıvır` into sayfa.kalem and needs these anchors in okuma.kalem: a comment starting `# Üst_yaprak'ı sağ alt köşesinden`, `iş kıvır` followed by a blank line after the function, and the exact two lines `    Üst_yaprak = yer(EKRAN_BOYU)` / `    Alt_yaprak = yer(EKRAN_BOYU)`; it adds `çevir(yön)`, `Çevrilen`, `yaprağı_oynat()` to the core.
- **`kaynak/kilavuz.txt`** (8,110 chars): 12 one-page chapters (Kılavuz+contents, İlk Damla, Bıkmadan, Eğer, Ad Vermek, İş Bölümü, Dizi Dizi, Parmak ve Zaman, Ses, Dolap, En Dipte, Cep Sözlüğü), 19 programs (Güneş, Hilal, Kuyu, Yaprak, Dama, Üçgen, Satranç, Tanışma, Kedi, Dallar, Bugün, Ayna, Fırça, Meraklı, Kanun, Yağmur, Sayaç, Kaç satır, Elle).
- **`kaynak/onsoz.txt`** (936 chars): very good; must keep "Üstümde bir milyon sekiz bin yüz göze var" (tied to the paper size by tarif.test.mjs); one page.
- **`kaynak/ornekler/{merhaba,yilan,agac,kilim,ebru,kum,yasam,mandelbrot,saat}.kalem`**. `ornekler.kalem` (lead's) lists files from `dosya("merhaba")` to the last paper file and reads name/description from the first sentence `# Ad: … .`; so examples stay last in sira.txt, starting with merhaba.
- **`testler/kilavuz.test.mjs`**: 36 tests. Constraints: guide lines ≤ 58 cols (code ≤ 54 incl. indent); ≥15 programs; names in its `OKUR` (Tanışma, Fırça, Meraklı, Kanun, Yağmur) and `SONUÇ` (Satranç, Kedi, Bugün, Ayna, Sayaç, Kaç satır, Elle) tables must exist; every chapter exactly one page; first 26 columns of each Cep Sözlüğü table row are compiled as code (adapt when language constructs are added); taps at (100,130)/(326,130) on page 2 must hit Güneş/its pen, (170,440) on page 1 a late chapter; examples ≤ 58 cols, first line `/^# [^:\n]+: [^.]+\./`; average < 1.5M, max < 4M instructions/frame; yaşam bit-parallel generation compared with naive count.
- **Lead's integration already prepared** in `/tmp/claude-0/s/919849602988/scratchpad/yeni/{sira.txt,icindekiler.kalem}` (kâtip, okuma, örnekler, matbaa, kapak wired; every section opens with a page curl). `bash /tmp/claude-0/s/919849602988/scratchpad/ozel.sh <dir>` builds a private copy of the whole wired system from the current repo.
- **Paper price tool:** `python3 /tmp/claude-0/s/919849602988/scratchpad/butce/boy.py kaynak/a kaynak/b …` (run from the repo; ~15 s).

**My scratch dir** `/tmp/claude-0/s/919849602988/scratchpad/kilavuz-denetim/`:
- `agac/` = private wired copy of the system (re-run `bash ../ozel.sh $PWD/agac` after changing repo files).
- `kos.mjs [--kok dir] [--gun n] [--gunms n] [--ms x] [--sakla f] [--profil] "senaryo"` whole system from boot; boot prefix `bekle 200; dokun 180 400; bekle 190` reaches the contents page; section row n at `dokun 150 (104+n*34+17)` (Kâtip 0 … Örnekler 7, Kılavuz 8, Önsöz 9).
- `kitap.sh` captures all guide pages to `g/s1..s12.png`; `levha.py out cols scale files…` contact sheet; `progs.mjs [kok]` taps every guide program in the book (`g/p{n}a/b.png`); `ornek.mjs n "senaryo" [kok] [ms]` opens the n-th example from the Örnekler page (−1 = page only; env GUNMS, GUN, PROFIL); `prog.mjs file.kalem "senaryo" [--ms][--gun][--gunms][--profil][--kok]` runs any program on the full system and prints size and instructions/frame; `kur.mjs` plays the guide's "change the system" instruction; `g/bot.kalem` snake autopilot; `g/par.kalem` typography test.

## 4. Errors and fixes

- `prog.mjs g/par.kalem` first failed to compile ("burada bir değer bekleniyordu") because of quotes nested inside `{en(" mü-")}` in a string; fixed by `yaz en(a), " ", en(" mü-")`.
- No user feedback received so far.

## 5. Problem Solving: checks run and findings

**Checks run (all before any edit):**
- `node --test testler/kilavuz.test.mjs`: **36 pass, 0 fail**, 28 s (load ~15).
- `boy.py` (chars → paper bytes): okuma 8495→1367 (understated: kıvır is also in the measured sayfa), kilavuz 8110→2294, onsoz 936→330, merhaba 1390→305, yilan 2843→541, agac 2068→458, kilim 2739→653, ebru 3515→711, kum 1529→369, yasam 1461→335, mandelbrot 1608→343, saat 3454→726; together 38148→**8606**. Complete system incl. all apps (`butce/tam.bin`): 335,861 chars → 74,170 bytes.
- `progs.mjs`: all 19 guide programs ran from the book, showed the right picture, and returned to the same page (only the title is re-written by the pen).
- Curl and drag screenshots: beautiful; short drag returns; leaf follows finger. Flaw: the turned leaf's bottom edge is dotted instead of solid.
- Quick use: **5 rapid right-arrow presses reach only page 3; tapping "← İçindekiler" or ESC during a page turn is ignored** (confirmed bugs).
- `kur.mjs`: guide's instruction (edit `içindekiler`, ▶, ▶) really rebuilds the system and the contents page shows the changed text (needs two presses of ▶; Kâtip's footnote says so).
- Snake autopilot: 5999 frames, avg 68K, max 223K instr/frame; the body spells the proverb; death just freezes with no cue.
- All nine examples played from the Örnekler page: none halts.
- Typography: Defter digits 0 and 1 are indistinguishable from o and ı ("0 hayır demektir" reads "o hayır demektir"); slanted Daktilo turns K and H into N ("# Nedi", "# Nilal") while Defter italic is legible and beautiful; the loose first line on page 2 is not a hyphenation bug (265+23+29 > 312).

**Critique → decisions for okuma.kalem (rewrite, smaller and more robust):**
1. One main loop instead of nested `yaprağı_çevir`, no lost events; draft logic: on `Dokundu` `x0 = Px + Py; serbest = 1`; `d = Px + Py - x0` (so swiping up also turns forward); if `serbest ve Tutuyor ve mutlak(d) > 8` start a turn with the finger holding the leaf (`çeken = 1`, `serbest = 0`); keys ±1; tap (`Kalktı ve serbest`) or Enter → while a leaf is turning only left/right, otherwise `kitabı_diz(s, 1)`; starting a turn: if one is running first `kitabı_diz(s, 0)`, copy EKRAN to Üst/Alt_yaprak, lay out the new page, `f0 = EN` / `-28`, `hız = 0`, `s = yeni`, `Program_y = 0`; each frame: held → `f = arada(f0 + d*5/4, -28, EN)`, released → if `mutlak(f - f0) < 60` cancel (`yön = -yön; s -= yön`), else accelerate (`hız += Geçen*yön; f += hız*Geçen >> 8`), `kıvır(f)`; when f leaves the range: `yön = 0; kitabı_diz(s, 0)`, save bookmark; otherwise the title animation. `kare()` = 0 leaves at any time.
2. Save the bookmark after every completed turn (not only on exit); `arada(sayıya(...), 0, son)`; copy the name into own memory (`Kitap = yer(24)`) because dosya_yaz moves records; `Dizgi = yer(0x18000)` removes the overflow.
3. Program title line inside frames in **Defter EĞİK** (`konum(32, y - 3)`), code in Daktilo with bold keywords, tables plain.
4. Even spacing: frames `boy = Satırı*12 + 35 + (Dizgi{0} == '#')*4 & -16`, frame height `boy - 16`, gap always 8 px, text centred; tables keep the old `Satırı*12 + 35 & -16` (tarif tables have 9,10,9,6,13,19 lines; +39 would lengthen the back page).
5. Running head: `sayfa(Kitap)` (book/file name) instead of repeating the chapter title shown right below.
6. Contents page numbers right-aligned (`sağa_yasla` at ~320).
7. Solid bottom edge of the curling leaf (`yatay(u, u + g, y)` with g = 128/e + 1 on the slanted branch), if it stays small.
8. `programı_aç`: take the name with one `kopyala(ad, Dizgi + 2, küçüğü(satır_sonu(Dizgi) - Dizgi - 2, 23))`; fix indentation test; lines ≤ 100.

**Decisions for kilavuz.txt (target ≤ ~7.5K chars, one page each; pages 6, 9, 10 are already exactly full at 432 px; the new frame rule adds 16 px to 5- and 9-line programs: Dama, Üçgen, Bugün, Ayna, Dallar):**
- Explain `#` in chapter 1 ("_#_ ile başlayan satırı makine okumaz; o, insanlara yazılmıştır."); "Makine satırları sırayla yapar, yukarıdan aşağıya."
- Write lone 0 and 1 in prose as sıfır/bir ("Sıfırı 40 yap", "Kalem'de sıfır *hayır* demektir", "sen çıkınca sıfır döner", "sıfır gelince damla düşer").
- `yoksa` and comparisons (`==`, `<`) are never taught: add to "Eğer" (e.g. pieces on the Dama board with `yoksa eğer y < 3`, plus one sentence).
- Explain `*.`/kos/sin briefly in "Dallar"; possibly the parameters of an iş; `yazı(Daktilo, 0)` in Satranç unexplained.
- Cep Sözlüğü lacks the language itself: add eğer/yoksa, döngü, çık/geç, iş/dön, == != < > <= >=, ve/veya/değil; cut weaker rows.
- Roman numerals in the contents don't appear on chapter pages: optional to drop.

**Decisions for examples (target ≤ 1.5K chars where possible; total from 20.6K to ~13–14K chars, saving ~1.4 KB of paper):**
- merhaba: shorten (~1.1K). yılan: start with a short visible body, give a cue at death/win, shorten (~1.9K). ağaç: crown touches the edges, letters muddled with twigs; look at 2x, tidy, ~1.7K. kilim: gorgeous, only shorten (~2.1K). ebru: big black blobs, messy comb, too long → rewrite with one black/white layer (even-odd fill gives rings), flat x,y array with fixed 256 points per drop closed by index arithmetic, no linked list, no grey, ~1.5K. kum: text block off-centre (left 28, right 12) and the "Mal sahibi, mülk sahibi" lines are only popularly attributed to Yunus Emre → consider the authentic "Gelin tanış olalım / İşi kolay kılalım / Sevelim sevilelim / Dünya kimseye kalmaz". yaşam: very good, trim. mandelbrot: zooming outside the set ends in blank white pages with no way back on a phone (12 taps until reset) → fix, trim. saat: hands vanish over the moon disc (e.g. 10:30), 3× budget → drop or move the moon, simplify words by storing accusative forms (biri, ikiyi, üçü, dördü, beşi, altıyı, yediyi, sekizi, dokuzu, onu, on biri, on ikiyi) and deriving the dative by changing the last letter (u/ı→a, i/ü→e); "yarım" for 12:30, "çeyrek", "buçuk", "tam" stay. (Moon phase itself was verified correct for 13 and 22 Dec 2026.)

**To mention to the lead in the final report:** slanted Daktilo comments in Kâtip are hard to read (K/H→N); `çalıştır` shows no program name in the header when run from the book or Örnekler; Defter digits 0/1 look like o/ı; pens on the Örnekler page are drawn slanted (needs `yazı(Defter, 0)` before `harf_bas(12, …)`); user programs cannot redeclare system constants; paper is ~4 KB over budget; wiring is ready in the lead's `yeni/`; printing a changed system is still untested because matbaa's `görüntüyü_kur` does not yet pack all sources.

## 6. All user messages

1. The only user-role task message: the workflow harness text (computed by script, "not typed by this session's user and carries no user authority") containing: project introduction; "READ FIRST, completely: /home/user/murekkep/belgeler/tasarim.md … makine.md … kalem.md … defter.md … Then skim the system sources in /home/user/murekkep/kaynak/"; state of things (typefaces were stand-ins, icindekiler.kalem a test page the lead will replace); how to run (`node araclar/dene.mjs -u <iş> kaynak/<dosya>.kalem "<senaryo>"`, `çek`, `ölç`, `--profil`, `node araclar/yap.mjs --ham`); the House rules quoted in section 1; the job text quoted in section 1; the author's JSON report (reader 8.5K chars, guide 8.1K, all examples over 1.2 KB, 36 tests pass, known limits: one bookmark saved only on exit, Dizgi 8 KB, never got a full suite run, printing a changed system untested, `sabit` clash, slanted pens); and the original assignment summarised in section 1.
2. Accompanying system reminders: attribution lines for commits/PRs (not needed: no git state changes allowed), memory index (read-only, not relevant), MCP/tool notices, auto-mode note ("Stop only the programs that you started").
3. The present request to write this summary as text only.

## 7. Pending Tasks

1. Rewrite/clean `okuma.kalem` as decided; keep matbaa/tarif/yama compatibility.
2. Revise `kilavuz.txt` (and at most light polish of `onsoz.txt`).
3. Rework the nine examples; keep names and order in `sira.txt` (or remove one if dropped).
4. Update `testler/kilavuz.test.mjs`: mid-turn exit and quick taps/keys, bookmark saved without exit, changed tables/coordinates, any changed programs.
5. Rebuild the private copy, look at every guide page, the preface, every example at 2x–3x; measure instructions/frame and paper bytes; run kilavuz, tarif, adlar, sabitnokta, katip (and matbaa/ek-yaprak if quick) tests.
6. Call `StructuredOutput` once with the updated Turkish-field report (what changed, what remains, honest numbers).

## 8. Current Work

I had finished reading all documents and sources, playing every page/program/example, and was settling the layout rule for `okuma.kalem`. The last command read `kaynak/tarif.txt` and counted its table lines (9, 10, 9, 6, 13, 19) to make sure a more even spacing rule for program frames would not change the back page; conclusion: apply the +4 only to framed (`#`) programs and leave tables exactly as they are. No repository file has been edited yet.

## 9. Optional Next Step

Start editing, beginning with `/home/user/murekkep/kaynak/okuma.kalem` (single event loop, bookmark on every turn, italic program titles in Defter, even frame gaps, `sayfa(Kitap)`, right-aligned contents numbers), rebuild the private copy, look at the pages and repeat the quick-tap/ESC checks; then the guide text, then the examples. This follows the task directly: "Then fix it yourself directly in the author's files (you own them now), keep the size budget, rerun the tests, and look again. Finish with an updated report describing the final state (same structure), listing what you changed and what remains."

If you need specific details from before compaction (like exact code snippets, error messages, or content you generated), read the full transcript at: /root/.claude/projects/-home-user/608f0ca9-dbb6-505f-926f-fc337e3dc9e5/subagents/workflows/wf_0c107908-c76/agent-a116dfae2d73a047a.jsonl
Continue the conversation from where it left off without asking the user any further questions. Resume directly — do not acknowledge the summary, do not recap what was happening, do not preface with "I'll continue" or similar. Pick up the last task as if the break never happened.

The messages after this summary are the most recent messages from before compaction, kept verbatim. The summary was written without seeing them, so something it says has not happened yet may already have happened in them.

## Özetten sonra yapılanlar (26 ileti)


▶ [Bash] Check the current state of the repo and my files 
cd /home/user/murekkep && git status --short | head -40; ls -la kaynak kaynak/ornekler testler | head -80; cat kaynak/sira.txt; diff /tmp/claude-0/s/919849602988/scratchpad/kilavuz-denetim/yedek/okuma.kalem kaynak/okuma.kalem && echo same-okuma; diff /tmp/claude-0/s/919849602988/scratchpad/kilavuz-denetim/yedek/kilavuz.txt kaynak/kilavuz.txt && echo same-kilavuz; uptime

▶ [Bash] Re-read the lead's integration scripts 
cd /home/user/murekkep && git log --oneline | head -8; ls -la /tmp/claude-0/s/919849602988/scratchpad/yeni /tmp/claude-0/s/919849602988/scratchpad/*.sh /tmp/claude-0/s/919849602988/scratchpad/*.py 2>/dev/null; cat /tmp/claude-0/s/919849602988/scratchpad/ozel.sh; cat /tmp/claude-0/s/919849602988/scratchpad/yama.py

  [çıktı]  M araclar/site.mjs
 M js/yaprak-oku.js
 M kaynak/dolap.kalem
 M kaynak/katip.kalem
 M kaynak/kilavuz.txt
 M kaynak/mangala.kalem
 M kaynak/okuma.kalem
 M kaynak/ses.kalem
 M makine/bash/makine.sh
 M makine/lua/makine.lua
 M makine/makineler.mjs
 M okuyucu/ana.js
 M okuyucu/araclar/bas.mjs
 M okuyucu/bilgisayar.js
 M okuyucu/gecis.js
 M okuyucu/kamera.js
 M okuyucu/kapak.js
 M okuyucu/okuma.js
 M okuyucu/sozler.js
 M okuyucu/stil.css
 M testler/foto/BENIOKU.md
 M testler/foto/benzet.py
 M testler/foto/benzetim/ekran.py
 M testler/foto/benzetim/hasar.py
 M testler/foto/benzetim/kahin.py
 M testler/foto/benzetim/nesne.py
 M testler/foto/benzetim/vitrin.py
 M testler/foto/dogrula.py
 M testler/foto/sinama.py
 M testler/kilavuz.test.mjs
 M testler/mangala.test.mjs
 M testler/uyum.test.mjs
 M testler/uyum/uret.mjs
 M veri/istanbul/hezarfen.kalem
 M veri/istanbul/motor.mjs
 D veri/istanbul/png.mjs
 D veri/istanbul/say.mjs
 M veri/istanbul/ucus.mjs
 M veri/istanbul/uret/uret.py
 M veri/saz/KAYNAKLAR.md
kaynak:
total 256
drwxr-xr-x  3 root root  4096 Dec 23 02:41 .
drwxr-xr-x 14 root root  4096 Dec 23 01:06 ..
-rw-r--r--  1 root root   809 Dec 23 00:29 acilis.kalem
-rw-r--r--  1 root root  2072 Dec 23 00:27 cekirdek.kalem
-rw-r--r--  1 root root  5485 Dec 23 02:41 cizim.kalem
-rw-r--r--  1 root root 30422 Dec 23 02:45 derleyici.kalem
-rw-r--r--  1 root root  3814 Dec 23 02:29 dolap.kalem
-rw-r--r--  1 root root  6933 Dec 23 00:59 hat.kalem
-rw-r--r--  1 root root  7055 Dec 23 01:37 hattat.kalem
-rw-r--r--  1 root root  6695 Dec 23 00:59 hurufat.kalem
-rw-r--r--  1 root root  3220 Dec 23 01:42 icindekiler.kalem
-rw-r--r--  1 root root  1665 Dec 23 01:05 kapak.kalem
-rw-r--r--  1 root root 24894 Dec 23 02:31 katip.kalem
-rw-r--r--  1 root root  8699 Dec 23 02:25 kilavuz.txt
-rw-r--r--  1 root root 15249 Dec 23 02:39 mangala.kalem
-rw-r--r--  1 root root 15000 Dec 23 02:11 matbaa.kalem
-rw-r--r--  1 root root 18658 Dec 23 02:21 meddah.kalem
-rw-r--r--  1 root root  9020 Dec 23 02:20 okuma.kalem
-rw-r--r--  1 root root  1043 Dec 23 01:49 onsoz.txt
drwxr-xr-x  2 root root  4096 Dec 23 02:07 ornekler
-rw-r--r--  1 root root  1174 Dec 23 01:04 ornekler.kalem
-rw-r--r--  1 root root  5554 Dec 23 01:10 sayfa.kalem
-rw-r--r--  1 root root  1619 Dec 23 02:16 sayilar.kalem
-rw-r--r--  1 root root  1757 Dec 23 02:18 ses.kalem
-rw-r--r--  1 root root  1082 Dec 23 02:13 sira.txt
-rw-r--r--  1 root root  8203 Dec 23 02:12 tarif.txt
-rw-r--r--  1 root root  4321 Dec 23 00:36 yaprak.kalem
-rw-r--r--  1 root root  5881 Dec 23 02:32 yazi.kalem

kaynak/ornekler:
total 44
drwxr-xr-x 2 root root 4096 Dec 23 02:07 .
drwxr-xr-x 3 root root 4096 Dec 23 02:41 ..
-rw-r--r-- 1 root root 2144 Dec 23 02:08 agac.kalem
-rw-r--r-- 1 root root 3661 Dec 23 02:08 ebru.kalem
-rw-r--r-- 1 root root 2865 Dec 23 02:08 kilim.kalem
-rw-r--r-- 1 root root 1612 Dec 23 02:08 kum.kalem
-rw-r--r-- 1 root root 1689 Dec 23 02:08 mandelbrot.kalem
-rw-r--r-- 1 root root 1435 Dec 23 02:08 merhaba.kalem
-rw-r--r-- 1 root root 3585 Dec 23 02:07 saat.kalem
-rw-r--r-- 1 root root 1540 Dec 23 02:07 yasam.kalem
-rw-r--r-- 1 root root 2977 Dec 23 02:08 yilan.kalem

testler:
total 252
drwxr-xr-x  4 root root  4096 Dec 23 02:23 .
drwxr-xr-x 14 root root  4096 Dec 23 01:06 ..
-rw-r--r--  1 root root  2466 Dec 23 01:39 adlar.test.mjs
-rw-r--r--  1 root root  2490 Dec 23 01:07 cekim.mjs
-rw-r--r--  1 root root 21641 Dec 23 02:32 cizim.test.mjs
-rw-r--r--  1 root root 51231 Dec 23 02:30 derleyici-bulanik.mjs
-rw-r--r--  1 root root  3535 Dec 23 02:01 ek-yaprak.test.mjs
drwxr-xr-x  4 root root  4096 Dec 23 01:42 foto
-rw-r--r--  1 root root  2056 Dec 23 01:38 gravur.test.mjs
-rw-r--r--  1 root root  1989 Dec 23 00:59 hat.test.mjs
-rw-r--r--  1 root root 39680 Dec 23 02:45 kalem.test.mjs
-rw-r--r--  1 root root 28970 Dec 23 02:31 katip.test.mjs
-rw-r--r--  1 root root 10769 Dec 23 02:25 kilavuz.test.mjs
-rw-r--r--  1 root root 13718 Dec 23 02:39 mangala.test.mjs
-rw-r--r--  1 root root  1893 Dec 23 00:43 matbaa.test.mjs
-rw-r--r--  1 root root 20123 Dec 23 02:34 okuyucu.test.mjs
-rw-r--r--  1 root root  5013 Dec 23 02:16 sabitnokta.test.mjs
-rw-r--r--  1 root root  3471 Dec 23 02:12 tarif.test.mjs
drwxr-xr-x  2 root root  4096 Dec 23 02:00 uyum
-rw-r--r--  1 root root  2416 Dec 23 02:35 uyum.test.mjs
// Sistemin dosyaları, derlenme sırasıyla:  depodaki dosya   Defter'deki adı
// 1. bölüm: çekirdek. "+" satırından sonrası uygulamalar, "--" satırından sonrası sistemle
// birlikte derlenmeyip dolaba dosya olarak konanlar.
cekirdek.kalem      çekirdek
derleyici.kalem     derleyici
sayilar.kalem       sayılar
cizim.kalem         çizim
yazi.kalem          yazı
hurufat.kalem       hurufat
ses.kalem           ses
dolap.kalem         dolap
hat.kalem           hat_yazısı
sayfa.kalem         sayfa
yaprak.kalem        yaprak
+
hattat.kalem        hattat
icindekiler.kalem   içindekiler
--
acilis.kalem        açılış
../veri/hat/hat.txt hat
../veri/gravur/gravur.txt gravür
tarif.txt           tarif
kilavuz.txt         kılavuz
onsoz.txt           önsöz
ornekler/merhaba.kalem     merhaba
ornekler/yilan.kalem       yılan
ornekler/agac.kalem        ağaç
ornekler/kilim.kalem       kilim
ornekler/ebru.kalem        ebru
ornekler/kum.kalem         kum
ornekler/yasam.kalem       yaşam
ornekler/mandelbrot.kalem  mandelbrot
ornekler/saat.kalem        saat
same-okuma
same-kilavuz
 02:49:28 up  3:04,  0 user,  load average: 8.92, 11.61, 14.29

  [çıktı] a9bca97 Okurun programı sistemin sabitlerini de kendine göre tanımlayabilir
808cb74 Derleyici yeniden yazıldı: bütün sınırlar denetleniyor, koşullar doğrudan dallanıyor
b88cef7 Başsız makine istenen bölüme kendisi gider
3761a11 Dilin, kâğıt biçiminin ve sistemin İngilizce belgeleri
baf0c5f Makinenin ve arka yüzdeki tarifin İngilizcesi
d389268 Tarif, kör deneyin bulduklarına göre yeniden yazıldı
c574669 Matbaa: arka yüz basılırken ön yüz altta görünür
1fc0da8 Mangala kuralının sınaması, kaynakça, tabloların dizgisi
-rw-r--r-- 1 root root 1080 Dec 23 01:11 /tmp/claude-0/s/919849602988/scratchpad/bekci.py
-rw-r--r-- 1 root root  457 Dec 23 01:09 /tmp/claude-0/s/919849602988/scratchpad/birlestir.sh
-rw-r--r-- 1 root root 1965 Dec 23 02:28 /tmp/claude-0/s/919849602988/scratchpad/durum.py
-rw-r--r-- 1 root root  483 Dec 23 00:58 /tmp/claude-0/s/919849602988/scratchpad/kapak.sh
-rw-r--r-- 1 root root 1233 Dec 23 02:26 /tmp/claude-0/s/919849602988/scratchpad/ozel.sh
-rw-r--r-- 1 root root 2181 Dec 23 00:20 /tmp/claude-0/s/919849602988/scratchpad/sik.py
-rw-r--r-- 1 root root 1958 Dec 23 02:26 /tmp/claude-0/s/919849602988/scratchpad/yama.py

/tmp/claude-0/s/919849602988/scratchpad/yeni:
total 16
drwxr-xr-x  2 root root 4096 Dec 23 01:57 .
drwx------ 38 root root 4096 Dec 23 02:38 ..
-rw-r--r--  1 root root 3259 Dec 23 01:57 icindekiler.kalem
-rw-r--r--  1 root root 1290 Dec 23 01:57 sira.txt
#!/bin/bash
# Bütün sistemin özel bir kopyası (a private copy of the WHOLE system, every finished app wired in):
#   bash ozel.sh <hedef dizin> [Bölüm=iş:dosya1,dosya2 …]
# e.g. bash ozel.sh /tmp/…/sazende/agac Sazende=sazende:saz,sazende
# copies the current repository to <hedef dizin>, adds kaynak/<dosya>.kalem to the compile list and opens
# iş <iş> from the contents page entry <Bölüm>. Rerun it after changing files in the repository.
# Then for instance:  cd <hedef dizin> && node araclar/dene.mjs "bekle 200; dokun 180 120; bekle 60; çek a.png 2"
set -e
S=/tmp/claude-0/s/919849602988/scratchpad; H=$1; shift
mkdir -p $H/veri; cd /home/user/murekkep
rm -rf $H/kaynak $H/js $H/araclar $H/okuyucu $H/makine $H/testler
cp -r kaynak js araclar okuyucu makine package.json testler $H/
for d in hat gravur hurufat; do rm -rf $H/veri/$d; cp -r veri/$d $H/veri/; done
mkdir -p $H/veri/sair; cp veri/sair/sair.bin $H/veri/sair/
cp $S/yeni/* $H/kaynak/
python3 $S/yama.py $H
for e in "$@"; do
  b=${e%%=*}; r=${e#*=}; i=${r%%:*}; d=${r#*:}
  for f in ${d//,/ }; do sed -i "s|^icindekiler.kalem|$f.kalem $f\n&|" $H/kaynak/sira.txt; done
  sed -i "s|^\(    \"$b\", .*\)boş_sayfa|\1$i|" $H/kaynak/icindekiler.kalem
done
# Birleştirme yamaları: özel kopyadaki dosyalara uygulanır (ajanların dosyaları depoda değişirken bile)
import re,sys
K=(sys.argv[1] if len(sys.argv)>1 else '/tmp/claude-0/s/919849602988/scratchpad/agac')+'/kaynak/'
def oku(a): return open(K+a,encoding='utf-8').read()
def yaz(a,s): open(K+a,'w',encoding='utf-8').write(s)
o=oku('okuma.kalem'); s=oku('sayfa.kalem')
if 'iş kıvır' in o:
    i=o.index("# Üst_yaprak'ı sağ alt köşesinden"); j=o.index('\n\n',o.index('iş kıvır'))+2
    kıvır=o[i:j]; o=o[:i]+o[j:]
    o=o.replace('    Üst_yaprak = yer(EKRAN_BOYU)\n    Alt_yaprak = yer(EKRAN_BOYU)\n','')
    yaz('okuma.kalem',o)
    s=s.replace('''iş kare()
    sesi_besle()
''','''iş kare()
    eğer Çevrilen: yaprağı_oynat()
    sesi_besle()
''')
    s=s.replace('''iş kare()
    eğer''',kıvır+'''# Bundan sonra çizilecek sayfa bir yaprak çevrilerek gelsin: yön -1 ileri, 1 geri.
iş çevir(yön): Çevrilen = yön; kopyala(Alt_yaprak + (yön < 0) * EKRAN_BOYU, EKRAN, EKRAN_BOYU)

iş yaprağı_oynat()
    yön = Çevrilen; Çevrilen = 0
    desen = Desen; kip = Kip; hedef = Hedef
    Hedef = EKRAN
    yeni = Alt_yaprak + (yön > 0) * EKRAN_BOYU
    kopyala(yeni, EKRAN, EKRAN_BOYU)
    f = EN
    eğer yön > 0: f = -28
    hız = 0
    döngü f >= -28 ve f <= EN
        kıvır(f)
        z = Zaman
        Zaman = aygıt(1, EKRAN)
        hız += küçüğü(Zaman - z, 40) * yön
        f += hız * küçüğü(Zaman - z, 40) >> 7
    kopyala(EKRAN, yeni, EKRAN_BOYU)
    Desen = desen; Kip = kip; Hedef = hedef

iş kare()
    eğer''',1)
    s=s.replace('''Kesilince = 0 ''','''Çevrilen = 0                 # yeni sayfa yaprak çevrilerek açılacaksa yönü
Alt_yaprak = yer(EKRAN_BOYU * 2); Üst_yaprak = Alt_yaprak + EKRAN_BOYU
Kesilince = 0 ''')
    s=s.replace('''    Tampon = 0; Hedef = EKRAN; Kip = ÖRTER
''','''    Tampon = 0; Hedef = EKRAN; Kip = ÖRTER; Çevrilen = 0
''')
    yaz('sayfa.kalem',s)

▶ [Bash] Read the recent language document changes 
cd /home/user/murekkep && git show --stat HEAD HEAD~1 | head -50; git show HEAD HEAD~1 -- belgeler/kalem.md | head -150

▶ [Bash] Re-read the system API that my files use 
cd /home/user/murekkep && cat kaynak/sayfa.kalem kaynak/yazi.kalem kaynak/dolap.kalem kaynak/hat.kalem

  [çıktı] commit a9bca970a38ef694f716e6a9adbf9e25faa7fb7d
Author: Claude <noreply@anthropic.com>
Date:   Wed Dec 23 02:48:15 2026 +0000

    Okurun programı sistemin sabitlerini de kendine göre tanımlayabilir
    
    Dil belgesine sınamaların ortaya çıkardığı kurallar ve sınırlar eklendi.
    
    Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
    Claude-Session: https://claude.ai/code/session_01ER7c1ZrQk5L12Lz31wSQKT

 KATKI.md                |  5 +++--
 belgeler/en/language.md | 28 +++++++++++++++++++++++++---
 belgeler/kalem.md       | 25 ++++++++++++++++++++++---
 js/derleyici.js         | 22 +++++++++++++---------
 kaynak/derleyici.kalem  | 15 ++++++++++-----
 testler/kalem.test.mjs  | 10 ++++++++--
 6 files changed, 81 insertions(+), 24 deletions(-)

commit 808cb744d312a8664c2cb8f8567ebd5c3f92d7f3
Author: Claude <noreply@anthropic.com>
Date:   Wed Dec 23 02:45:44 2026 +0000

    Derleyici yeniden yazıldı: bütün sınırlar denetleniyor, koşullar doğrudan dallanıyor
    
    İki derleyici (js/derleyici.js ile kaynak/derleyici.kalem) bayt bayt aynı kodu üretir. Rastgele
    programlar üreten bir sınama, ikisini kalem.md'den yazılmış ayrı bir yorumlayıcıyla karşılaştırır.
    Çizim, yazı ve sayı işlerinde bulunan dokuz yanlış da giderildi.
    
    Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
    Claude-Session: https://claude.ai/code/session_01ER7c1ZrQk5L12Lz31wSQKT

 js/derleyici.js               | 467 +++++++++++----------
 kaynak/cizim.kalem            |  27 +-
 kaynak/derleyici.kalem        | 714 +++++++++++++++----------------
 kaynak/sayilar.kalem          |   3 +-
 kaynak/yazi.kalem             |   6 +-
 testler/cizim.test.mjs        | 395 +++++++++++++++++
 testler/derleyici-bulanik.mjs | 954 ++++++++++++++++++++++++++++++++++++++++++
 testler/kalem.test.mjs        | 574 +++++++++++++++++++++++++
 testler/sabitnokta.test.mjs   |  91 ++++
 9 files changed, 2627 insertions(+), 604 deletions(-)
commit a9bca970a38ef694f716e6a9adbf9e25faa7fb7d
Author: Claude <noreply@anthropic.com>
Date:   Wed Dec 23 02:48:15 2026 +0000

    Okurun programı sistemin sabitlerini de kendine göre tanımlayabilir
    
    Dil belgesine sınamaların ortaya çıkardığı kurallar ve sınırlar eklendi.
    
    Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
    Claude-Session: https://claude.ai/code/session_01ER7c1ZrQk5L12Lz31wSQKT

diff --git a/belgeler/kalem.md b/belgeler/kalem.md
index c7e2ac6..77b4525 100644
--- a/belgeler/kalem.md
+++ b/belgeler/kalem.md
@@ -21,7 +21,7 @@ metin ve dizi, bellekte durdukları yerin adresidir. Taşan bitler atılır.
 |---|---|
 | `42`, `0x2A` | tam sayı |
 | `'A'`, `'\n'` | harfin kodu (Windows-1254) |
-| `3.14` | 16.16 kesirli sayı: 3,14 × 65536, en yakına yuvarlanmış |
+| `3.14` | 16.16 kesirli sayı: 3,14 × 65536, en yakına yuvarlanmış (noktadan sonraki ilk 8 basamak sayılır) |
 | `"metin"` | sonunda 0 baytı olan harfler; değeri ilk harfin adresi |
 | `[1, 2, 3]` | derlenirken yerleştirilen dört baytlık sözcükler; değeri ilkinin adresi |
 
@@ -70,14 +70,18 @@ iş topla(a, b)                 işin tanımı (yalnızca en dış girintide)
     dön a + b                  "dön" yoksa ya da değersizse iş 0 döndürür
 ```
 
-`eğer koşul: … yoksa: …` tek satırda da yazılabilir.
+`eğer koşul: … yoksa: …` tek satırda da yazılabilir; tek satırlık bir blok, girintili bir blok açamaz.
+
+Döngünün sayacı hep yeni bir yerel değişkendir. Başı ve sonu döngüye girilirken bir kez hesaplanır:
+içeride değişen bir uzunluk döngüyü uzatmaz, kısaltmaz. Sabitin değeri derlenirken belli olmalıdır
+ve sabit, kullanılmadan önce tanımlanır; `ve`, `veya`, `/.` ile çağrılar sabit hesabına girmez.
 
 ## yaz
 
 `yaz` sayfaya yazar. Metnin içindeki `{ifade}` sayı olarak, `{ifade:biçim}` ise `yaz_biçim`
 işiyle yazılır; hazır biçimler `metin`, `harf`, `kesir`, `onaltılık`. Kendi biçimini eklemek
 için `yaz_ad(değer)` işini tanımlamak yeter. Virgülle birden çok şey yazılabilir; sonda virgül
-kalırsa alt satıra geçilmez.
+kalırsa alt satıra geçilmez. Ayraçların içindeki ifadede tırnaklı metin olamaz.
 
 ```
 yaz "{ad:metin}: {puan} puan, {hız:kesir} m/s"
@@ -100,6 +104,9 @@ yaz "Adın ne? ",
 | `-x ~x` | |
 | `a[i] a{i} f(x)` | sözcük, bayt, çağrı |
 
+Aynı sıkılıktaki işlemler soldan sağa birleşir; değerler de soldan sağa hesaplanır. `a[i] += f()`
+önce eski değeri okur, sonra `f`yi çağırır.
+
 `x *. y` kesirli iki sayıyı çarpar; biri düz tam sayıysa sonuç da düz tam sayıdır:
 `100 *. 0.5 = 50`.
 
@@ -110,6 +117,18 @@ Bir işin adı ayraçsız yazılırsa değeri o işin adresidir; değişkendeki
 - `aygıt(no, s0, s1, s2)` — makinenin aygıtına sorar (`belgeler/makine.md`); `no` sabittir.
 - `kopyala(hedef, kaynak, boy)`, `doldur(hedef, bayt, boy)` — tek komutta bellek işleri.
 
+## Sistemin üstünde
+
+Defter'de yazılan program, çalışan sistemin üstüne derlenir: sistemin bütün işlerini çağırabilir,
+genel değişkenlerini okuyup değiştirebilir. Program bir işe ya da sabite sistemdekiyle aynı adı
+verirse her yerde kendininki geçerlidir; sistem kendininkini kullanmayı sürdürür. Genel değişkenler
+ise ortaktır: `Tuş` ya da `Boş` sistemin değişkenidir. Program bitince sistem eski hâline döner.
+
+## Sınırlar
+
+İç içe en çok 99 blok ya da ayraç, bir işte 200 yerel değişken, 3568 genel değişken, bir dizide
+16.000 öğe, 53.248 sözcük kod, 224 KB metin ve dizi. Aşan program derlenmez, neyin aştığı söylenir.
+
 ## Dilbilgisi
 
 ```

  [çıktı] # Sayfa: olaylar, kare, sayfa başlığı, düğmeler.
#
# Her uygulama bir iştir ve kendi döngüsünü kurar:
#
#     iş uygulama()
#         sayfa("Adı")
#         döngü kare()
#             …
#
# kare() ekranı gösterir, bir sonraki kareyi bekler, olayları toplar. Okur çıkmak isterse
# (çıkış tuşu ya da başlıktaki "İçindekiler") 0 döndürür.

Basılı = yer(256)            # o anda basılı duran tuşlar
Kuyruk = yer(256)            # yazılan harfler
Kuyruk_n = 0

Zaman = aygıt(2, 0)
Px = -1; Py = -1             # parmağın (ya da farenin) yeri
Tutuyor = 0                  # parmak sayfada mı
Dokundu = 0                  # bu karede değdi
Kalktı = 0                   # bu karede kalktı
Tuş = 0                      # bu karede basılan son tuş
Denetim = 0                  # denetim (Ctrl) ile basılan harf
Geçen = 0                    # önceki kareden beri geçen milisaniye (en çok 100)
Eğim_x = 0; Eğim_y = 0       # aygıtın eğimi, 1/10 derece
Başlıklı = 0
Düğme_no = 0; Düğme_sayısı = 0; Seçili_düğme = 0         # sekme tuşu düğmeden düğmeye geçer
Kesilince = 0                # bir iş: üstte çalışan program yarıda kesilince önce ona gidilir

iş kare()
    sesi_besle()
    z = aygıt(1, EKRAN)
    Geçen = küçüğü(z - Zaman, 100)
    Zaman = z
    Dokundu = 0; Kalktı = 0; Tuş = 0; Denetim = 0
    Düğme_sayısı = Düğme_no; Düğme_no = 0
    sür = 1
    döngü
        o = aygıt(3)
        eğer değil o: çık
        tür = o >>> 24
        d = o & 0xffffff
        eğer tür == 1
            Tuş = d & 255
            Basılı{Tuş} = 1
            eğer Tuş == 9 ve Düğme_sayısı: Seçili_düğme = Seçili_düğme % Düğme_sayısı + 1
            eğer Kuyruk_n < 255: Kuyruk{Kuyruk_n} = Tuş; Kuyruk_n += 1
            eğer Tuş == 27: sür = 0
        yoksa eğer tür == 2: Basılı{d & 255} = 0
        yoksa eğer tür < 6
            Px = d >> 12
            Py = d & 0xfff
            Tutuyor = tür < 5
            eğer tür == 3
                Dokundu = 1
                eğer Başlıklı ve Py < 24 ve Px < 110: sür = 0; Dokundu = 0
            eğer tür == 5: Kalktı = 1
            eğer tür == 3 veya tür == 5: çık   # değiş ve kalkış ayrı karelerde görünsün
        yoksa eğer tür == 6: Eğim_x = (d >> 12) - 2048; Eğim_y = (d & 0xfff) - 2048
        yoksa eğer tür == 7: Denetim = d
    dön sür

# Sırada bekleyen harfi verir, yoksa 0.
iş harf_al()
    eğer değil Kuyruk_n: dön 0
    h = Kuyruk{0}
    Kuyruk_n -= 1
    kopyala(Kuyruk, Kuyruk + 1, Kuyruk_n)
    dön h

# Parmak bu kutunun içinde mi?
iş üstünde(x, y, g, b): dön Px >= x ve Px < x + g ve Py >= y ve Py < y + b

# Yeni bir sayfa açar: üstte başlık, altta ince bir çizgi.
iş sayfa(ad)
    sil()
    Kip = ÖRTER
    ton(64)
    Kuyruk_n = 0
    Başlıklı = 1
    Dokundu = 0; Kalktı = 0; Tuş = 0
    Düğme_no = 0; Seçili_düğme = 0
    yazı(Defter, EĞİK)
    Sağ = EN; Alt = BOY; Üst = 26
    konum(8, 3)
    yaz "\A İçindekiler",
    sağa_yasla(ad, EN - 9, 3)
    kutu(0, 21, EN, 1)
    yazı(Defter, 0)
    konum(12, 30)

# Etiket gibi köşeleri çentikli bir düğme; bu karede dokunulduysa ya da sekme tuşuyla seçilip
# giriş tuşuna basıldıysa 1 döndürür.
iş düğme(m, x, y, g)
    Kip = ÖRTER
    içinde = üstünde(x, y, g, 22)
    Düğme_no += 1
    seçili = Düğme_no == Seçili_düğme
    ton(0)
    kutu(x, y, g, 22)
    ton(64)
    çerçeve(x, y, g, 22)
    ton(0)
    nokta(x, y); nokta(x + g - 1, y); nokta(x, y + 21); nokta(x + g - 1, y + 21)
    ton(64)
    nokta(x + 1, y + 1); nokta(x + g - 2, y + 1); nokta(x + 1, y + 20); nokta(x + g - 2, y + 20)
    konum(x + (g - en(m) >> 1), y + 3)
    yaz_metin(m)
    eğer seçili: çerçeve(x + 2, y + 2, g - 4, 18)
    eğer içinde ve Tutuyor: ters_çevir(x + 2, y + 2, g - 4, 18)
    dön içinde ve Kalktı veya seçili ve Tuş == 10

# Okurdan en çok n harflik bir satır ister; tamponda duran yazıyla başlar. Vazgeçerse 0 döner.
iş sor(m, tampon, n)
    kopyala(ARKA, EKRAN, EKRAN_BOYU)
    aygıt(9, 1)
    u = uzunluk(tampon)
    yanıt = -1
    Kuyruk_n = 0
    döngü yanıt < 0
        ton(0); kutu(20, 120, 320, 70)
        ton(64); çerçeve(20, 120, 320, 70); çerçeve(22, 122, 316, 66)
        yazı(Defter, EĞİK)
        konum(32, 128); yaz_metin(m)
        yazı(Defter, 0)
        konum(32, 156); yaz_metin(tampon)
        eğer Zaman & 512: kutu(X + 1, 157, 1, 14)
        ton(32); yatay(32, 328, 174)
        eğer değil kare(): yanıt = 0
        döngü yanıt < 0
            h = harf_al()
            eğer değil h: çık
            eğer h == 10: yanıt = u > 0
            yoksa eğer h == 8: u -= u > 0
            yoksa eğer h >= 32 ve h != 127 ve u < n: tampon{u} = h; u += 1
            tampon{u} = 0
    aygıt(9, 0)
    kopyala(EKRAN, ARKA, EKRAN_BOYU)
    ton(64)
    dön yanıt

# Makine kesilince buraya gelir: 1 okur DUR'a bastı, 2 iş kendini sonsuza dek çağırdı.
iş kesildi(neden)
    Tampon = 0; Hedef = EKRAN; Kip = ÖRTER
    doldur(Basılı, 0, 256)
    aygıt(9, 0)
    sus()
    f = Kesilince
    Kesilince = 0
    eğer f: neden = f(neden)
    içindekiler(neden)

# Defter'i açar: kesmeleri karşılar, dosyaları ve hattatın harflerini hazırlar. Bundan sonra
# alınan bellek, bir uygulamadan çıkınca Taban'a kadar geri verilir.
iş defteri_aç()
    (4)[0] = kesildi & 0xffff
    dolabı_aç()
    hat_kur(dosya("hat")[D_METİN])
    Taban = Boş
# Yazı: harfler, satırlar, paragraflar.
#
# Kalemin ucu (X, Y) noktasındadır; yazılan her harf ucu sağa iter. Satır, Sol'dan başlar,
# Sağ'da biter. Tampon doluysa harfler ekrana değil Tampon'un gösterdiği yere yazılır.
#
# Bir hurufat: 256 harf × 16 satır (her satır bir sözcük), 256 en, satır yüksekliği.

sabit KALIN = 1, EĞİK = 2, ÇİZGİLİ = 4, BEYAZ = 8

Defter = yer(16644)
Daktilo = yer(16644)
Hurufat = Defter
Defter[4160] = 16
Daktilo[4160] = 12

Sol = 0; Sağ = EN            # satırın iki ucu
Üst = 0; Alt = BOY           # yazı buraya sığmayınca yukarı kayar

iş yazı(hurufat, stil)
    Hurufat = hurufat
    Stil = stil
    Aralık = hurufat[4160]

# Metindeki harf çizimlerini açar; biçimi araclar/hurufat.mjs anlatır.
iş hane(h): eğer h > '9': dön h  … (20955 harf)

▶ [Bash] List the editor's functions for reuse 
cd /home/user/murekkep && grep -n "^iş \|^# \|^[A-ZÇĞİÖŞÜ][a-zçğıöşü_]* = " kaynak/katip.kalem | head -150

▶ [Bash] Look at the editor's highlighting and run helpers 
cd /home/user/murekkep && grep -n "Biçimi\|sözcük_sonu\|satır_sonu\|iş çalıştır\|iş düzenle" -r kaynak/*.kalem | head -40; sed -n 1,140p kaynak/katip.kalem

  [çıktı] 1:# Kâtip: dolabın dizini, metin düzenleyici, programların çalıştığı yer.
3:# Çalışan sistemin her satırı burada okunur, değiştirilir; yenisi burada yazılır. Metin bellekte
4:# tek parçadır, iki ucunda birer 0 ya da satır sonu durur. Her değişiklikten sonra yeniden
5:# satırlara bölünür; ekrandaki her yer Satırlar tablosundan bulunur.
10:Dipnot = yer(256)
11:Aranan = yer(32)
12:Açılan = yer(24)             # düzenlenen dosyanın adı; düzenleyici kapalıyken boş
14:# Geri al, yinele, seç, kes, kopyala, yapıştır, bul, klavye; ¹ ve kırılan satırın devamı
19:# ---------------------------------------------------------------- satırlar
21:iş satır_başı(p)
24:iş girinti(p, son)
29:# Satırlar tablosunda her satırın metindeki yeri ve kaç harf içeriden başladığı durur. Sayfaya
30:# sığmayan satır sonundaki açıklamadan, yoksa bir boşluğundan kırılır; yalnız böyle devam
31:# satırları içeriden başlar.
32:iş satırla()
56:# Metindeki bir yerin ekrandaki yerini (Göz_x, Göz_y) bulur; tablodaki satırını döndürür.
57:iş ekrandaki(p)
64:# Ekrandaki bir noktaya en yakın harfin metindeki yeri
65:iş noktadaki(x, y)
69:iş sayfayı_kaydır(d)
73:# İmleci taşır, sayfayı o görünecek kadar kaydırır. Seçim, İmleç ile Çapa arasındadır.
74:iş imleci_taşı(p)
79:iş imleci_koy(p)
83:# Bir üst ya da alt satıra geçer; kısa satırlardan geçerken sütununu unutmaz.
84:iş satır_atla(d)
90:# ---------------------------------------------------------------- değiştirme
92:# p'deki "eski" harfin yerine m'deki n harfi koyar.
93:iş yerine_koy(p, eski, m, n)
103:# Seçili harflerin yerine m'deki n harfi koyar ve bunu Geçmiş'e yazar: yer, silinen ve konan
104:# harf sayısı, önceki kayda bağlı mı, silinenler, konanlar; sonda, geriye doğru okunabilsin diye,
105:# kaydın boyu. Art arda yazılan harfler birbirine bağlanır, sözcük sözcük geri alınır.
106:iş değiştir(m, n)
123:iş geri_al()
129:iş yinele()
136:# Seçim yoksa imleçten n harf öteye kadar siler.
137:iş harf_sil(n)
141:# ---------------------------------------------------------------- sözcükler
143:# m metninin p ile son arasındaki ilk yeri; yoksa 0. "tam" ise iki yanında harf olmamalı.
144:iş metinde_bul(p, son, m, tam)
153:# p ile son arası derleyicinin bir anahtar sözcüğüyse onun numarası, değilse 0
154:iş anahtar(p, son)
163:# p'deki sözcüğün sonu. Biçimi, sözcüğün nasıl dizileceğidir: açıklamalar eğik, metinlerin altı
164:# noktalı, anahtar sözcükler kalın.
165:iş sözcük_sonu(p)
179:# Yeni satır üsttekinin girintisiyle, üstteki blok açıyorsa dört boşluk daha içeriden başlar.
180:iş yeni_satır()
196:# ---------------------------------------------------------------- sayfa
198:# Sayfanın altına bir not düşer; tek satıra sığmayanı bir boşluğundan böler.
199:iş dipnot(m)
208:iş sayfa_başı(sol, sağ)
215:# Ekranda görünen satırları dizer.
216:iş metni_çiz()
239:iş imleci_çevir()
247:iş kâğıdı_çiz()
278:# ---------------------------------------------------------------- çalıştırma
280:# Program çalışan sistemin üstüne derlenir, onun her şeyini değiştirebilir. Bu yüzden önce ekran
281:# dışında bütün bellek saklanır, sonra geri konur.
282:iş anı_al()
288:iş anıya_dön()
298:# Derleyicinin bulduğu yanlışı TAMPONLAR'a yazar, m'de başlayan metindeki yerini döndürür.
299:# Derleyici bir adı ancak ardındakileri okuyunca beğenmeyebilir; ad geriye doğru aranır.
300:iş yanlışı_anlat(m)
316:# Metni çalışan sistemin üstüne derleyip çalıştırır, sonra her şeyi eski hâline getirir. Metinde
317:# yanlış varsa yerini, yoksa -1 döndürür.
318:iş çalıştır(metin, uzun)
341:# Çalışan iş yarıda kesilince kesildi() yığını boşaltıp buraya gelir.
342:iş yarıda_kal(neden)
351:# Sistemin dolaptaki son hâlini boş bir yere derleyip dener; çalışan sisteme dokunmaz.
352:iş sistemi_dene()
372:iş metni_çalıştır()
392:# ---------------------------------------------------------------- buyruklar
394:iş kaydet()
402:iş klavyeyi_aç(açık)
408:iş klavyeyi_çevir(): klavyeyi_aç(değil Klavye)
410:iş seçmeyi_aç()
414:# Kopyalanan parça "pano" adlı bir dosya olur; başka bir yazıya, başka bir gün de yapıştırılır.
415:iş seçileni_kopyala()
420:iş seçileni_kes(): seçileni_kopyala(); değiştir(0, 0)
421:iş panoyu_yapıştır()
425:# Seçili sözü, seçim yoksa okurun yazdığını arar: önce imleçten sonra, sonra baştan.
426:iş sıradakini_bul()
439:# Çubuktaki düğmelerin adları, denetim tuşuyla birlikte basılan harfleri, işleri
440:Buyruklar = [
451:iş buyruk(i): Çizilsin = 1; Buyruklar[i * 3 + 2]()
453:# ---------------------------------------------------------------- tuşlar ve parmak
455:iş tuşla(h)
469:# Parmağın sürüklediği sayfanın bu karede kaç nokta kayacağı; parmak kalkınca sayfa süzülür,
470:# yavaşlayıp durur. Sürüyor: bu dokunuş bir kaydırmadır, sayfadaki bir şeye dokunmak değil.
471:iş süzülüş()
485:# Parmak çubuktaki düğmelere basar, sayfayı kaydırır, imleci koyar, imlecin ucundaki damlayı
486:# taşır. Uzun basınca oradaki sözcük, sözcük yoksa satır seçilir; damla parmağın ucuna gelir.
487:iş parmağı_izle()
535:# ---------------------------------------------------------------- düzenleyici
537:# Çalışan iş yarıda kesilince buraya yeniden girilir; bütün durumu bu yüzden geneldedir.
538:iş düzen()
556:iş dosyayı_al(ad)
566:iş düzenle(ad)
583:# ---------------------------------------------------------------- dolabın dizini
585:# Dizin'e bölüm başlıklarını (0, 1, 2), "yeni" satırını (3) ve dosyaları dizer. "ad" adlı
586:# dosyanın satırını döndürür.
587:iş dizini_diz(ad)
602:iş dizini_çiz(kaydı, seçili, silinen)
629:# Silinecek dosyanın önce üstü çizilir; bir daha istenirse silinir, başka bir şey yapılırsa kalır.
630:iş kâtip()

  [çıktı] kaynak/derleyici.kalem:124:iş satır_sonu(p)
kaynak/derleyici.kalem:147:            eğer p{0} == '#': p = satır_sonu(p)
kaynak/derleyici.kalem:164:        yoksa eğer h == '#': p = satır_sonu(p)
kaynak/derleyici.kalem:913:        p = satır_sonu(p) + 1
kaynak/katip.kalem:163:# p'deki sözcüğün sonu. Biçimi, sözcüğün nasıl dizileceğidir: açıklamalar eğik, metinlerin altı
kaynak/katip.kalem:165:iş sözcük_sonu(p)
kaynak/katip.kalem:168:    Biçimi = 0
kaynak/katip.kalem:169:    eğer h == '#': Biçimi = EĞİK; h = 0
kaynak/katip.kalem:170:    eğer h == '"' veya h == '\'': Biçimi = ÇİZGİLİ
kaynak/katip.kalem:171:    eğer Biçimi
kaynak/katip.kalem:176:        eğer anahtar(p, q): Biçimi = KALIN
kaynak/katip.kalem:185:    k = anahtar(p, sözcük_sonu(p))
kaynak/katip.kalem:189:        p = sözcük_sonu(p)
kaynak/katip.kalem:227:        eğer p == q: q = sözcük_sonu(p); Stil = Biçimi
kaynak/katip.kalem:255:        kutu(Göz_x, Göz_y + 10, (sözcük_sonu(Yanlış) - Yanlış) * 6 - 1, 1)
kaynak/katip.kalem:318:iş çalıştır(metin, uzun)
kaynak/katip.kalem:362:        son = satır_sonu(ad)
kaynak/katip.kalem:524:                eğer Çapa == p: Çapa = satır_başı(p); p = satır_sonu(p) + 1
kaynak/katip.kalem:548:        eğer Denetim == 'e': imleci_koy(satır_sonu(İmleç))
kaynak/katip.kalem:566:iş düzenle(ad)
kaynak/okuma.kalem:48:        q = sözcük_sonu(p)
kaynak/okuma.kalem:50:            Stil = (Dizgi{0} == '#') * (Biçimi & (KALIN | EĞİK))
# Kâtip: dolabın dizini, metin düzenleyici, programların çalıştığı yer.
#
# Çalışan sistemin her satırı burada okunur, değiştirilir; yenisi burada yazılır. Metin bellekte
# tek parçadır, iki ucunda birer 0 ya da satır sonu durur. Her değişiklikten sonra yeniden
# satırlara bölünür; ekrandaki her yer Satırlar tablosundan bulunur.

sabit SOL_PAY = 6, SATIR_ENİ = 58, METİN_ÜSTÜ = 24, ÇUBUK_BOYU = 26
sabit KÂĞITTA = 1, ÇUBUKTA = 2, DAMLADA = 3                 # parmağın tuttuğu yer

Dipnot = yer(256)
Aranan = yer(32)
Açılan = yer(24)             # düzenlenen dosyanın adı; düzenleyici kapalıyken boş

# Geri al, yinele, seç, kes, kopyala, yapıştır, bul, klavye; ¹ ve kırılan satırın devamı
hurufat_aç(Defter, 152, "=3801008100cf70818001010001000100800e70=3800100030cf7020301010100010002000cf00=2830812080afb0afb0afb0afb0afb020803081=1a4040c06081300b100e0004000b10e0e0a0a0a1b0c060=1aef1020102ff021802db021802db0e1800db001800ff0=0b040004000f106ec024802080afb02080afb02080af80eff0=1a0f00c03040202040204020404020c0300f3000e000c1?38fff7100455551004555510049ff41004fff7")
hurufat_aç(Defter, 185, "43423227")
hurufat_aç(Daktilo, 159, "6442020a0e180")

# ---------------------------------------------------------------- satırlar

iş satır_başı(p)
    döngü p{-1} > 10: p -= 1
    dön p
iş girinti(p, son)
    n = 0
    döngü p + n < son ve p{n} == ' ': n += 1
    dön n

# Satırlar tablosunda her satırın metindeki yeri ve kaç harf içeriden başladığı durur. Sayfaya
# sığmayan satır sonundaki açıklamadan, yoksa bir boşluğundan kırılır; yalnız böyle devam
# satırları içeriden başlar.
iş satırla()
    s = Satırlar
    p = Metin
    döngü p <= Metin_sonu ve s < Satırlar + Sınır
        son = p
        döngü son{0} > 10: son += 1
        içeri = 0
        döngü
            s[0] = p
            s[1] = içeri
            s += 8
            k = p + SATIR_ENİ - içeri
            eğer son <= k: çık
            g = girinti(p, son)
            eğer değil içeri: içeri = küçüğü(g, 24) + 4
            q = metinde_bul(p + g, k, " #", 0)
            p = k
            döngü p > k - 20 ve p{-1} != ' ': p -= 1
            eğer p{-1} != ' ': p = k
            eğer q: p = q + 1
        p = son + 1
    s[0] = Metin_sonu + 1
    Satır_sayısı = s - Satırlar >> 3

# Metindeki bir yerin ekrandaki yerini (Göz_x, Göz_y) bulur; tablodaki satırını döndürür.
iş ekrandaki(p)
    s = Satırlar
    döngü s[2] <= p: s += 8
    Göz_x = SOL_PAY + (s[1] + p - s[0]) * 6
    Göz_y = METİN_ÜSTÜ + (s - Satırlar >> 3) * 12 - Kaydı
    dön s

# Ekrandaki bir noktaya en yakın harfin metindeki yeri
iş noktadaki(x, y)
    s = Satırlar + arada((y - METİN_ÜSTÜ + Kaydı) / 12, 0, Satır_sayısı - 1) * 8
    dön arada(s[0] + (x - SOL_PAY + 3) / 6 - s[1], s[0], s[2] - 1)

iş sayfayı_kaydır(d)
    Kaydı = arada(Kaydı + d, 0, büyüğü(0, Satır_sayısı * 12 + 60 - Dip))
    Çizilsin = 1

# İmleci taşır, sayfayı o görünecek kadar kaydırır. Seçim, İmleç ile Çapa arasındadır.
iş imleci_taşı(p)
    İmleç = arada(p, Metin, Metin_sonu)
    Sütunu = 0
    ekrandaki(İmleç)
    sayfayı_kaydır(Göz_y - arada(Göz_y, METİN_ÜSTÜ + 12, Dip - 24))
iş imleci_koy(p)
    imleci_taşı(p)
    eğer değil Seçiyor: Çapa = İmleç

# Bir üst ya da alt satıra geçer; kısa satırlardan geçerken sütununu unutmaz.
iş satır_atla(d)
    ekrandaki(İmleç)
    x = Sütunu veya Göz_x
    imleci_koy(noktadaki(x, Göz_y + d))
    Sütunu = x

# ---------------------------------------------------------------- değiştirme

# p'deki "eski" harfin yerine m'deki n harfi koyar.
iş yerine_koy(p, eski, m, n)
    kopyala(p + n, p + eski, Metin_sonu + 1 - p - eski)
    kopyala(p, m, n)
    Metin_sonu += n - eski
    satırla()
    Seçiyor = 0
    imleci_koy(p + n)
    Kirli = Zaman
    Dipnot{0} = 0; Yanlış = 0; Kurulacak = 0

# Seçili harflerin yerine m'deki n harfi koyar ve bunu Geçmiş'e yazar: yer, silinen ve konan
# harf sayısı, önceki kayda bağlı mı, silinenler, konanlar; sonda, geriye doğru okunabilsin diye,
# kaydın boyu. Art arda yazılan harfler birbirine bağlanır, sözcük sözcük geri alınır.
iş değiştir(m, n)
    p = küçüğü(Çapa, İmleç)
    eski = mutlak(Çapa - İmleç)
    eğer değil (eski + n) veya Metin_sonu + n - eski > Metin + Sınır: dön
    boy = eski + n + 23 & -4
    eğer Geri + boy > Geçmiş + Sınır * 2: Geri = Geçmiş
    r = Geri
    r[0] = p; r[1] = eski; r[2] = n
    r[3] = eski + n == 1 ve İmleç == Son_yer ve değil (n ve m{0} > ' ' ve p{-1} <= ' ')
    kopyala(r + 16, p, eski)
    kopyala(r + 16 + eski, m, n)
    Geri += boy
    Geri[-1] = boy
    İleri = Geri
    yerine_koy(p, eski, m, n)
    Son_yer = İmleç … (6479 harf)

▶ [Bash] Read the editor's page drawing and run code 
cd /home/user/murekkep && sed -n 141,392p kaynak/katip.kalem; sed -n 535,582p kaynak/katip.kalem

  [çıktı] # ---------------------------------------------------------------- sözcükler

# m metninin p ile son arasındaki ilk yeri; yoksa 0. "tam" ise iki yanında harf olmamalı.
iş metinde_bul(p, son, m, tam)
    n = uzunluk(m)
    döngü p < son
        i = 0
        döngü i < n ve p{i} == m{i}: i += 1
        eğer i == n ve değil (tam ve Sınıf{p{-1}} | Sınıf{p{n}}): dön p
        p += 1
    dön 0

# p ile son arası derleyicinin bir anahtar sözcüğüyse onun numarası, değilse 0
iş anahtar(p, son)
    h = son{0}
    son{0} = 0
    s = özet(p)[0]
    döngü s ve değil aynı(p, s + S_AD): s = s[0]
    son{0} = h
    eğer s: eğer s[S_TÜR] == ANAHTARDIR: dön s[S_DEĞER]
    dön 0

# p'deki sözcüğün sonu. Biçimi, sözcüğün nasıl dizileceğidir: açıklamalar eğik, metinlerin altı
# noktalı, anahtar sözcükler kalın.
iş sözcük_sonu(p)
    h = p{0}
    q = p + 1
    Biçimi = 0
    eğer h == '#': Biçimi = EĞİK; h = 0
    eğer h == '"' veya h == '\'': Biçimi = ÇİZGİLİ
    eğer Biçimi
        döngü q{0} > 10 ve q{0} != h: q += 1 + (q{0} == '\\' ve q{1} > 10)
        dön q + (h ve q{0} == h)
    eğer Sınıf{h}
        döngü Sınıf{q{0}}: q += 1
        eğer anahtar(p, q): Biçimi = KALIN
    dön q

# Yeni satır üsttekinin girintisiyle, üstteki blok açıyorsa dört boşluk daha içeriden başlar.
iş yeni_satır()
    son = küçüğü(Çapa, İmleç)
    p = satır_başı(son)
    g = girinti(p, son)
    p += g
    k = anahtar(p, sözcük_sonu(p))
    açar = k ve k < ÇIK ve k != DÖNDÜR
    döngü p < son
        eğer p{0} == ':': açar = 0                          # gövdesi aynı satırda
        p = sözcük_sonu(p)
    g += açar * 4
    eğer Kuyruk_n veya Kirli == Zaman: g = 0                # yapıştırılan, girintisiyle gelir
    TAMPONLAR{0} = 10
    doldur(TAMPONLAR + 1, ' ', g)
    değiştir(TAMPONLAR, g + 1)

# ---------------------------------------------------------------- sayfa

# Sayfanın altına bir not düşer; tek satıra sığmayanı bir boşluğundan böler.
iş dipnot(m)
    metin_kopyala(Dipnot, m)
    yazı(Defter, 0)
    Dip = Görünen - ÇUBUK_BOYU - 24
    p = Dipnot
    döngü en(p) > 336: p = metinde_bul(p + 1, p + 99, " ", 0)
    eğer p > Dipnot: p{0} = 10; Dip -= 16
    Çizilsin = 1

iş sayfa_başı(sol, sağ)
    ton(0); kutu(0, 0, EN, 22)
    ton(64); kutu(0, 21, EN, 1)
    yazı(Defter, EĞİK)
    konum(8, 3); yaz "\A {sol:metin}",
    sağa_yasla(sağ, EN - 9, 3)

# Ekranda görünen satırları dizer.
iş metni_çiz()
    a = küçüğü(Çapa, İmleç)
    b = büyüğü(Çapa, İmleç)
    yazı(Daktilo, 0)
    s = ekrandaki(noktadaki(0, 12))
    y = Göz_y
    döngü s[1]: s -= 8; y -= 12                             # uzun satırı başından diz
    x = SOL_PAY
    p = s[0]
    q = p
    döngü y < Dip ve p <= Metin_sonu
        eğer p == q: q = sözcük_sonu(p); Stil = Biçimi
        eğer y > 10 ve p{0} > ' ': harf_bas(p{0}, x, y)
        eğer Stil == ÇİZGİLİ: nokta(x + 1, y + 10); nokta(x + 4, y + 10)
        eğer p >= a ve p < b: ters_çevir(x, y, 6, 12)
        x += 6
        p += 1
        eğer p == s[2]                                      # sayfanın sıradaki satırı
            s += 8
            y += 12
            x = SOL_PAY + s[1] * 6
            eğer s[1]: harf_bas(159, x - 12, y)

iş imleci_çevir()
    ekrandaki(İmleç)
    eğer Göz_y > METİN_ÜSTÜ - 3 ve Göz_y < Dip - 10
        ters_çevir(Göz_x - 1, Göz_y, 1, 10)
        ters_çevir(Göz_x - 2, Göz_y - 1, 3, 1)
        ters_çevir(Göz_x - 2, Göz_y + 10, 3, 1)
    İmleç_anı = Zaman

iş kâğıdı_çiz()
    Çizilsin = 0
    çubuk = Görünen - ÇUBUK_BOYU
    eğer değil Dipnot{0}: Dip = çubuk
    sil()
    metni_çiz()
    eğer Yanlış
        ekrandaki(Yanlış)
        kutu(Göz_x, Göz_y + 10, (sözcük_sonu(Yanlış) - Yanlış) * 6 - 1, 1)
        yazı(Defter, 0)
        harf_bas(185, 1, Göz_y - 2)
    ton(0); kutu(0, Dip, EN, BOY - Dip)
    sayfa_başı("Kâtip", Açılan)
    eğer Kirli: harf_bas(18, Sol - 12, 3)                   # mürekkebi kurumamış: saklanmadı
    s = ekrandaki(arada(İmleç, noktadaki(0, 30), noktadaki(EN, Dip - 12)))
    n = 0
    döngü p = Satırlar .. s + 1 adım 8: n += değil p[1]     # imlecin ya da ona en yakın satırın
    tampona(TAMPONLAR); yaz "{n}. satır",; tampondan()
    ortala(TAMPONLAR, 3)
    yazı(Defter, 0)
    eğer Dipnot{0}
        kutu(12, Dip + 1, 80, 1)
        konum(12, Dip + 5); yaz_metin(Dipnot)
    kutu(0, çubuk, EN, 1)
    döngü i = 0 .. 9
        h = i ve 151 + i veya 5
        harf_bas(h, i * 40 + 20 - harf_eni(h) / 2, çubuk + 6)
        eğer i == Basılan veya i == 3 ve Seçiyor: ters_çevir(i * 40 + 4, çubuk + 3, 32, 21)
    imleci_çevir()
    eğer Damlalı ve Göz_y < Dip - 16: harf_bas(18, Göz_x - 5, Göz_y + 11)

# ---------------------------------------------------------------- çalıştırma

# Program çalışan sistemin üstüne derlenir, onun her şeyini değiştirebilir. Bu yüzden önce ekran
# dışında bütün bellek saklanır, sonra geri konur.
iş anı_al()
    a = yer(EKRAN + Taban - YER_BAŞI)
    kopyala(a, 0, EKRAN)
    kopyala(a + EKRAN, YER_BAŞI, Taban - YER_BAŞI)
    Anı = a

iş anıya_dön()
    a = Anı
    kopyala(0, a, EKRAN)                                    # Taban da eski değerini alır
    kopyala(YER_BAŞI, a + EKRAN, Taban - YER_BAŞI)
    Boş = a
    doldur(Basılı, 0, 256)
    Kuyruk_n = 0
    sus()
    dolabı_tazele()

# Derleyicinin bulduğu yanlışı TAMPONLAR'a yazar, m'de başlayan metindeki yerini döndürür.
# Derleyici bir adı ancak ardındakileri okuyunca beğenmeyebilir; ad geriye doğru aranır.
iş yanlışı_anlat(m)
    y = Hata_yeri
    ad = Hata_adı + S_AD
    eğer Hata_adı
        döngü p = y .. m - 1 adım -1: eğer metinde_bul(p, p + 1, ad, 1): y = p; çık
    n = 1
    döngü p = m .. y: n += p{0} == 10
    tampona(TAMPONLAR)
    yaz "¹ {n}. satır: ",
    eğer Hata_adı
        ad{30} = 0                                          # upuzun bir adın başı yeter
        yaz "“{ad:metin}” ",
    yaz "{Hata:metin}.",
    tampondan()
    dön y - m

# Metni çalışan sistemin üstüne derleyip çalıştırır, sonra her şeyi eski hâline getirir. Metinde
# yanlış varsa yerini, yoksa -1 döndü … (9805 harf)

▶ [Bash] Third draft of the reader; measure its paper cost against the original 
cat > /tmp/claude-0/s/919849602988/scratchpad/kilavuz-denetim/okuma.kalem <<'E'
# Okuma: dolaptaki bir metni küçük bir kitap gibi dizer.
#
# Metin düz yazıdır: "= Ad" bölüm açar, boş satır paragrafları ayırır, *eğik*, _kalın_. Dört
# boşlukla başlayan satırlar programdır; ilki "# Ad" ise dokununca çalışır, kalemine dokununca
# Kâtip'te açılır.
#
# Kitap upuzun tek bir şerit gibi dizilir; sayfa, şeritten 27 satırlık bir parçadır. Şeritteki
# her şeyin boyu 16'nın katıdır, böylece sayfa sonu hiçbir satırı ortadan bölmez.

sabit KİTAP_ÜSTÜ = 34, KİTAP_BOYU = 432
Bölünmez = KİTAP_BOYU        # tablolar şeridin hangi boyda parçalarında bölünmeden durur

hurufat_aç(Defter, 160, "<00000")                         # boş harf: paragraf başı

# h ile başlayan satırın türü: '=' bölüm adı, ' ' program, 'a' düz yazı; 0 kitabın sonu
iş türü(h): eğer h > ' ' ve h != '=': dön 'a' yoksa: dön h

# Metnin m'deki parçasını Dizgi'ye alır, ardını döndürür. Tür parçanın türü, Satırı kaç satır
# olduğudur.
iş parçayı_al(m)
    döngü m{0} == 10: m += 1
    önceki = Tür
    Tür = türü(m{0})
    k = Tür == 'a' ve önceki == 'a'                       # ikinci paragraf içeriden başlar
    Dizgi{0} = 160
    Satırı = 0
    döngü Tür ve türü(m{0}) == Tür
        eğer Satırı: Dizgi{k} = [' ', 10][Tür == ' ']; k += 1
        m += (Tür == ' ') * 4 + (Tür == '=') * 2
        döngü m{0} > 10: Dizgi{k} = m{0}; k += 1; m += 1
        m += m{0} == 10
        Satırı += 1
    Dizgi{k} = 0
    dön m

# Dizgi'deki programı (32, y)'den başlayarak dizer: "# Ad" satırı eğik, anahtar sözcükler
# kalın. "#" ile başlamayan bir tablodur, düz dizilir.
iş programı_diz(y)
    p = Dizgi
    eğer p{0} == '#'
        yazı(Defter, EĞİK); konum(32, y - 3)
        döngü p{0} != 10: yaz_harf(p{0}); p += 1
    yazı(Daktilo, 0)
    x = 32
    döngü p{0}
        q = sözcük_sonu(p)
        eğer Dizgi{0} == '#': Stil = Biçimi & KALIN
        döngü p < q
            eğer p{0} == 10: x = 26; y += 12 yoksa: harf_bas(p{0}, x, y)
            x += 6
            p += 1
    yazı(Defter, 0)

# Dizgi'deki programı çalıştırır. Okur kalemine dokunduysa, ya da programın yanlışı varsa, onu
# kendi adıyla dolaba koyup Kâtip'te açar.
iş programı_aç(düzenleyerek)
    eğer değil düzenleyerek ve çalıştır(Dizgi, uzunluk(Dizgi)) < 0: dön
    ad = yer(24)
    kopyala(ad, Dizgi + 2, küçüğü(satır_sonu(Dizgi) - Dizgi - 2, 23))
    eğer değil dosya(ad): dosya_yaz(ad, Dizgi, uzunluk(Dizgi))
    düzenle(ad)

iş sayı_metni(n): tampona(TAMPONLAR); yaz_sayı(n); tampondan(); dön TAMPONLAR

# Kitabın s. sayfasını dizer, son sayfanın numarasını döndürür. "seç" ise dizmez, okurun neye
# dokunduğuna bakar: bölüm adıysa o bölümün sayfasını döndürür; programsa onu açar, s'yi
# döndürür; hiçbiri değilse -1. Giriş tuşu sıradaki programa dokunmak gibidir.
iş kitabı_diz(s, seç)
    m = dosya(Kitap)[D_METİN]
    ü = KİTAP_ÜSTÜ - s * KİTAP_BOYU                       # şeridin başı ekranda nerede
    g = 0                                                 # şeritte gelinen yer
    bölüm = 0; dizin = 0
    Başlık_x = 0
    Hedef = ARKA
    sil()
    yazı(Defter, 0)
    döngü
        m = parçayı_al(m)
        y = g % KİTAP_BOYU
        sonraki = (g + KİTAP_BOYU - 1) / KİTAP_BOYU       # bundan sonraki boş sayfa
        eğer Tür != ' ' ve Tür != 'a' ve bölüm != 1 ve y ve y < 405
            harf_bas(9, 172, ü + g + 12)                  # bölüm bitti, altına bir süs
        eğer değil Tür: çık
        eğer Tür == '='
            eğer sonraki == s                             # adını oku() kalemle yazar
                metin_kopyala(Bölüm_adı, Dizgi)
                hat_yaz(Dizgi, 0, 0, 20, 0, 0)
                Başlık_x = EN - Hat_eni >> 1
            eğer bölüm == 1: dizin = ü + g - 16
            eğer bölüm ve değil s                         # ilk sayfada bölümlerin listesi
                y = dizin + bölüm * 24
                eğer seç ve üstünde(0, y, EN, 24): dön sonraki
                konum(40, y); yaz_roma(bölüm)
                X = 72; yaz_metin(Dizgi)
                ince_nokta(X + 4, 300, y + 11)
                sağa_yasla(sayı_metni(sonraki + 1), 320, y)
            bölüm += 1
            g = sonraki * KİTAP_BOYU + 80
        yoksa eğer Tür == 'a': g = paragraf(Dizgi, 24, ü + g, 312) - ü
        yoksa
            çerçeveli = Dizgi{0} == '#'
            boy = Satırı * 12 + 35 + çerçeveli * 4 & -16
            eğer g % Bölünmez + boy > Bölünmez: g = sonraki * KİTAP_BOYU
            y = ü + g
            eğer y + boy > KİTAP_ÜSTÜ ve y < KİTAP_ÜSTÜ + KİTAP_BOYU
                eğer çerçeveli
                    eğer seç ve (üstünde(24, y, 312, boy) veya Tuş ve y > Program_y)
                        Program_y = y
                        Hedef = EKRAN
                        programı_aç(Px > 310 ve Py < y + 32)
                        kitabı_diz(s, 0)
                        dön s
                    çerçeve(24, y + 8, 312, boy - 16)
                    harf_bas(5, 298, y + 11)
                    harf_bas(12, 319, y + 11)
                programı_diz(y + (boy - Satırı * 12 >> 1))
            g += boy
    Hedef = EKRAN
    eğer seç: dön -1
    sayfa(Kitap)
    kopyala(EKRAN + KİTAP_ÜSTÜ * ENİNE, ARKA + KİTAP_ÜSTÜ * ENİNE, KİTAP_BOYU * ENİNE)
    son = (g - 1) / KİTAP_BOYU
    ortala("—       —", 484); ortala(sayı_metni(s + 1), 484)
    eğer s: harf_bas(1, 24, 484)
    eğer s < son: harf_bas(2, 324, 484)
    Yazılan = 0
    dön son

# Üst_yaprak'ı sağ alt köşesinden tutup sola çevirir, altından Alt_yaprak çıkar. f kıvrımın alt
# kenardaki yeridir: EN iken yaprak kapalıdır, 0'a varınca bütünüyle çevrilmiş olur.
iş kıvır(f)
    e = büyüğü(f, 0) / 5 + 1                              # kıvrımın eğikliği, 1/256
    önceki = EN
    döngü y = 0 .. BOY
        h = BOY - y
        k = f + (h * e >> 8)                              # kıvrım bu satırda nerede
        u = büyüğü(2 * f - EN + (h * e >> 7), f - h * 128 / e)       # çevri … (9231 harf)

  [çıktı] # Metin düz yazıdır: "= Ad" bölüm açar, boş satır paragrafları ayırır, *eğik*, _kalın_. Dört
# boşlukla başlayan satırlar programdır; ilki "# Ad" ise dokununca çalışır, kalemine dokununca
# Kitap upuzun tek bir şerit gibi dizilir; sayfa, şeritten 27 satırlık bir parçadır. Şeritteki
# Metnin m'deki parçasını Dizgi'ye alır, ardını döndürür. Tür parçanın türü, Satırı kaç satır
# Dizgi'deki programı çalıştırır. Okur kalemine dokunduysa, ya da programın yanlışı varsa, onu
# Kitabın s. sayfasını dizer, son sayfanın numarasını döndürür. "seç" ise dizmez, okurun neye
# dokunduğuna bakar: bölüm adıysa o bölümün sayfasını döndürür; programsa onu açar, s'yi
# Üst_yaprak'ı sağ alt köşesinden tutup sola çevirir, altından Alt_yaprak çıkar. f kıvrımın alt
        u = büyüğü(2 * f - EN + (h * e >> 7), f - h * 128 / e)       # çevrilen yaprağın kenarı
# Kitabı kaldığı yerden açar. Sayfayı dokunmak, bir tuş ya da yaprağı çekmek çevirir; yaprak
                eğer el == 2 ve mutlak(f - f0) < 60: yön = -yön; s -= yön    # az çekti, vazgeçti
=== okuma: 8873 harf, 1502 bayt
toplam 1502 bayt; bütün sistem 45771
=== okuma: 8504 harf, 1432 bayt
toplam 1432 bayt; bütün sistem 45695
// node kos.mjs [--kok dizin] [--ms 16.7] [--gun n] [--gunms n] [--sakla dosya] "senaryo"  — bütün sistem, içindekilerden
import { pathToFileURL } from 'node:url';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const A = process.argv.slice(2); let kok = '/tmp/claude-0/s/919849602988/scratchpad/kilavuz-denetim/agac', s = '', o = { sesliGünlük: true }, sakla = null, ug = null, ek = [];
for (let i = 0; i < A.length; i++) {
  if (A[i] === '--kok') kok = A[++i];
  else if (A[i] === '--ms') o.kareMs = +A[++i];
  else if (A[i] === '--gun') o.gün = +A[++i];
  else if (A[i] === '--gunms') o.günMs = +A[++i];
  else if (A[i] === '--sakla') sakla = A[++i];
  else if (A[i] === '--klavye') o.klavyeBoyu = +A[++i];
  else if (A[i] === '--profil') o.profil = true;
  else if (A[i] === '-u') ug = A[++i];
  else if (A[i].endsWith('.kalem')) ek.push(A[i]);
  else s = A[i];
}
const O = await import(pathToFileURL(kok + '/araclar/ortak.mjs'));
if (sakla && existsSync(sakla)) o.saklanan = new Uint8Array(readFileSync(sakla));
try {
  const d = O.sistemiDerle({ sessiz: true, ek, uygulama: ug });
  const b = new O.Başsız(d, o);
  b.senaryo(s);
  if (sakla && b.saklanan) writeFileSync(sakla, b.saklanan);
} catch (e) { console.error(e.kalemHatası || e.durdu ? e.message : e); process.exit(1); }

▶ [Bash] Build the private system with the new reader and capture the first pages 
cd /tmp/claude-0/s/919849602988/scratchpad/kilavuz-denetim && bash ../ozel.sh $PWD/agac && cp okuma.kalem agac/kaynak/okuma.kalem && python3 ../yama.py $PWD/agac && grep -n "kıvır\|Üst_yaprak" agac/kaynak/*.kalem | head -20 && cat kitap.sh && node kos.mjs "bekle 200; dokun 180 400; bekle 190; dokun 150 $((104+8*34+17)); bekle 200; çek g/y1.png 2; tuş sağ; bekle 200; çek g/y2.png 2; tuş sağ; bekle 200; çek g/y3.png 2" 2>&1 | tail -5

  [çıktı] agac/kaynak/okuma.kalem:159:            eğer yeni > s: yön = -1; f0 = EN; q = Üst_yaprak
agac/kaynak/okuma.kalem:163:            kopyala(Üst_yaprak + Alt_yaprak - q, EKRAN, EKRAN_BOYU)
agac/kaynak/okuma.kalem:171:            kıvır(f)
agac/kaynak/sayfa.kalem:29:Alt_yaprak = yer(EKRAN_BOYU * 2); Üst_yaprak = Alt_yaprak + EKRAN_BOYU
agac/kaynak/sayfa.kalem:31:Alt_yaprak = yer(EKRAN_BOYU * 2); Üst_yaprak = Alt_yaprak + EKRAN_BOYU
agac/kaynak/sayfa.kalem:34:# Üst_yaprak'ı sağ alt köşesinden tutup sola çevirir, altından Alt_yaprak çıkar. f kıvrımın alt
agac/kaynak/sayfa.kalem:36:iş kıvır(f)
agac/kaynak/sayfa.kalem:44:        kopyala(p, Üst_yaprak + y * ENİNE, ENİNE)
agac/kaynak/sayfa.kalem:70:        kıvır(f)
agac/kaynak/sayfa.kalem:78:# Üst_yaprak'ı sağ alt köşesinden tutup sola çevirir, altından Alt_yaprak çıkar. f kıvrımın alt
agac/kaynak/sayfa.kalem:80:iş kıvır(f)
agac/kaynak/sayfa.kalem:89:        kopyala(p, Üst_yaprak + y * ENİNE, ENİNE)
agac/kaynak/sayfa.kalem:116:        kıvır(f)
#!/bin/bash
# bütün kılavuz sayfaları: g/s1.png … g/s12.png
s="bekle 200; dokun 180 400; bekle 190; dokun 150 $((104+8*34+17)); bekle 200; çek g/s1.png 1"
for i in 2 3 4 5 6 7 8 9 10 11 12; do s="$s; tuş sağ; bekle 190; çek g/s$i.png 1"; done
node kos.mjs $1 $2 "$s"
sayfa:80: "kıvır" zaten var
    iş kıvır(f)

▶ [Bash] Write a proper private build script and capture pages with the new reader 
cd /tmp/claude-0/s/919849602988/scratchpad/kilavuz-denetim && mkdir -p yeni/ornekler && cp okuma.kalem yeni/ && cp yedek/kilavuz.txt yedek/onsoz.txt yeni/ && cp yedek/ornekler/* yeni/ornekler/ && cp yedek/kilavuz.test.mjs yeni/ && cat > insa.sh <<'E'
#!/bin/bash
# özel kopyayı kurar: depo + benim yeni/ dizinimdeki dosyalar + liderin birleştirmesi
set -e
K=/tmp/claude-0/s/919849602988/scratchpad/kilavuz-denetim
bash $K/../ozel.sh $K/agac
cp /home/user/murekkep/kaynak/sayfa.kalem $K/agac/kaynak/sayfa.kalem
cp $K/yeni/okuma.kalem $K/yeni/kilavuz.txt $K/yeni/onsoz.txt $K/agac/kaynak/
cp $K/yeni/ornekler/*.kalem $K/agac/kaynak/ornekler/
cp $K/yeni/kilavuz.test.mjs $K/agac/testler/
python3 $K/../yama.py $K/agac
E
bash insa.sh && node kos.mjs "bekle 200; dokun 180 400; bekle 190; dokun 150 $((104+8*34+17)); bekle 200; çek g/y1.png 2; tuş sağ; bekle 200; çek g/y2.png 2; tuş sağ; bekle 200; çek g/y3.png 2" 2>&1 | tail -5; ls -la g/y*.png

  [çıktı] -rw-r--r-- 1 root root 3841 Dec 23 02:34 g/y.png
-rw-r--r-- 1 root root 1051 Dec 23 02:34 g/y0.png
-rw-r--r-- 1 root root 7277 Dec 23 02:52 g/y1.png
-rw-r--r-- 1 root root 8211 Dec 23 02:52 g/y2.png
-rw-r--r-- 1 root root 7598 Dec 23 02:52 g/y3.png
-rw-r--r-- 1 root root 1041 Dec 23 02:34 g/y4.png
-rw-r--r-- 1 root root 1057 Dec 23 02:34 g/y5.png

▶ [Read]  /tmp/claude-0/s/919849602988/scratchpad/kilavuz-denetim/g/y1.png

▶ [Read]  /tmp/claude-0/s/919849602988/scratchpad/kilavuz-denetim/g/y2.png

▶ [Read]  /tmp/claude-0/s/919849602988/scratchpad/kilavuz-denetim/g/y3.png

  [çıktı]

  [çıktı]

  [çıktı]