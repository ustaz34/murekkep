<p align="right"><a href="../yaprak.md">Türkçe (the original)</a></p>

# Yaprak: how bytes are written on paper (version 1)

A **yaprak** ("leaf") is a rectangle the size of a postcard, full of dots, and it carries about 23 KB. Four of
them fit on an A4 sheet (2 × 2). On the sheet of Mürekkep three leaves are data and the fourth is parity; if any
one of them is lost, the computer still boots. This page is enough both for printing a leaf and for reading one.

## 1. The grid

A leaf is a grid of square **cells**. It is `S = 28·m + 5` cells wide and `T = 28·n + 5` cells high. Cells are
named by column `x = 0..S−1` (left to right) and row `y = 0..T−1` (top to bottom). At least 4 cells around the
grid stay empty.

The format does not depend on the printed size: the same leaf can be printed large or small, or shown on a
screen. The sizes Mürekkep uses:

| | m × n | cell | leaf | repair | carries |
|---|---|---|---|---|---:|
| the four leaves of the A4 sheet | 15 × 21 | 0.22 mm | 93.5 × 130.5 mm | p = 56 | 23,482 bytes |
| a leaf shown on the screen | 6 × 8 | 2 pixels | 346 × 458 pixels | p = 48 | 3,519 bytes |

The measures below are in **steps**: a step is the distance between two cells.

Three kinds of marks occupy some of the cells:

- **Eye** (in the four corners). Three nested discs inside the 16 × 16 cells of a corner, centred in the middle
  of the 7th cell counted inwards from the corner (cell (7, 7) at the top left): a black one, 15 cells across, a
  white one of 75/7 cells and a black one of 45/7 cells. On every line through the centre the black, white,
  black, white, black lengths are in the ratio 1:1:3:1:1.
- **Stud** (alignment mark). Their centres are the cells `(2 + 28i, 2 + 28j)`, `i = 0..m`, `j = 0..n`; the four in
  the corners are missing, the eyes stand there. A stud occupies 5 × 5 cells: a black drop 3 cells across in the
  middle, emptiness around it.
- All remaining cells are **data cells**, numbered from 0 row by row, left to right, top to bottom. There are
  `N = S·T − 4·256 − 25·((m+1)(n+1) − 4)` of them.

A **drop** printed in the middle of a data cell means 1, emptiness means 0.

## 2. The size of a drop, and the picture on the page

The size of a drop does not touch the data; a reader looks only at the middle of the cell. So it is free to show a
**picture**: where the picture is dark the drop grows, where it is light the drop shrinks, between 18/28 and 35/28
of a cell: `diameter = (18 + ⌊17 · darkness / 255⌋) · step / 28` (darkness 0..255). A leaf carries data and is an
engraving at the same time; the four leaves of the sheet form one picture.

Drops are printed one over another in this order: the four eyes (top left, top right, bottom left, bottom right; each
a black drop `15a` across, a white one `⌊75a/7⌋` and a black one `⌊45a/7⌋`, where `a` is the step), the studs row by
row (`3a`), the data drops row by row. A white drop has the colour of the paper.

On a screen a cell is one pixel, or a whole number of them. A data cell is black if it is 1; a pixel at `(dx, dy)` from
the centre of an eye is black if `d = 196·(dx² + dy²) ≤ 2025` or `5625 < d ≤ 11025`; the middle 3 × 3 pixels of a stud
are black.

## 3. The imprint

The imprint (**künye**) has 16 bytes:

| byte | content |
|---|---|
| 0–1 | `4D DC` ("MÜ" in Windows-1254) |
| 2 | version = 1 |
| 3 | kind: 0 = a computer that can be booted, 1 = an extra leaf (a file) |
| 4 | number of the leaf, from 0; parity leaves come last |
| 5 | number of data leaves, `D` |
| 6 | number of parity leaves, `E` (0, 1 or 2) |
| 7 | repair bytes per block, `p` |
| 8–11 | length of the whole data (little-endian) |
| 12–15 | CRC-32 of the whole data (little-endian) |

48 repair bytes are added to it (Reed–Solomon, below): 64 bytes, 512 bits. These are spread over the page: with
`q = ⌊N / 512⌋`, bit number `k` of the imprint is in data cell number `k·q`. The imprint is not masked.

## 4. The body

The data cells that are not taken by the imprint carry the bits of the body, in order. The **lowest bit of every
byte comes first** (leftmost).

- The body holds `C = ⌊(N − 512) / 8⌋` bytes in `B = ⌊C / 255⌋` blocks.
- Every block is a Reed–Solomon word of 255 bytes: `k = 255 − p` data bytes, then `p` repair bytes.
- Byte number `j` of the body is byte number `⌊j / B⌋` of block number `j mod B` (`j = 0 .. 255·B − 1`). As a
  consequence the first `k·B` bytes of the body are exactly the data of the leaf, in order; the repair bytes
  follow. Someone who knows nothing of the mathematics can still read a clean page with a magnifying glass.
- Leftover cells are filled with 0 bits (masked like the rest).

**Mask.** To keep black and white in balance every byte of the body is XORed with a mask byte: `s = 1206`; for each
byte `s = (s · 1103515245 + 12345) mod 2^31`, and the mask byte is `⌊s / 65536⌋ mod 256`. (1206 is the year in
which al-Jazari finished his book of machines.)

**Reed–Solomon.** GF(256) with the reduction polynomial `x^8 + x^4 + x^3 + x^2 + 1` (0x11D) and the generator
`α = 2`. The generator polynomial is `(x − α^0)(x − α^1)…(x − α^(p−1))`. The first byte of a word is the coefficient
of the highest power; the repair bytes are `data(x)·x^p mod g(x)`. Check: for `20 5B 0B 78 D1 72 DC 4D 43 40 EC 11 EC
11 EC 11` with `p = 10` the repair bytes are `C4 23 27 77 EB D7 E7 E2 5D 17`.

## 5. Joining leaves

The whole data is cut into `D` pieces of `k·B` bytes (the last one filled up with zeros); piece number `i` is written
on leaf number `i`. The parity leaves are computed from the pieces, byte by byte:

- first parity leaf: the XOR of all pieces,
- second parity leaf: `Σ α^i · piece_i` in GF(256).

So the whole data comes back even if `E` leaves are lost.

## 6. Reading

1. Find the four eyes in the photograph (1:1:3:1:1 in every direction).
2. From the four centres build a rough projection; look for the studs one by one and correct their places. Paper
   does not lie flat, it bends; the studs measure the bend.
3. Measure the brightness in the middle of every cell and compare it with the average around it: dark means 1.
4. Read the imprint (the page may be upside down or mirrored: try all eight orientations), collect the body, take
   off the mask, repair the blocks, join the leaves, check the CRC.
5. If the kind is 0, put the data at address 0 of the memory and start the [machine](machine.md).
