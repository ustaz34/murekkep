<p align="right"><a href="../kalem.md">Türkçe (the original)</a></p>

# Kalem

Kalem ("pen") is the language of the Mürekkep machine: small, Turkish, indented. Its compiler is written in
Kalem too ([`kaynak/derleyici.kalem`](../../kaynak/derleyici.kalem)) and produces machine instructions
directly, in one pass.

```
# İlk program                              # First program
iş selamla(ad, kaç)                        # job greet(name, how many)
    döngü i = 0 .. kaç                     #     loop i = 0 .. how many
        yaz "{i + 1}. Merhaba {ad:metin}!" #         write "{i + 1}. Hello {name:text}!"

selamla("dünya", 3)                        # greet("world", 3)
```

The words of the language, sixteen in all:

| Kalem | in English | | Kalem | in English |
|---|---|---|---|---|
| `iş` | job: a function | | `yaz` | write: print |
| `dön` | return | | `adım` | step |
| `eğer` · `yoksa` | if · else | | `ve` · `veya` · `değil` | and · or · not |
| `döngü` | loop | | `aygıt` | device |
| `çık` · `geç` | break · continue | | `kopyala` | copy |
| `sabit` | constant | | `doldur` | fill |

## Values

There is one type: **the 32-bit signed integer.** Text, array, job, true, false: everything is a number;
texts and arrays are the addresses where they lie in memory. Bits that overflow are lost.

| written | meaning |
|---|---|
| `42`, `0x2A` | integer |
| `'A'`, `'\n'` | the code of a letter (Windows-1254) |
| `3.14` | 16.16 fixed-point number: 3.14 × 65536, rounded to the nearest (the first 8 digits after the point count) |
| `"metin"` | letters ending in a 0 byte; the value is the address of the first letter |
| `[1, 2, 3]` | four-byte words, laid down at compile time; the value is the address of the first |

Inside a text, `\n` is a line end, `\"` a quote, `\\` a backslash and `\{` a brace. `\A`, `\B`, … `\_` are the
symbols numbered 1 to 31 of the typefaces (`\A` left arrow, `\B` right arrow, `\E` run …; `\|` is 28).

## Names

**Proper names begin with a capital letter.** Every reader of Turkish knows a proper name by its capital; in
Kalem, too, a name that begins with a capital is a **global** variable (or a constant), visible everywhere. A
name that begins with a small letter is **local**: it lives only in the block in which it was given a value.
The names of jobs begin with a small letter and can be called from anywhere.

A variable is born where it gets its first value; there is nothing to declare. Global variables are 0 at the
start of the program. A job can be called before its definition.

```
Puan = 0                 # global (score)
sabit EN = 360, BOY = 512
iş artır(kaç): Puan += kaç
```

## Statements

A block is written after a colon on the same line (statements separated by `;`) or on the following lines,
indented further. `#` starts a comment that runs to the end of the line. Inside brackets a statement goes on
even if the line ends.

```
x = 5                          x += 2      (with + - * / % & | ^ << >> >>> *. /.)
dizi[i] = 7                    four-byte word:  the address is dizi + 4·i
metin{i} = 'a'                 byte:            the address is metin + i

eğer x > 5: yaz "büyük"
yoksa eğer x == 5: yaz "beş"
yoksa
    yaz "küçük"

döngü                          for ever
döngü x > 0                    while the condition is true
döngü i = 0 .. 10              i = 0, 1, … 9   (the last number is not included)
döngü i = 9 .. -1 adım -1      i = 9, 8, … 0   (the step is a constant)
çık                            leave the loop
geç                            go on with the next turn

iş topla(a, b)                 definition of a job (only at the outermost level)
    dön a + b                  without "dön", or with a bare one, a job returns 0
```

`eğer condition: … yoksa: …` can also be written on one line; a block on one line cannot open an indented one.

The counter of a loop is always a new local variable. Its first and last values are computed once, on entering
the loop: a length that changes inside makes the loop neither longer nor shorter. The value of a constant must be
known at compile time, and a constant is defined before it is used; `ve`, `veya`, `/.` and calls take no part in
constant expressions.

## yaz

`yaz` writes on the page. Inside its text, `{expression}` is written as a number and `{expression:format}` by
the job `yaz_format`; the ready-made formats are `metin` (text), `harf` (letter), `kesir` (fixed-point),
`onaltılık` (hexadecimal) and `roma` (Roman numerals). To add a format of your own, define a job `yaz_name(value)`. Several things can be
written, separated by commas; a comma at the end keeps the pen on the same line. The expression inside the braces
cannot contain a quoted text.

```
yaz "{ad:metin}: {puan} puan, {hız:kesir} m/s"
yaz 3 + 4
yaz "Adın ne? ",
```

## Operators (from loose to tight)

| | |
|---|---|
| `veya` | the left one unless it is 0, otherwise the right one |
| `ve` | 0 if the left one is 0, otherwise the right one |
| `değil` | 1 if it is 0, otherwise 0 |
| `== != < > <= >=` | 1 or 0 |
| `\|` · `^` · `&` | bitwise or · exclusive or · and |
| `<< >> >>>` | shifts; `>>` keeps the sign, `>>>` brings in 0 from the left |
| `+ -` | |
| `* / %` · `*. /.` | division cuts towards zero, division by 0 gives 0 · fixed-point multiplication `(a·b) >> 16` and division |
| `-x ~x` | |
| `a[i] a{i} f(x)` | word, byte, call |

Operators of the same tightness group from left to right, and values are computed from left to right.
`a[i] += f()` first reads the old value, then calls `f`.

`x *. y` multiplies two fixed-point numbers; if one of them is a plain integer, so is the result:
`100 *. 0.5 = 50`.

The name of a job without parentheses is the address of that job; a job held in a variable is called as `f(x)`.

## Straight to the machine

- `aygıt(no, s0, s1, s2)` asks a device of the machine ([`machine.md`](machine.md)); `no` is a constant.
- `kopyala(target, source, length)` and `doldur(target, byte, length)` do memory work in one instruction.

## On top of the system

A program written in Defter is compiled on top of the running system: it can call every job of the system and read
and change its global variables. If the program gives a job or a constant a name that the system uses, its own is
valid everywhere in the program; the system goes on using its own. Global variables are shared: `Tuş` or `Boş` is
the variable of the system. When the program ends, the system returns to its old state.

## Limits

At most 99 nested blocks or brackets, 200 local variables in a job, 3,568 global variables, 16,000 items in an array,
53,248 words of code, 224 KB of texts and arrays. A program that exceeds one of them does not compile, and the
message says which.

## Grammar

```
program   = { line }
line      = statement { ";" statement } NEWLINE
statement = "iş" name "(" [ name { "," name } ] ")" block
          | "sabit" Name "=" expr { "," Name "=" expr }
          | "eğer" expr block { "yoksa" "eğer" expr block } [ "yoksa" block ]
          | "döngü" [ expr | name "=" expr ".." expr [ "adım" expr ] ] block
          | "dön" [ expr ] | "çık" | "geç"
          | "yaz" expr { "," expr } [ "," ]
          | place ( "=" | operator "=" ) expr
          | call
block     = ":" statement { ";" statement } | NEWLINE INDENT { line } DEDENT
place     = name | primary "[" expr "]" | primary "{" expr "}"
primary   = NUMBER | TEXT | name | "(" expr ")" | "[" [ expr { "," expr } ] "]"
          | primary ( "[" expr "]" | "{" expr "}" | "(" [ expr { "," expr } ] ")" )
```

A comment line of the form `#: name` says that a new file begins; line numbers in error messages are counted
from there.
