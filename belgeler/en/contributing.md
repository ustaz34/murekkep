# Contributing

Mürekkep needs nothing but Node 22; there are no packages to install.

```bash
node araclar/dene.mjs            # compiles the system and boots it in a headless machine
npm test                         # all tests
npm run yap                      # the image that goes onto the paper: yapim/murekkep.img
npm run site                     # the reader: yapim/site/index.html
```

You do not have to know Turkish to help; write issues and pull requests in English if you like.
Names and comments in the code are Turkish, and stay so: the language is part of the piece.
[`language.md`](language.md) translates the sixteen words of the language, and that is enough to
follow a program.

## Where to start

- **Print a sheet and photograph it.** No two printers and no two phones are alike. Every photo that
  does not boot is a test that makes the reader better; send it as an issue.
- **Write the machine in a language you know.** Its description is [`machine.md`](machine.md), the
  exam is in `testler/uyum/`. It is an afternoon's work.
- **Write an example program.** A few screens at most, as pleasant to read as to run.
- **Change something inside Mürekkep and print your own sheet.** Open a file in Kâtip, change it,
  rebuild the system, go to Matbaa. The sheet that comes out is your version.

## House rules

- The source is printed on paper and read by people. Keep it short, clear and beautiful; the head of
  every file says what the file is for. A line has at most 100 letters.
- Paper is scarce: the last line of `npm run yap` says how many bytes are left, and
  `node araclar/bedel.mjs` tells how many each file, job and line takes.
- The compiler exists twice, `js/derleyici.js` and `kaynak/derleyici.kalem`, and both must produce
  the same output byte for byte. If you change one, change the other, then compare them on random
  programs: `node testler/derleyici-bulanik.mjs 2000`, and once more with `--boz 4000`.
- No outside libraries, typefaces, pictures or sounds. Everything is either made here or in the
  public domain, with its source written down.

Run `npm test` before you send a change. If behaviour changed, add a test and correct the document,
in Turkish or English; we will bring the other one in line. In the description say why the change is
needed rather than what it does; the diff shows that already.
