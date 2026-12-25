export const meta = {
  name: 'murekkep-uygulamalar',
  description: 'Mürekkep: Sazende, Hezarfen ve Meddah uygulamalarını Kalem ile yazmak, sonra ayrı bir gözle kırıp onarmak',
  phases: [
    { title: 'Yazım', detail: 'hazır çekirdekleri Kalem uygulamasına dönüştürme' },
    { title: 'Düşman gözü', detail: 'başka bir göz: dener, kırar, onarır, cilalar' },
  ],
}

const KOK = '/home/user/murekkep'
const SCR = '/tmp/claude-0/s/919849602988/scratchpad'

const ORTAK = `You are a senior engineer and designer on "Mürekkep", a very ambitious Turkish open-source project that will be published on GitHub: an entire computer (32-instruction virtual machine, self-hosting Turkish programming language "Kalem", an operating system "Defter" whose screen is a sheet of paper, apps, and a printing press that reprints the computer itself) printed as dots on ONE A4 sheet. You photograph the sheet with a phone and the computer boots.

READ FIRST, completely: ${KOK}/belgeler/tasarim.md (vision, look, limits), ${KOK}/belgeler/makine.md (VM), ${KOK}/belgeler/kalem.md (the language), ${KOK}/belgeler/defter.md (the OS API, coding rules, how to run things). Then read the system sources in ${KOK}/kaynak/ (they are the style reference: match their voice, density and comment style), at least cekirdek, sayilar, cizim, yazi, hat, ses, sayfa, dolap, kapak, hattat and mangala.

State of things: the machine, the compiler, drawing, text, calligraphy (hat), pages, sound, files, the editor Kâtip, Hattat, Mangala, the printing press and the final typefaces work. An earlier engineer prepared the hard core of your part outside the machine; his report is in ${SCR}/raporlar/ and his files are in ${KOK}/veri/. Your job is to turn it into a finished app of the printed computer.

How to run: \`node araclar/dene.mjs -u <iş> kaynak/<dosya>.kalem "<senaryo>"\` compiles core + your file(s) inside the machine exactly like a real boot, calls your app and plays a scripted session; \`çek\` writes PNG screenshots, \`ölç\` measures instructions per frame, \`--profil\` shows hot functions, \`ses a.wav başla … ses a.wav bitir\` records the sound. In your own Node scripts use the class Başsız from araclar/ortak.mjs (options: saklanan = drawer content made with dolapYap({ad: bytes}); b.taranacak.push(bytes) = what the next "read a leaf" request returns).

House rules:
- Work only in the files assigned to you, plus your private scratch dir ${SCR}/<your-name>/. Other engineers edit other files of the same working tree at the same time; the lead edits the core files in kaynak/. If you find a bug in a core file, make the smallest correct fix only if it is clearly a bug, and report it; otherwise propose it in your report. Never run git commands that change state. Do not edit kaynak/sira.txt or kaynak/icindekiler.kalem (the lead wires you in).
- Repo content is Turkish: identifiers, comments, docs, UI texts, all in correct, natural, warm Turkish (proper letters ğ ü ş ı ö ç; file names ASCII; Kalem sources must be encodable in Windows-1254). Never mention any AI/assistant/model names anywhere in files.
- Zero third-party dependencies in shipped code. Everything original or public domain.
- Kalem source is printed on paper and read by people: beautiful, compact, well-named code. The paper is nearly full: every kilobyte of source costs about 230 bytes of dots, so size counts (compressed size matters most), but never by making the code ugly or cryptic. Prefer computing over tables, use what the system already has, write no code twice. Global names must not collide with other files (compile together with the whole system: put your file into a private copy of kaynak/sira.txt to check; testler/adlar.test.mjs also finds clashes between apps).
- Quality bar: people should stop scrolling for this. For anything visual, take screenshots constantly, LOOK at them with the Read tool (scale 2 or 3), criticise like an art director, and fix what is ugly. Everything must be usable by touch alone and by keyboard alone; touch targets at least 24 x 24 px. The visual language is one-bit engraving and letterpress: no icons in rounded boxes, no emoji.
- Never claim something works without having run it.
- Only 4 CPU cores shared with many others: at most 2 busy processes, no background processes left behind, commands at most about a minute each.
- Your final message is consumed by a program (structured output). Be concrete and honest: what exists, file paths, measured numbers, known weaknesses.
`

const SONUC = {
  type: 'object',
  properties: {
    ozet: { type: 'string', description: 'What was built and how good it is, honestly (max 200 words)' },
    dosyalar: { type: 'array', items: { type: 'object', properties: { yol: { type: 'string' }, aciklama: { type: 'string' } }, required: ['yol', 'aciklama'] } },
    arayuz: { type: 'string', description: 'Entry points / API / how to use it, with short examples' },
    olcumler: { type: 'string', description: 'Measured numbers (source size, compressed size with xz -9e as a rough guide, instructions per frame, test results)' },
    sorunlar: { type: 'string', description: 'Known weaknesses, things not verified, bugs found in core files and what was done' },
    oneriler: { type: 'string', description: 'Suggestions to the lead for integration' },
  },
  required: ['ozet', 'dosyalar', 'arayuz', 'olcumler', 'sorunlar', 'oneriler'],
}

const ISLER = {
  sazende: `YOUR JOB ("sazende"): Sazende, the instrument that knows the makams. Report of the sound engineer: ${SCR}/raporlar/saz.json; his engine: ${KOK}/veri/saz/saz.kalem (already in Kalem). Files you own: ${KOK}/kaynak/saz.kalem (the engine, moved there; keep the original in veri/saz only if it is still needed as a workbench, no duplicated source of truth), ${KOK}/kaynak/sazende.kalem (the app, entry iş sazende(), about 9 KB), ${KOK}/testler/sazende.test.mjs.
The page: one large, beautiful engraved instrument (a tanbur or an ud, whichever looks better in 360 x 512 portrait; it may be cropped by the page edge like in an old print), drawn by code: wood grain and rosette in engraving lines, frets at the real comma positions of the pitches (computed, not faked), strings. While it plays, the plucked string visibly vibrates (amplitude from the real state of the string in the engine), the stopping finger is a small ink mark that slides along the neck, and the name of the current perde appears in small italic beside it.
The improvisation draws itself: the melody of the taksim runs as one continuous ink line (time to the right or downwards, pitch across, thickness = loudness, like a pen stroke), so that at the end the whole taksim is one picture. That picture is the memorable part of the app: make it gorgeous, and let the reader keep it ("sakla": a 360 x 512 picture in the drawer, exactly EKRAN_BOYU bytes, like Hattat's pictures; Matbaa can print it).
Use: choose among all makams (a small typographic list, one characteristic line about each: its durak, güçlü and mood in a few precise words), choose tanbur or ud, start and stop a taksim, a new one each time (seed), and play by hand: touching the neck stops the string there and plucks it (snaps softly to the perdes of the chosen makam, but sliding along gives the real glissando), strumming across strings works, a keyboard row plays the scale degrees. When the reader plays, the engine must react at once: measure and minimise the latency between OLAY and the first changed sample.
Performance: sound + drawing must stay below 1.5 M instructions per 60 Hz frame on average and never starve the sound queue (check that the queue never runs empty over minutes of simulated play, also at 30 frames per second). Leaving the page silences everything; coming back works. Listen with your eyes: record WAVs, look at spectrograms/pitch tracks, verify pitches against the comma table within a few cents.`,
  hezarfen: `YOUR JOB ("hezarfen"): Hezarfen, the flight from the Galata Tower to Üsküdar over the Istanbul of the 1630s. Report of the graphics engineer: ${SCR}/raporlar/istanbul.json; his engine in JavaScript, written with the machine in mind: ${KOK}/veri/istanbul/. Files you own: ${KOK}/kaynak/hezarfen.kalem (entry iş hezarfen(); target at most 30 KB of source including the world, less is better), ${KOK}/testler/hezarfen.test.mjs.
Port the engine to Kalem and make it a finished little game: title view with calligraphic title over the sleeping city, one line of story from Evliya Çelebi (state it as his account), take-off from the tower, flight with wings: height is life, thermals and the lodos wind carry you, gulls show rising air, domes, minarets, sails, the Bosphorus with its glitter, landing in Doğancılar in Üsküdar; several endings (water, roof, landing well), a short evaluation (distance, time, seconds in rising air) and the best flight kept in the drawer. Control by finger (drag = lean), by tilting the phone (Eğim_x/Eğim_y), and by arrow keys; it must feel good within ten seconds without instructions. Sound: wind that changes with speed (Çalan), gulls or a distant call if cheap, a soft landing.
The picture must remain as good as the JavaScript prototype (compare frames side by side, same camera) while running at 30 pictures per second or more on 100 million instructions per second: aim at <= 2.5 M instructions per picture on average, <= 3.5 M at worst; use the profiler, unroll by whole words, use DOLDUR/KOPYALA, reuse. The game's speed must not depend on the frame rate.
If the source is too big, cut features that nobody would miss, never the look.`,
  meddah: `YOUR JOB ("meddah"): Meddah, the poet. Report of the engineer who trained him: ${SCR}/raporlar/sair.json; his work: ${KOK}/veri/sair/ (integer-only inference and verse maker in sair.mjs, the network in sair.bin). Files you own: ${KOK}/kaynak/meddah.kalem (entry iş meddah(), about 10 KB of source), ${KOK}/testler/meddah.test.mjs.
The network does not fit into the system; it is printed as a leaf of its own on the BACK of the same sheet, beside the recipe (see arka_yüzü_bas in kaynak/matbaa.kalem). In the machine it is the drawer file "şair". When the file is missing, the page says so with charm: his brain is on the back of the paper; turn the sheet over and show it to me; one button that asks for the leaf (device 6 TARA; packet format in dosyayı_paketle/yaprağı_oku in kaynak/matbaa.kalem: 24-byte name, original length (negative = stored raw), data; reuse the existing iş rather than parsing it again: propose a small refactoring to the lead if needed) and stores it with dosya_yaz("şair", …). Refuse other files politely (check the signature). Moment of waking up: something short and unforgettable, e.g. the 150,000 dots of the leaf (257 x 593 cells) falling into place as neurons, then his first words.
Port the inference and the verse maker so that the same seed gives exactly the same poem, letter for letter, as sair.mjs (test this for many seeds, all forms, with and without a given rhyme word). Work in slices so that the page never stalls (<= 1.5 M instructions per frame), and let the reader watch him think: he writes every line from its END to its beginning, rhyme first: show that. Also show the network itself at work in a beautiful, honest way (hidden units as dots whose size is their activation, printed-ink style). The finished poem is set like a page of an old book: calligraphic title or initial, good spacing, ornament; the reader can choose the form (mani, koşma, semai, ilahi: whatever the engine offers), give a rhyme word (sor()), ask for another, keep a poem (append it to the drawer file "şiirler" or save it under a name) and see kept ones.
Speed: measure instructions per letter and per poem; optimise the inner matrix loop (unpacked weights, unrolled loops, skipping small inputs) so that a mani takes at most a few seconds at 100 million instructions per second.`,
}

const secilen = (args?.isler ?? Object.keys(ISLER)).filter((a) => ISLER[a])
log(`Başlıyor: ${secilen.join(', ')}`)

const sonuclar = await pipeline(
  secilen,
  (ad) => agent(ORTAK + '\n' + ISLER[ad], { label: ad, phase: 'Yazım', schema: SONUC }),
  (s, ad) => {
    if (!s) return null
    return agent(ORTAK + `
YOUR JOB: you are the merciless second pair of eyes for the app "${ad}". Its author reports:
${JSON.stringify(s)}

The original assignment was:
${ISLER[ad]}

Do not trust the report. Use the thing like three different people: an impatient teenager on a phone, a retired master of the subject with taste (a tanbur player, a copperplate engraver, a scholar of folk poetry), a hostile tester. Play scripted sessions, look at many screenshots at 2x-3x, read the code line by line. Find what is broken, slow, ugly, confusing, badly written Turkish, wasteful or inelegant in code, or missing compared with the assignment. Then fix it yourself directly in the author's files (you own them now), make the source smaller where that also makes it clearer, rerun the tests, compile it together with the whole system, and look again. Finish with an updated report describing the final state (same structure), listing what you changed and what remains.`,
      { label: `goz:${ad}`, phase: 'Düşman gözü', schema: SONUC })
      .then((r) => ({ ad, ilk: s, son: r }))
  },
)
return sonuclar.filter(Boolean)
