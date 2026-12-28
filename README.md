# Woven

Words and characters, woven with themselves. Type something that matters to you, watch it become cloth, and hear what it sounds like. Then add your square to the quilt.

## How words become cloth

Your words are woven with themselves. They run along the bottom as upright strings and up the side as crosswise threads, so every letter meets every other. Then the square is mirrored.

| Which letters meet | What you see |
| --- | --- |
| The same letter | a solid square of colour |
| Two vowels, or two consonants | diagonal lines |
| A vowel and a consonant | the pale string on top |

- **The long solid diagonals** are the words meeting themselves. Other solid squares are letters that repeat.
- **Vowels** are warm colours and **consonants** are cool.
- **Spaces and punctuation** leave openings in the cloth and rests in the music.

### Chinese characters

A character has three layers.

- **The radical gives the main colour**, following the 214 radicals of the Kangxi dictionary 康熙字典: water is blue, wood green, fire red, earth ochre, metal pale, and other radicals have colours of their own. Simplified characters use the radical of their traditional form.
- **The parts divide the cloth.** 然 is 肰 over 灬. The split follows 說文解字, the first dictionary to explain how characters are built (about 100 CE), and the loom quotes it: 从火肰聲. Where that dictionary leaves a character out, or explains an older form that no longer fits, the split follows the modern shape. Where a part meets itself, its colour comes forward. Where two parts of one character meet, colour and silk share the surface. Between different characters, the pale strings come forward. Forms of the same part count as one, so 氵 and 水 match.
- **Each stroke weaves the way it is written:**

| Stroke | Weave |
| --- | --- |
| 横 | level lines |
| 竖 | upright lines |
| 撇, 捺 | diagonals leaning opposite ways |
| 点 | small dots |
| 提 | a steeper slant |
| 折, 钩 | corners and hooks |

The cloth shows how a character is built and makes no claim about what it means. About 9,500 simplified and traditional characters are covered.

The same words always make the same cloth. Capital letters make no difference.

## Playing it

The strings are modelled in code on the guqin 古琴 and the guzheng 古筝, not recorded, and tuned to one five-note scale. The guqin takes the low, open notes and the guzheng most of the melody. Each kind of brushstroke, or each letter, picks the note. Each part of a character, or each word, has its own touch: pressed, repeated, low and open, falling, or ringing as a harmonic. When a part returns, its tune returns with high and low traded.

The radical stays low while the other parts of a character sing above it, and vowels sing above consonants. Each stroke has its own length, with a breath between parts. The more strokes a character has, or the longer a word is, the quicker it moves.

- **Brush the bare loom.** The pearl dots on the left mark where the harmonics are.
- **Typing** weaves and sounds each letter as you go, and backspace unweaves it. Your typing rhythm is kept in the music.
- **Point at the finished cloth** to see what meets there, and brush it to play it.
- **Click a stripe** and it keeps playing. Click more to layer them: phrases have different lengths, so they keep falling together in new ways.
- **Let it play** performs the whole cloth as a piece. It goes through your words, then turns round and comes back, as the cloth mirrors itself.

## Privacy

Your words stay in your browser. A link or a quilt square holds the pattern and your typing rhythm, not the words. Because the pattern shows which letters repeat, someone patient could work the words out, like a cryptogram. Don't weave a real secret.

## Adding a square

The quilt opens with samples that show their words. Everyone else's squares stay unlabelled.

Weave something, choose **Share** and then **Add to the quilt**, and post the GitHub issue it opens. Once the owner approves it, your square is sewn in. The issue shows your GitHub name.

## Running your own

Open `index.html`; there is nothing to install. To host it:

1. Push these files to a GitHub repository, including the `.github` folder.
2. In Settings, Pages, deploy from the `main` branch.
3. Create an issue label called `quilt`. Putting it on a square's issue adds that square to `quilt.js`.

On a custom domain, set `REPO` at the top of `woven.js`.

## Credits

The explanations of characters come from 說文解字, in the edition of [shuowen.org](https://github.com/shuowenjiezi/shuowen), under the Apache License 2.0; see `licenses/APACHE-2.0.txt`. Modern shapes, and which stroke belongs to which part, come from [Make Me a Hanzi](https://github.com/skishore/makemeahanzi), based on Unihan and CJKlib. `parts.js` is under the GNU LGPL, version 3 or later; see `licenses`.

Radicals come from the [Unicode Han Database](https://www.unicode.org/charts/unihan.html), under the Unicode License v3; see `licenses/UNICODE.txt`.

Stroke order comes from [cnchar](https://github.com/theajack/cnchar) by theajack, under the MIT License.
