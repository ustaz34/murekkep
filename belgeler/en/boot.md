# From paper to screen

You take a picture of an A4 sheet, and a few seconds later there is a computer in front of you. This
page tells what happened in between, start to finish. It assumes nothing; each step ends with a link to
the real specification for those who want it. ([Türkçesi](../uyanis.md))

## 1. A dot

There are 503,282 dots on the paper. All of them sit in the 0.22 mm cells of an invisible grid. A cell
either has a dot or it does not: 1 if it does, 0 if it does not. Eight cells in a row make a byte.

The size of a dot says nothing. That is where the engraving comes from: large dots are printed in the
dark parts, small ones in the light parts. To erase the cuttlefish you would not have to erase the
computer; making the dots equal would do.

<img src="../resim/buyutec.png" alt="Part of the sheet with a lens over it. In the lens there are large and small dots and a frame around eight cells.">

The reader first looks for the rings in the corners of the leaves. Four of them give the position of a
leaf, and the thick dots scattered in between tell how the paper is bent. Then it looks at the middle
of every cell and asks: ink or paper? *Specification: [the paper format](paper.md).*

## 2. Stains and tears

A photograph is always a little wrong: a shadow falls, coffee is spilled, a corner is missing. So the
paper has two separate safety nets.

The bytes are divided into blocks of 255. 56 bytes of each block are computed from the others;
even if 28 bytes of a block are misread, the right ones are found. The bytes of a block do not
stand next to each other, they are scattered all over the leaf. A stain does not wipe out a block, it
takes one or two bytes from each of many.

The paper has four leaves, and the fourth is computed from the other three. Any one of the leaves can
be torn off and thrown away.

## 3. A single number

Put side by side, the bytes of three leaves make a sequence of 69,200 bytes. The first 496 of
them are a small program: the seed. The rest is a single number, a fraction between 0 and 1 with
549,632 binary digits.

The whole source code of the computer is in that number. To see how, let us play a game. You have a
strip of paper. The next letter is either an “a” or it is not; you cut the strip somewhere, giving the
left part to “a” and the right part to everything else. Whichever it is, you keep that part, throw the
other away, and cut what is left again for the next letter. In the end you hold a very thin strip. Any
number picked from inside that strip tells all the cuts, which is to say the whole text.

If you cut the strip in the middle, every decision costs one digit. But if you are almost certain that
an “a” is coming, you give it ninety-nine per cent of the strip; when it does come, the strip hardly
shrinks and no digits are spent. Whoever guesses well writes short.

## 4. A guess

The guessing is done by a small model made of thirteen experts. One of them looks at the last three
letters, one at the word that is still unfinished, one at the letter at the same place in the line
above, one at how many brackets are open. Each has something to say about the next letter; what they say
is weighed and added up. The weight of whoever was right goes up. The experts
start out knowing nothing: they learn both Turkish and Kalem from the letters they have unpacked.

<img src="../resim/bedel.png" alt="A few lines of the source code; under each letter is a bar as long as the room the letter takes on paper.">

The bars under the letters show how many dots each letter takes on the paper. The beginning of a word is
expensive and the rest is cheap. On average a letter takes 1.8 dots. This is how the 288,850
letters of the source, comments included, come down to 64,122 bytes.
*Source: [`kaynak/model.kalem`](../../kaynak/model.kalem), in Turkish.*

## 5. The seed

When the machine wakes up, there is nothing in its memory but the bytes from the paper, and it starts at
the instruction at address 0. The seed is there. All it does is play the game above backwards: it looks
at the number, finds which part it falls in and writes the letter.

But the seed is no great guesser; thirteen experts do not fit in 496 bytes. So it wakes up in two
steps. First it unpacks the beginning of the number with a simple guess of its own, and what comes out,
1,170 bytes on paper, is the program of the thirteen experts. They unpack all the rest. The whole
thing takes 1.3 billion instructions, four or five seconds on a laptop. While you wait, you can see the
unpacked memory streaming down the screen.

The machine code of the compiler comes out of the end of the number. Only three things on the paper are
already compiled: the seed, the model and the compiler. The source of all three is on the paper too.

## 6. The compiler

The compiler reads all the source from beginning to end and turns it into machine code: fonts, drawing,
sound, pages, apps. 6,486 lines, in less than a second. Then it runs the last line, and a drop of ink
falls on the cover.

The source of the compiler itself is among those lines. So the running system has compiled its own
compiler too, and the code it gets is, byte for byte, the code that came from the paper;
[a test](../../testler/sabitnokta.test.mjs) checks this.

## 7. The press

Now you are inside. In Kâtip, the editor, you can change any line of the system, compile it and go on.
When you touch “Bu bilgisayarı bas” (print this computer) in Matbaa, the press, the road runs backwards.
The computer compiles its compiler, compresses its source, computes the repair bytes, draws the
engraving and puts the dots on paper one by one. If you have changed nothing, the sheet that comes out is
the one you started with, dot for dot.

Take its picture; go back to step one.

## See for yourself

On the [X-ray](https://ustaz34.github.io/murekkep/rontgen.html) page you can touch any dot on the sheet and see which letters of
which line it carries.
