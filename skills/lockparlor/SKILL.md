---
name: lockparlor
description: Write a printable escape room to play at home, with puzzles that are always correct and a game that is proven solvable. Use when someone asks for an escape room, a puzzle hunt, a treasure hunt with codes, a mystery game for a birthday, a family afternoon, a date night or an office farewell.
license: MIT
---

# lockparlor

You write the story, the locks and the hiding places in a JSON recipe. The lockparlor program makes every puzzle from the codes, plays the whole game to prove that it can be won, and makes the pages to print and play. Don't write ciphers, mazes or riddles with codes yourself.

## Steps

1. Ask who plays, how old they are and what their home is like, unless you already know.
2. Write the recipe to a file such as `game.json`, following the guide below.
3. Run `node <lockparlor folder>/bin/lockparlor.mjs make game.json --picture`. The lockparlor folder is two levels above this file.
4. If it lists problems, fix the recipe and run it again.
5. With `--picture` it also saves a PNG map of the game with every puzzle. Look at it if you can.
6. Give the host the first HTML page (it has the answers, and prints everything), and tell them that the page ending in `-players.html` is the lock screen for the players. Don't show codes to anyone who wants to play.

## Recipe guide

lockparlor turns a recipe into an escape room at home: printed puzzles to hide, envelopes with signs on them, and a lock screen for a phone. You write the story, the locks with their codes, and which puzzle gives which code. lockparlor makes every puzzle itself from the code, so NEVER write a cipher, a maze or a riddle that hides the code yourself. Then it plays the whole game to prove that it can be won.

HOW PEOPLE PLAY
- Some papers are hidden around the home. Players find them, solve the puzzles and type the codes into the lock screen.
- Every lock has an envelope with the same name, lying in plain sight. When the lock is open, the players may open that envelope. It holds the papers you put "in" that lock.
- The LAST lock in the list is the end of the game. All other locks must hold something that is needed later.

THE RECIPE
- "name" up to 40 letters, "line" one funny sentence. "age": kids, family, grown-ups (kids means 6 to 9). "mood" colors the parlor: wine, forest, midnight, seaside, candy, office. "portrait", who hangs on the wall: mouse, cheese, cat, ghost, fish, balloon, cake, cup, book, hat, umbrella, plant, sock, spider, duck, boat, rocket, banana, key, crown.
- "story": what the players hear at the start, 40 to 90 words. "ending": the funny or warm surprise at the end, 30 to 70 words.
- "minutes": the countdown, only if the person asked for a time. Otherwise leave it out and lockparlor works it out.
- "locks": 2 to 6. Three is right for kids and for a first try, four or five for an evening. Each has an "id", a "name" up to 34 letters, a "code" of 3 to 8 numbers OR letters (a word that fits the story, only A to Z), and "opens": one or two sentences people read when it opens.
- "clues": the puzzles.

EACH CLUE
- "name", "story" (one funny sentence printed on it), "lock": the id of the lock it helps to open.
- "place": where the host hides it at home, such as "under a sofa cushion". Or "in": the id of the lock whose envelope holds it. With both, the envelope tells the players to look in that place.
- "gives": which part of the code it gives. Leave it out if the lock has only one clue. With two or three clues for one lock, the parts must join up to the code in the order of the list: "836" and "174" for 836174.
- "puzzle", one of:
  mirror: mirror writing. Gives up to 5 numbers or 8 letters. Not for words made only of A H I M O T U V W X Y, which can be read both ways.
  fold: a word in two halves that meet when the paper is folded. Up to 8 numbers or 8 letters.
  pieces: a picture of the code, cut into pieces. Up to 6 numbers or 6 letters.
  maze: the right way passes the code. Up to 6 numbers or 6 letters. "things": who walks, and to what, such as ["duck", "cake"].
  count: how many cats, how many cups? Up to 5 numbers, no letters and no 0. "things": what to count, one for each number.
  symbols: a message in secret symbols, with a printed key. Up to 5 numbers or 8 letters.
  window: a square full of letters or numbers, and a card with windows that shows the right ones. Up to 6 numbers or 6 letters.
  wheel: a message for a decoder wheel. The hardest. Not for kids. Up to 4 numbers or 8 letters.
- symbols, window and wheel have a second part (the key, the card, the wheel). "tool_in" or "tool_place" puts it somewhere else than the clue, so that two finds belong together. Use each of these three once at most.
- "says", for mirror, symbols and wheel: a short secret message of 2 to 5 words before the code. No numbers in it. The code is added for you.
- "things" can be: mouse, cheese, cat, ghost, fish, balloon, cake, cup, book, hat, umbrella, plant, sock, spider, duck, boat, rocket, banana, key, crown.
- "hint": optional, one sentence in the spirit of the story.

RULES THAT ARE CHECKED
- At least one clue can be found at the start. Better two or three, so everybody has something to do.
- Every lock has a clue, every clue has a lock, nothing is locked behind itself, and every lock but the last has a clue or a tool "in" it.
- No code may appear in any text that people read before that lock is open: not in the name, the story, a clue or an earlier "opens". So don't choose a code word that you also use in the story.
- Every lock has a different code.
- Hiding places are safe and easy to reach in any normal home: cushions, books, curtains, shoes, coat pockets, under a table. Never near heat, plugs, medicine, cleaning things, sharp things, water or outside, and never high up. Nobody climbs, lights anything or gets locked in.

WHAT MAKES IT GOOD
- One silly mystery with one culprit, clear from the first sentence. The ending solves it with a twist.
- Every lock is a thing in the story, not "Lock 1". Every "opens" moves the story on.
- Use the real people, pets and rooms the person told you about. Be kind to them.
- Use different kinds of puzzle, easy ones first. Mix number codes and word codes.

## Example

```json
{
  "name": "The parrot knows",
  "line": "He saw who took the biscuits. He wants a lawyer.",
  "age": "family",
  "mood": "forest",
  "portrait": "duck",
  "story": "The biscuit tin is empty and the parrot has stopped talking. Before he went quiet he locked up the evidence. Open his three locks, and be nice about it, because he bites.",
  "ending": "The evidence is a photo of all of you, eating biscuits, last night, laughing. The parrot rests his case. There is a new packet behind the sofa.",
  "locks": [
    { "id": "cage", "name": "The bird cage", "code": "472", "opens": "The cage swings open. A card full of little windows flutters out." },
    { "id": "drawer", "name": "The sticky drawer", "code": "HONEY", "opens": "It opens with a slurp. Do not ask." },
    { "id": "tin", "name": "The biscuit tin", "code": "836174", "opens": "The lid goes plop." }
  ],
  "clues": [
    { "name": "What the parrot saw", "puzzle": "count", "lock": "cage", "place": "under a sofa cushion", "things": ["cup", "book", "cat"], "story": "He counted everything on the table. Twice." },
    { "name": "A sticky letter", "puzzle": "mirror", "lock": "drawer", "place": "inside a picture book", "says": "ask the bear", "story": "Somebody wrote this while looking at themselves." },
    { "name": "Crumbs everywhere", "puzzle": "window", "lock": "tin", "gives": "836", "in": "drawer", "tool_in": "cage", "story": "Most of these numbers are only crumbs." },
    { "name": "The long way to the tin", "puzzle": "maze", "lock": "tin", "gives": "174", "in": "drawer", "place": "behind a curtain", "things": ["mouse", "cheese"], "story": "This is how you get there without a creaking floor." }
  ]
}
```
