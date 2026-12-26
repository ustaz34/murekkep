# If this sheet is all you have left

This is a translation of the back of the sheet, [`kaynak/tarif.txt`](../../kaynak/tarif.txt). On paper it
fills two columns; the third one holds a corner of the front, enlarged 7.6 times, and the mind of Meddah, the storyteller.

---

The dots on the other side are the memory of a computer: its compiler, its writings, its games, the press
that prints this sheet again. If you cannot find a device to open it, you will make one. There are two jobs:
turning the dots into numbers, and building a machine that carries those numbers out.

**1. Leaf.** There are four *leaves* on the other side. A leaf is a grid of square *cells*, 28m + 5 wide and
28n + 5 high; on the other side m = 15, n = 21 (count the studs), and a cell is 0.22 mm. The place of a cell
is written (x, y), and the top left corner is (0, 0). Two kinds of marks carry no data, they show the way:

*Eye:* the four areas of 16 × 16 cells in the corners. The middle of the rings is cell (7, 7), counted inwards
from the corner.

*Stud:* the areas of 5 × 5 cells whose top left cell is (28i, 28j), with i from zero to m and j from zero to n.
There is one big dot in the middle of each. In the corners, eyes take their place.

The remaining N cells are counted from left to right, from top to bottom, starting at zero. A cell with ink in
its middle is 1, an empty cell is 0. The size of a dot is only there for the picture.

**2. Imprint.** Let q be the whole part of N / 512 (N = 242 301, q = 473). Cells number 0, q, 2q … 511q are the
512 bits of the imprint. Eight cells make a byte, *smallest bit first*. The first 16 bytes are:

| | |
|---|---|
| byte 0, 1 | 4D DC ("MÜ") |
| byte 2 | version: 1 |
| byte 3 | kind: 0 computer, 1 a single file |
| byte 4 | number of the leaf, from 0 |
| byte 5 | number of data leaves, D |
| byte 6 | number of parity leaves |
| byte 7 | repair bytes per block, p |
| byte 8..11 | length of the whole data |
| byte 12..15 | CRC-32 of the whole data |

In numbers of several bytes the small byte comes first. The remaining 48 bytes are for repair.

**3. Body.** The cells left over from the imprint, again eight by eight, are the bytes of the body. To keep black
and white in balance the body is masked. On every leaf start from s = 1206; for every byte first take
s = (s × 1103515245 + 12345) mod 2 147 483 648, then XOR the low eight bits of s / 65536 into the byte.

Let B be the whole part of (N − 512) / 8 / 255 (118); leftover cells are not read. The body is B interleaved
blocks: its byte number j is byte number j / B of block number j mod B; all of these count from zero. In every
255-byte block, 255 − p data bytes come first, then p repair bytes. So the first (255 − p) × B bytes of the body
are, in order, the data of the leaf. If the CRC (part 5) matches, no repair is needed.

**4. Repair.** The blocks are Reed–Solomon words. Bytes are elements of the field of 256 elements built with
x^8 + x^4 + x^3 + x^2 + 1 (285 as a number); a = 2. The first byte is the coefficient of the highest power; a
sound block is a polynomial that is 0 at a^0, a^1 … a^(p−1). If it is not, let S[i] be the value of the block at
a^i. The largest e (at most p / 2) for which the equations S[i+e] = L[1] × S[i+e−1] + … + L[e] × S[i], for
i = 0 … e−1, have a single solution is the number of wrong bytes. The byte of degree k is wrong if, with X = a^k,
X^e = L[1] × X^(e−1) + … + L[e]. The sizes Y of the errors come from the equations S[i] = sum of Y × X^i
(Berlekamp–Massey is faster). The imprint is such a block too: 64 bytes, p = 48.

**5. Joining.** Put the data of leaves zero to D − 1 end to end and take as much as the length says. Leaf number D
is the parity: the XOR of the others. If one of them is lost, the XOR of the rest is that very leaf. If the CRC-32
(reversed polynomial EDB88320; as in zip, it starts from FFFFFFFF and is inverted at the end) matches, you have
read every bit correctly.

**6. Machine.** It has 8 388 608 bytes of memory; the low 23 bits of an address count. A *word* is four bytes, small
byte first; the low two bits of its address are ignored. Apart from memory there is an array of 65 536 *register*
words, and a place in that array, f: r[i] is element number f + i of the array. There is also a stack of (pc, f)
pairs. Numbers are signed, 32 bits; bits that overflow are dropped.

With memory, registers, f and pc at zero, put the data at the beginning of memory and run. Every instruction is four
bytes: k a b c. Read the instruction, advance pc by 4, then carry it out. The number of the instruction is the low
five bits of k. x = r[b]; y = r[c]; but if the highest bit of k is 1, y is c itself (−128 … 127). n = b + 256c,
signed; u is the same number, unsigned. Unless something else is written, the result goes to r[a]:

*Carrying, counting:*

     0 AYGIT     the answer of device number c
     1 AL        n
     2 UZUN      the word at pc; pc goes up by 4
     3 TOPLA     x + y
     4 ÇIKAR     x - y
     5 ÇARP      x × y
     6 BÖL       x / y, towards zero; 0 if y = 0
     7 KALAN     x - y × (x / y); 0 if y = 0
     8 KESİR     x × y / 65536, downwards; the product has 64 bits

*Bits, comparison* (shift by the low five bits of y):

     9 VE        the bits that are in both x and y
    10 VEYA      the bits that are in at least one
    11 AYRI      the bits that are in only one
    12 SOLA      x, y bits to the left
    13 SAĞA      x, y bits to the right, the sign stays
    14 İNDİR     x, y bits to the right, 0 comes in from the left
    15 EŞİT      1 if x = y, otherwise 0
    16 KÜÇÜK     1 if x < y, otherwise 0
    17 ENÇOK     0 if x > y, otherwise 1

*Memory:*

    18 OKU       the byte at address x + y, 0..255
    19 YAZ       the small byte of r[a] to address x + y
    20 OKU4      the word at address x + 4y
    21 YAZ4      r[a] to address x + 4y
    22 GENELDEN  the word at address 4u
    23 GENELE    r[a] to address 4u

*Going, calling, carrying in bulk:*

    24 GİT       pc = pc + 4n
    25 SIFIRSA   if r[a] = 0, pc = pc + 4n
    26 DOLUYSA   if r[a] is not 0, pc = pc + 4n
    27 ÇAĞIR     push (pc, f); f = f + a; pc = 4u
    28 ÇAĞIRT    keep x; push (pc, f); f = f + a; pc = 4 × (x mod 65536)
    29 DÖN       r[0] = y; pop (pc, f); if the stack is empty the machine stops
    30 KOPYALA   r[c] bytes from address r[b] to address r[a]; correct even if they overlap
    31 DOLDUR    the small byte of r[b] into r[c] bytes from address r[a] on

In the last two nothing happens if the length is 0 or negative; the part that runs past the end of memory is not
done.

If the stack goes past 4096 pairs or f past 65 024, look at the word w at address 4: if it is 0, stop; if not, empty
the stack, f = 0, r[0] = 2, pc = 4 × (w mod 65536). Do the same when the reader presses the stop key, but with r[0] = 1; otherwise a
program that hangs can never be stopped.

**7. Devices.** The questions of AYGIT are in r[b], r[b + 1], r[b + 2]; let us call them s, t, v. An unknown device
says 0. The computer opens with 1 and 3 alone.

     0 DUR       the machine stops
     1 EKRAN     show the picture at address s, wait 1/60 second; milliseconds since the start
     2 SAAT      s = 0: the same milliseconds; 1: days since 1 January 1970;
                 2: milliseconds within the day (local time)
     3 OLAY      the first waiting event, or 0
     4 SES       play the t words at address s: every word is one sample, −32 768..32 767;
                 22 050 per second; how many samples are waiting
     5 DAMLA     on the paper, a drop v wide at the point (s, t); unit 1/100 mm, a negative
                 width is white; v = 0: put out the sheet, which is s × t
     6 TARA      read a single-file leaf to address s (at most t bytes); its length
     7 SAKLA     keep the t bytes at address s for good
     8 GETİR     put what was kept at address s (at most t bytes); its length
     9 KLAVYE    s = 1 open the on-screen keyboard, 0 close it; number of screen rows left in view

The screen has 360 × 512 dots. Every row is 48 bytes (the last three are not visible), every bit a dot, small bit on
the left; 1 is ink. An event is kind × 16 777 216 + value. Kind 1 is a key pressed, 2 released (the value is a
Windows-1254 character; 1 left, 2 right, 3 up, 4 down, 5 run, 8 backspace, 9 tab, 10 enter, 27 escape, 127 delete forward). Kind 3 is a finger
touching, 4 moving, 5 leaving (the value is 4096x + y).

**8. Waking.** First a small program wakes up and opens the compressed text; then the compiler compiles the whole
computer from its source. The first page comes after about a billion instructions. If it does not come, one of your
instructions is wrong: look at KESİR, BÖL and the shifts first. The computer tells you the rest; this page is in there
too, and so is every line of the machine.
