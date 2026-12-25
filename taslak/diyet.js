export const meta = {
  name: 'murekkep-diyet',
  description: 'Mürekkep: çekirdeği, çizgi işlerini ve derleyiciyi davranışını değiştirmeden kâğıtta daha az yer tutacak hâle getirmek',
  phases: [
    { title: 'Diyet', detail: 'üç öbek: çekirdek ve sayfa, hat-gravür-matbaa, derleyici' },
    { title: 'Karşı göz', detail: 'davranış değişti mi, okunurluk bozuldu mu?' },
  ],
}

const KOK = '/home/user/murekkep'
const SCR = '/tmp/claude-0/s/919849602988/scratchpad'

const ORTAK = `You are a senior engineer with the taste of a good editor, on "Mürekkep", an ambitious Turkish open-source project that will be published on GitHub: an entire computer (32-instruction virtual machine, self-hosting Turkish programming language "Kalem", an operating system "Defter", apps, a printing press that reprints the computer itself) printed as dots on ONE A4 sheet. You photograph the sheet with a phone and the computer boots. The sheet holds the complete SOURCE of the system, comments included, compressed by a purpose-built context-mixing compressor; the machine compiles itself at every start.

READ FIRST, completely: ${KOK}/belgeler/tasarim.md (vision, limits), ${KOK}/belgeler/kalem.md (the language), ${KOK}/belgeler/defter.md (the OS API, coding rules, how to run things), ${KOK}/belgeler/makine.md.

THE PROBLEM. The sheet is overfull by a few thousand bytes. Every byte that the core files lose is a byte for the apps. Your job is to make a group of files cheaper on paper WITHOUT changing what they do, how fast they are, or how pleasant they are to read. People will read this source; it is the soul of the project. A shorter text that says the same thing is better style anyway; a cryptic one is a failure.

THE MEASURE. \`node ${SCR}/butce/satir.mjs <tree>\` prints what every file costs with the real compressor; \`… <tree> <name>\` what every iş costs; \`… <tree> -a <name>\` prints the source with the price of every line in front of it (about 2 seconds per run). A line that looks like the rest of the system is almost free; what costs is the unusual: rare words, numbers, odd idioms, long explanations, a thing said twice.

YOUR WORKING COPY. Clone the integrated system: \`git clone -q ${SCR}/diyet/temel ${SCR}/diyet/<your group>\` (a small private git repository made for this purpose: there, and only there, you may commit as often as you like; commit after every verified step). It is a complete tree: node araclar/dene.mjs, araclar/sabitnokta.mjs, node --test testler/… work inside it. Never write into ${KOK} (other engineers and the lead work there) and never run git commands there.

HOW TO SAVE, from best to worst:
1. Code nobody needs: unused iş, parameters, constants, cases that cannot happen, a feature nobody would miss (name it in the report; do not remove anything that belgeler/defter.md promises to programs). Before removing or changing anything, search ALL users: kaynak/, veri/ in your copy AND the apps that are being written right now: ${KOK}/kaynak/*.kalem, ${KOK}/veri/istanbul/*.kalem, ${KOK}/veri/saz/*.kalem, ${KOK}/kaynak/ornekler/, ${KOK}/kaynak/kilavuz.txt, ${KOK}/testler/.
2. Things said twice: merge similar iş, use what the system already has, let one formula replace two cases.
3. The same idiom everywhere: if most of the system writes a thing in one way, write it that way.
4. Numbers: fewer and rounder ones where the result does not visibly change (only where identical output is not required, see below); tables that can be computed.
5. Comments: keep the ones that explain an idea, a unit, a trap, or that delight; drop what the code already says; say the rest in fewer, more common words. Do not remove file headers. Aim at roughly 20-25 % fewer comment bytes, not at bare code.
6. Names: a rare long name used in one place can become a short common word that fits; never a meaningless letter where a word helped.
Not allowed: renaming or changing the behaviour of any iş, constant or global that another file uses; lines over 100 letters; several statements crammed into one line against the style of the neighbouring code; removing safety checks.

PROOF. Behaviour must stay the same, and you must show it: before you change anything, record golden data from the base copy (every relevant test in testler/, plus a scripted session of your own through the pages that use these files, with screenshots compared byte for byte, sounds compared sample for sample), and compare after every step. Where you deliberately changed a visible detail, say so and show before/after. Measure the speed of the hot paths before and after (dene.mjs --profil, ölç): not slower by more than 2 %.

House rules: repo content is Turkish, correct, natural, warm (letters ğ ü ş ı ö ç; sources must be encodable in Windows-1254); never mention AI/assistant/model names in files; only 4 CPU cores shared with a dozen others: at most 2 busy processes, commands of about a minute at most, nothing left running at the end. Your final message is consumed by a program (structured output): be concrete and honest.
`

const SONUC = {
  type: 'object',
  properties: {
    ozet: { type: 'string', description: 'What was done and how good it is, honestly (max 200 words)' },
    onceSonra: { type: 'string', description: 'Table: file, bytes before, bytes after (satir.mjs), and the total stream before/after' },
    degisenler: { type: 'string', description: 'Everything a user of these files could notice: removed iş/parameters/constants, changed details; and the most interesting simplifications' },
    kanit: { type: 'string', description: 'How identity of behaviour and speed were checked, with results' },
    dal: { type: 'string', description: 'Absolute path of the private git copy and its final commit id' },
    sorunlar: { type: 'string', description: 'Doubts, things not verified, bugs found (also in files you do not own)' },
    oneriler: { type: 'string', description: 'Further savings that need a decision of the lead, with their price' },
  },
  required: ['ozet', 'onceSonra', 'degisenler', 'kanit', 'dal', 'sorunlar', 'oneriler'],
}

const OBEK = {
  cekirdek: `YOUR GROUP ("cekirdek"): the files çekirdek, sayılar, çizim, yazı, ses, dolap, sayfa, kapak, içindekiler, açılış (kaynak/cekirdek, sayilar, cizim, yazi, ses, dolap, sayfa, kapak, icindekiler, acilis .kalem). Together about 7,360 bytes; target about 6,500. The addresses in çekirdek are being changed by another engineer at the moment (ÖZ = 0x7E0000): leave the constants there alone. testler/cizim.test.mjs compares the drawing library with a naive reference: keep it green. çizim and yazı are the hottest code of the system: compare instructions of fills, lines, text before and after.`,
  cizgi: `YOUR GROUP ("cizgi"): the files hat_yazısı (kaynak/hat.kalem, the calligraphy engine), yaprak (the paper encoder), gravür_ustası (veri/gravur/gravur.kalem, the engraver), hattat (the drawing app), matbaa (the printing press). Together about 8,740 bytes; target about 7,700. In matbaa, leave iş görüntüyü_kur alone (a temporary stand-in; another engineer is writing the real one). The output of hat, gravür, yaprak and matbaa must stay identical dot for dot: the printed sheet is compared with the JavaScript encoder and with golden pictures by testler/hat, gravur, ek-yaprak, matbaa, tarif .test.mjs. The engraving is the face of the project: if you find a much cheaper formula whose picture is as beautiful, do not apply it; describe it in the report with a picture (path) and its price.`,
  derleyici: `YOUR GROUP ("derleyici"): the self-hosting compiler, kaynak/derleyici.kalem, and its twin js/derleyici.js. It is the most expensive part of the sheet, because it is there twice: as source (5,571 bytes) and as machine code of the seed compiler (çekirdek + derleyici + açılış compiled: 10,776 bytes of code and 1,766 of data, compressed to 3,431 + 645). satir.mjs prints all of these numbers in its last line; minimise their sum (9,650 now; target 8,700 or less). Both compilers must keep producing byte-identical output, error messages included; the generated code may only change if it gets better (smaller or faster) for the whole system. Look for: optimisations inside the compiler that cost more bytes than they save on the sheet and in running time (measure each by removing it), special cases that a more general rule covers, checks that are done twice, constants and error texts that could be shared or shorter, a simpler data structure for symbols/locals/loops, code that compiles badly and could be written so that it compiles to less. Tests: testler/kalem.test.mjs, testler/sabitnokta.test.mjs, araclar/sabitnokta.mjs, and the fuzzer: node testler/derleyici-bulanik.mjs 2000 <seed> and --boz 4000 <seed> (run them in pieces of about a minute; at the end at least 10,000 programs and 10,000 broken ones with fresh seeds). Compile time of the whole system inside the machine must not grow by more than 2 % (araclar/sabitnokta.mjs prints instructions for the compiler itself; measure the whole system too). belgeler/kalem.md is the law: every rule in it must still hold.`,
}

const secilen = (args?.obekler ?? Object.keys(OBEK)).filter((a) => OBEK[a])
const sonuclar = await pipeline(
  secilen,
  (ad) => agent(ORTAK + '\n' + OBEK[ad], { label: `diyet:${ad}`, phase: 'Diyet', schema: SONUC }),
  (s, ad) => {
    if (!s) return null
    return agent(ORTAK + `
YOUR JOB: you are the second pair of eyes for the group "${ad}". The engineer before you reports:
${JSON.stringify(s)}

His assignment was:
${OBEK[ad]}

Work in his private copy (you own it now). Do not trust the report: read the complete diff against the first commit (git diff $(git rev-list --max-parents=0 HEAD)) line by line. Three questions, in this order: (1) Did any behaviour change that he did not declare, also in rare cases (clipping, empty input, full drawer, interrupted programs, wrap-around of numbers, a program of the reader that calls these iş)? Try to prove it with experiments of your own. (2) Did the text lose something a curious reader needs, or become cryptic, stiff or wrong in Turkish? Restore or rewrite it better, not longer. (3) What did he overlook? Take it, with the same proof. Finish with all tests green, commit, and report the final state (same structure).`,
      { label: `diyet-goz:${ad}`, phase: 'Karşı göz', schema: SONUC }).then((r) => ({ ad, ilk: s, son: r }))
  },
)
return sonuclar.filter(Boolean)
