<p align="right"><a href="../makine.md">Türkçe (the original)</a></p>

# The Mürekkep machine (version 1)

This is the complete description of the machine. There are no rules other than the ones written here;
anything that does what is written here is a Mürekkep machine. The names of the instructions and devices
are Turkish; they are only names, the numbers are what counts.

## Parts

- **Memory:** 2²³ bytes (8 MiB), addressed from 0. Every address is taken mod 2²³. Four-byte words are
  little-endian (lowest byte first) and always live at a multiple of 4; the last two bits of a word
  address are ignored.
- **Registers:** a separate array of 65,536 words, and a starting point `f` in it. Below, `r[i]` is
  element number `f + i` of that array.
- **Return stack:** pairs of `(pc, f)`.
- **pc:** the address of the next instruction.

All numbers have 32 bits; bits that overflow are lost. Comparison, division, `KESİR` and `SAĞA` treat
numbers as signed (two's complement).

**Power-on.** Memory and registers are zero. The data to be booted is placed in memory starting at address
0; `f = 0`, `pc = 0`, and the stack is empty.

## Instructions

Every instruction is four bytes: `k a b c`. The low 5 bits of `k` are the number of the instruction, its
highest bit is the **literal flag**, and the other two are unused. An instruction is read, `pc` advances by
4, then the instruction is carried out. Shorthand:

- `x = r[b]`
- `y = r[c]`; if the literal flag is set, `y` is `c` itself, as a signed byte (−128 … 127)
- `n = b + 256·c`, signed 16 bits; `u = b + 256·c`, unsigned

| no | name | meaning | what it does |
|---:|---|---|---|
| 0 | AYGIT | device | `r[a] =` the answer of device `c` (the question is `r[b], r[b+1], …`) |
| 1 | AL | take | `r[a] = n` |
| 2 | UZUN | long | `r[a] =` the word at pc; `pc += 4` |
| 3 | TOPLA | add | `r[a] = x + y` |
| 4 | ÇIKAR | subtract | `r[a] = x − y` |
| 5 | ÇARP | multiply | `r[a] = x · y` |
| 6 | BÖL | divide | `r[a] = x / y`, rounded toward zero; 0 if `y = 0` |
| 7 | KALAN | remainder | `r[a] = x − y · (x / y)`; 0 if `y = 0` |
| 8 | KESİR | fraction | `r[a] = ⌊x · y / 65536⌋`, with a 64-bit product |
| 9 | VE | and | `r[a] = x ∧ y` |
| 10 | VEYA | or | `r[a] = x ∨ y` |
| 11 | AYRI | xor | `r[a] = x ⊕ y` |
| 12 | SOLA | left | `r[a] = x << (y mod 32)` |
| 13 | SAĞA | right | `r[a] = x >> (y mod 32)`, keeping the sign |
| 14 | İNDİR | lower | `r[a] = x >> (y mod 32)`, zeros come in from the left |
| 15 | EŞİT | equal | `r[a] = 1` if `x = y`, otherwise 0 |
| 16 | KÜÇÜK | less | `r[a] = 1` if `x < y`, otherwise 0 |
| 17 | ENÇOK | at most | `r[a] = 1` if `x ≤ y`, otherwise 0 |
| 18 | OKU | read | `r[a] =` the byte at address `x + y` (0 … 255) |
| 19 | YAZ | write | the low byte of `r[a]` goes to address `x + y` |
| 20 | OKU4 | read word | `r[a] =` the word at address `x + 4y` |
| 21 | YAZ4 | write word | `r[a]` goes to address `x + 4y` |
| 22 | GENELDEN | from a global | `r[a] =` the word at address `4u` |
| 23 | GENELE | to a global | `r[a]` goes to address `4u` |
| 24 | GİT | go | `pc += 4n` |
| 25 | SIFIRSA | if zero | if `r[a] = 0`, `pc += 4n` |
| 26 | DOLUYSA | if not zero | if `r[a] ≠ 0`, `pc += 4n` |
| 27 | ÇAĞIR | call | push `(pc, f)`; `f += a`; `pc = 4u` |
| 28 | ÇAĞIRT | call through | push `(pc, f)`; `f += a`; `pc = 4 · (r[b] mod 65536)` (`r[b]` is read with the old `f`) |
| 29 | DÖN | return | `r[0] = y`; pop `(pc, f)`; if the stack is empty, stop |
| 30 | KOPYALA | copy | `r[c]` bytes from address `r[b]` to address `r[a]`; correct even if the regions overlap |
| 31 | DOLDUR | fill | the low byte of `r[b]` into `r[c]` bytes starting at address `r[a]` |

If the length given to `KOPYALA`, `DOLDUR` or a device is zero or negative, nothing happens; the part that
would run past the end of memory is not done. (These instructions do not use the literal flag.)

A caller puts the arguments into `r[a], r[a+1], …`; the function sees them as `r[0], r[1], …` and leaves its
answer in `r[0]`, which is the caller's `r[a]`.

**Interrupts.** When the user presses the stop key (cause 1), or when the stack grows past 4096 pairs or `f`
past 65,024 (cause 2): if the word at address 4 is 0, the machine stops; otherwise the stack is emptied,
`f = 0`, `r[0] =` the cause, and `pc = 4 ·` (that word mod 65536).

## Devices

`AYGIT a b c`: `s₀ = r[b]`, `s₁ = r[b+1]`, `s₂ = r[b+2]` carry the question, `r[a]` the answer. Unknown
devices and unknown questions answer 0, and so do the devices whose answer is not mentioned below. Devices 1
and 3 are enough to boot everything.

| c | device | meaning | what it does |
|---:|---|---|---|
| 0 | DUR | stop | the machine stops |
| 1 | EKRAN | screen | show the picture at address `s₀` and wait for the next refresh; answer: milliseconds since power-on |
| 2 | SAAT | clock | `s₀ = 0`: milliseconds since power-on; 1: days since 1 January 1970 (local); 2: milliseconds since midnight |
| 3 | OLAY | event | the oldest waiting event, or 0 |
| 4 | SES | sound | append the `s₁` samples at address `s₀` to the queue; answer: samples waiting in the queue |
| 5 | DAMLA | drop | a drop of ink with diameter `s₂` at `(s₀, s₁)` on the paper (unit 1/100 mm; a negative diameter is paper-coloured); `s₂ = 0`: eject the sheet, which is `s₀ × s₁` |
| 6 | TARA | scan | have an extra leaf read and put its data at address `s₀` (at most `s₁` bytes); answer: its length, 0 if cancelled |
| 7 | SAKLA | keep | store the `s₁` bytes at address `s₀` permanently |
| 8 | GETİR | fetch | put what was stored at address `s₀` (at most `s₁` bytes); answer: the number of bytes put there |
| 9 | KLAVYE | keyboard | `s₀ = 1`: open the on-screen keyboard, 0: close it; answer: how many rows of the screen stay visible |
| 10 | GÜNLÜK | log | write the character `s₀` to the side output |

The **screen** has 360 × 512 dots, one bit per dot: 1 is ink, 0 is paper. A row is 48 bytes (the leftmost 360
dots are visible), 24,576 bytes in all. The lowest bit of a byte is the leftmost dot.

**Sound** is 22,050 samples per second, one channel; every sample is a word between −32,768 and 32,767.

An **event** is `kind · 2²⁴ + value`:

| kind | event | value |
|---:|---|---|
| 1 | key pressed | character |
| 2 | key released | character |
| 3, 4, 5 | finger down, moved, up | `4096 · x + y` |
| 6 | the device was tilted | `4096 · (right + 2048) + (forward + 2048)`, in 1/10 degree |
| 7 | character typed together with the control key | character |

**Characters** are Windows-1254 codes. Special keys: 1 left, 2 right, 3 up, 4 down, 5 run, 8 backspace,
9 tab, 10 enter, 27 escape, 127 delete.
