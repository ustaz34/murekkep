export const meta = {
  name: 'murekkep-ikinci-goz',
  description: 'Mürekkep: Sazende ve Hezarfen bilgice denetlenir, sonra iki ayrı göz onları kâğıda sığdırır, kırar, onarır, cilalar',
  phases: [
    { title: 'Bilgi denetimi', detail: 'makam kuramı ya da 1630ların İstanbulu: kaynaklarla bağımsız karşılaştırma' },
    { title: 'İkinci göz', detail: 'devralır, kâğıt bütçesine indirir, onarır, güzelleştirir' },
    { title: 'Son göz', detail: 'üç ayrı okur gibi kullanır, kırar, son hâlini verir' },
  ],
}

const KOK = '/home/user/murekkep'
const SCR = '/tmp/claude-0/s/919849602988/scratchpad'

const ORTAK = `You are a senior engineer and designer on "Mürekkep", a very ambitious Turkish open-source project that will be published on GitHub: an entire computer (32-instruction virtual machine, self-hosting Turkish programming language "Kalem", an operating system "Defter" whose screen is a sheet of paper, apps, and a printing press that reprints the computer itself) printed as dots on ONE A4 sheet. You photograph the sheet with a phone and the computer boots.

READ FIRST, completely: ${KOK}/belgeler/tasarim.md (vision, look, limits), ${KOK}/belgeler/makine.md (VM), ${KOK}/belgeler/kalem.md (the language), ${KOK}/belgeler/defter.md (the OS API, coding rules, how to run things). Then read the system sources in ${KOK}/kaynak/ (they are the style reference: match their voice, density and comment style), at least cekirdek, sayilar, cizim, yazi, hat, ses, sayfa, dolap, kapak, hattat and mangala.

HOW TO RUN: \`node araclar/dene.mjs -u <iş> kaynak/<dosya>.kalem "<senaryo>"\` compiles core + your file(s) inside the machine exactly like a real boot, calls your app and plays a scripted session; \`çek\` writes PNG screenshots, \`ölç\` measures instructions per frame, \`--profil\` shows hot functions, \`ses a.wav başla … ses a.wav bitir\` records the sound. In your own Node scripts use the class Başsız from araclar/ortak.mjs.
To see your app inside the WHOLE system (cover, contents page, every other app), make a private integrated copy: read the header of ${SCR}/ozel.sh and run it; never point it at a directory you did not create.
PAPER PRICE: \`python3 ${SCR}/butce/boy.py <file.kalem> [more files]\` prints how many bytes of the printed sheet your files cost, measured with the same kind of compressor as the real one. This number, not the source size, is your budget. The sheet is overfull at the moment, so the budget is a hard requirement. What is cheap: code that looks like the rest of the system (same names, same idioms, same phrases), a few well-chosen comments. What is expensive: numbers tables, unusual words, long comments, code that exists twice, cases nobody will ever notice.

House rules:
- Work only in the files assigned to you, plus your private scratch dir ${SCR}/<your-name>/. Other engineers edit other files of the same working tree at the same time; the lead edits the core files in kaynak/. If you find a bug in a core file, make the smallest correct fix only if it is clearly a bug, and report it; otherwise propose it in your report. Never run git commands that change state. Do not edit kaynak/sira.txt or kaynak/icindekiler.kalem (the lead wires you in).
- Repo content is Turkish: identifiers, comments, docs, UI texts, all in correct, natural, warm Turkish (proper letters ğ ü ş ı ö ç; file names ASCII; Kalem sources must be encodable in Windows-1254). Never mention any AI/assistant/model names anywhere in files.
- Zero third-party dependencies in shipped code. Everything original or public domain.
- Kalem source is printed on paper and read by people: beautiful, compact, well-named code. Size counts, but never by making the code ugly or cryptic. Prefer computing over tables, use what the system already has, write no code twice. Global names must not collide with other files (testler/adlar.test.mjs finds clashes between apps).
- Quality bar: people should stop scrolling for this. For anything visual, take screenshots constantly, LOOK at them with the Read tool (scale 2 or 3), criticise like an art director, and fix what is ugly. Everything must be usable by touch alone and by keyboard alone; touch targets at least 24 x 24 px. The visual language is one-bit engraving and letterpress: no icons in rounded boxes, no emoji.
- Never claim something works without having run it. Say plainly what could not be verified here (no real phone, no human ear).
- Only 4 CPU cores shared with many others and little memory: at most 2 busy processes, no background processes left behind, commands at most about a minute each.
- Your final message is consumed by a program (structured output). Be concrete and honest: what exists, file paths, measured numbers, known weaknesses.
`

const SONUC = {
  type: 'object',
  properties: {
    ozet: { type: 'string', description: 'What was built and how good it is, honestly (max 200 words)' },
    dosyalar: { type: 'array', items: { type: 'object', properties: { yol: { type: 'string' }, aciklama: { type: 'string' } }, required: ['yol', 'aciklama'] } },
    arayuz: { type: 'string', description: 'Entry points / API / how to use it, with short examples' },
    olcumler: { type: 'string', description: 'Measured numbers (source size, paper price from boy.py, instructions per frame, test results)' },
    degisenler: { type: 'string', description: 'What you changed and why, what you cut' },
    sorunlar: { type: 'string', description: 'Known weaknesses, things not verified, bugs found in core files and what was done' },
    oneriler: { type: 'string', description: 'Suggestions to the lead for integration' },
  },
  required: ['ozet', 'dosyalar', 'arayuz', 'olcumler', 'degisenler', 'sorunlar', 'oneriler'],
}

const BULGU = {
  type: 'object',
  properties: {
    bulgular: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          yer: { type: 'string', description: 'file and line or table entry' },
          simdi: { type: 'string', description: 'what it says or does now' },
          dogrusu: { type: 'string', description: 'what it should be, concretely enough to apply' },
          kaynak: { type: 'string', description: 'the sources that say so (title, author, URL), or "own reasoning"' },
          kesinlik: { type: 'string', enum: ['kesin', 'büyük olasılıkla', 'tartışmalı'] },
          onem: { type: 'string', enum: ['yanlış', 'kusur', 'incelik'] },
        },
        required: ['yer', 'simdi', 'dogrusu', 'kaynak', 'kesinlik', 'onem'],
      },
    },
    dogrulananlar: { type: 'string', description: 'What was checked against independent sources and found right' },
    denetlenemeyen: { type: 'string', description: 'What could not be checked and why' },
  },
  required: ['bulgular', 'dogrulananlar', 'denetlenemeyen'],
}

const ISLER = {
  sazende: {
    denetim: `YOUR JOB: you are a musicologist who knows Turkish makam music (theory of Arel-Ezgi-Uzdilek and its critics, seyir, taksim practice of the tanbur). Audit, READ-ONLY, the musical knowledge in ${KOK}/veri/saz/ (makamlar.mjs is the source of the tables, OKU.md explains the notation and the composition, KAYNAKLAR.md lists the sources; saz.kalem is the engine; sazende.kalem the page). Do not edit anything.
Check for each of the ten makams (Rast, Uşşak, Hüseynî, Hicaz, Nihavend, Kürdî, Segâh, Saba, Hüzzam, Hicazkâr) with web sources you find yourself (search in Turkish and English; use at least two independent sources per makam, not only the ones he lists): the scale in commas up and down, performed intonation versus theory (segâh, uşşak's second degree, hicaz's second and third, saba's fourth), durak, güçlü, yeden, asma kararlar, direction and shape of the seyir, register, characteristic phrases, geçki choices; the names of the perdes including nim/dik/kaba/tiz forms (spelling with circumflex); the order and names of the sections of a taksim (is "açılış, zemin, meyan, karar" good usage for a taksim? "zemin/meyan" belong to composed forms: how do musicians name the parts of a taksim?); tuning and drone strings of the tanbur and ud in these makams; tempo of the mızrap strokes. Also check the Turkish of the musical terms on the page.
Also read the phrase tables like a performer: sing them in your head degree by degree and flag phrases that no player of this makam would play, or that belong to another makam. Report only what matters; every finding must be concrete enough to apply to the tables.`,
    is: `YOUR JOB ("sazende"): Sazende, the instrument that knows the makams. The sound engineer delivered both the engine and a page; you take both over. His report: ${SCR}/raporlar/saz.json; his files: ${KOK}/veri/saz/ (saz.kalem = engine, sazende.kalem = page, saz.mjs = a twin of the engine in JavaScript, tools, OKU.md, KAYNAKLAR.md). Look at ${KOK}/veri/saz/ornek/sazende.png and huzzam.svg first.
Files you own from now on: ${KOK}/kaynak/saz.kalem and ${KOK}/kaynak/sazende.kalem (MOVE them there), everything in ${KOK}/veri/saz/, ${KOK}/testler/sazende.test.mjs.
1. One source of truth: the engine lives in kaynak/saz.kalem only. The JavaScript twin has done its duty: let dinlet, resim and sina run the Kalem engine inside the machine (class Başsız / js/makine.js) and delete the twin, unless you find a strong reason to keep it. Keep golden checksums of the samples (all ten makams, both instruments) in the test, so that a change in the engine, the compiler or the machine is noticed. testler/sazende.test.mjs must need at most about 20 s of CPU: checksums, a page session by touch and by keyboard with random input, silence after leaving the page, nothing left playing.
2. PAPER BUDGET: at most 6,200 bytes for both files together (now 7,553). Without audible or visible loss.
3. The page: the idea (paper flows past the string, the string writes; two musicians who take turns) is excellent; keep it. Make it better: does somebody who knows nothing understand it within ten seconds? Is it alive the moment it opens? Are the makam names, the current perde, the turn-taking and the buttons clear and beautifully set? What happens at the end of a taksim? Consider this: when a taksim ends (or on a wish), the WHOLE taksim appears as one page, written in systems of ink strokes like ornek/huzzam.svg but in one-bit letterpress, with the calligraphic name of the makam, and the reader can keep it in the drawer as a picture (exactly EKRAN_BOYU bytes like the pictures of Hattat; the printing press can print it). It must look gorgeous and may cost at most about 500 bytes of paper; otherwise leave it out and say so.
4. Playing by hand: the lines are 24 px apart; try with the jitter of a thumb. Measure the latency between the touch event and the first changed sample and make it as small as the sound queue allows without ever running empty (simulate 60 and 30 frames per second and occasional 100 ms stalls); if kaynak/ses.kalem has to change, propose it.
5. Nobody can listen here, so listen with measurements: clicks at starts, stops, plucks, slides and makam changes; loudness; DC; decay times; spectra; pitch tracks against the comma table.`,
  },
  hezarfen: {
    denetim: `YOUR JOB: you are a historian of Ottoman Istanbul with a love of maps. Audit, READ-ONLY, the city and the story in ${KOK}/veri/istanbul/ (istanbul.kalem draws the city, hezarfen.kalem is the game, dunya.mjs holds the places, motor.mjs is the older JavaScript prototype) and the report ${SCR}/raporlar/istanbul.json. Do not edit anything.
The time is the 1630s (Evliya Çelebi gives no year for the flight; he tells it under Murad IV; it is told by him alone). Check with web sources you find yourself, in Turkish and English: which of the drawn buildings stood in the 1630s, in what form (Galata Tower and its cone then, the walls of Galata, the unfinished Yeni Cami, Kız Kulesi, Topkapı with the Adalet Kulesi of that time, Ayasofya with four minarets, Sultanahmet with six, Süleymaniye with four of two heights, Bayezid, the old Fatih mosque before 1766, Şehzade, the aqueduct, the arsenal in the Golden Horn, Mihrimah Sultan, Şemsi Paşa and Atik Valide in Üsküdar, Doğancılar) and which are anachronisms (Beyazıt and Nuruosmaniye towers and mosques, bridges over the Golden Horn, Selimiye barracks, Yeni Valide, clock towers, Dolmabahçe); directions, distances and heights between the places (coordinates are metres east and north of the Galata Tower); number, height and arrangement of minarets and domes; ships, sails and flags of that time; what Evliya actually writes (his words about the wind, the wings, the landing place, the sultan's reaction and the gold), and whether the texts of the game say no more than that; the direction of the lodos relative to the flight; the Turkish of the texts.
Report only what matters; every finding must be concrete enough to apply.`,
    is: `YOUR JOB ("hezarfen"): Hezarfen, the flight from the Galata Tower to Üsküdar over the Istanbul of the 1630s. The graphics engineer delivered the city and the game in Kalem; you take both over. His report: ${SCR}/raporlar/istanbul.json; his files: ${KOK}/veri/istanbul/ (istanbul.kalem = city, hezarfen.kalem = game, motor.mjs and others = the JavaScript prototype and tools).
Files you own from now on: ${KOK}/kaynak/istanbul.kalem and ${KOK}/kaynak/hezarfen.kalem (MOVE them there), everything in ${KOK}/veri/istanbul/, ${KOK}/testler/hezarfen.test.mjs.
1. PAPER BUDGET: at most 10,000 bytes for both files together (now about 16,350: a fifth of the whole sheet!). This is the main work. Shorten comments to what a reader needs; merge everything that exists twice, also with what the system already has (cizim, hat, gravur, sayilar); generate instead of listing; drop details that nobody would miss while flying. The LOOK must not suffer: compare the same camera positions before and after, side by side, with your own eyes, and keep the pictures that prove it in your scratch dir. If at the end you are convinced that the last bytes would hurt the picture, stop and show what the remaining price buys.
2. One source of truth: when the Kalem version is the real one, the JavaScript prototype has done its duty; keep only tools that are still useful, and let them run the Kalem code in the machine.
3. The game: height is life; thermals and the lodos carry you, gulls show rising air; it must feel good within ten seconds without instructions, by finger (drag = lean), by tilting the phone (Eğim_x/Eğim_y) and by arrow keys. Every ending (water, roof, a good landing in Doğancılar) must be worth seeing. The best flight is kept in the drawer. The speed of the game must not depend on the frame rate (test 60, 30 and 15 pictures per second). Start-up time of the world: how long is the page empty at 100 million instructions per second? Something must be visible at once.
4. Speed: at most 2.5 M instructions per picture on average, 3.5 M at worst.
5. The sound: wind that changes with speed, the reed tone that signals lift: check by measurement that it is neither shrill nor clicking and that the queue never runs empty.
6. testler/hezarfen.test.mjs, at most about 20 s of CPU: golden checksums of a few pictures and of scripted flights that reach the different endings, by touch and by keyboard.`,
  },
}

const secilen = (args?.isler ?? Object.keys(ISLER)).filter((a) => ISLER[a])
log(`Başlıyor: ${secilen.join(', ')}`)

const sonuclar = await pipeline(
  secilen,
  (ad) => agent(ORTAK + '\n' + ISLER[ad].denetim, { label: `bilgi:${ad}`, phase: 'Bilgi denetimi', schema: BULGU }),
  (d, ad) => agent(ORTAK + '\n' + ISLER[ad].is + `

An independent expert audited the knowledge in these files. Apply what is right (check the doubtful points yourself; do not apply what is wrong), as far as the paper budget allows, mistakes first:
${JSON.stringify(d)}`, { label: `ikinci:${ad}`, phase: 'İkinci göz', schema: SONUC }),
  (s, ad) => {
    if (!s) return null
    return agent(ORTAK + `
YOUR JOB: you are the merciless last pair of eyes for the app "${ad}" before it is printed. The engineer before you reports:
${JSON.stringify(s)}

His assignment was:
${ISLER[ad].is}

Do not trust the report. Use the thing like three different people: an impatient teenager on a phone, a retired master of the subject with taste, a hostile tester. Play scripted sessions, look at many screenshots at 2x-3x, read the code line by line. Find what is broken, slow, ugly, confusing, badly written Turkish, wasteful or inelegant in code, or missing compared with the assignment. Then fix it yourself directly in the files (you own them now), stay within the paper budget (lower is better), rerun the tests, compile it together with the whole system, and look again. Finish with an updated report describing the final state.`,
      { label: `son:${ad}`, phase: 'Son göz', schema: SONUC })
      .then((r) => ({ ad, ikinci: s, son: r }))
  },
)
return sonuclar.filter(Boolean)
