# lockparlor

**Lock a message behind puzzles and send it to a friend. Or ask any AI for a whole escape room in your own home.**

**[Open lockparlor](https://ravistakumar.github.io/lockparlor/)** on your phone or computer. Nothing to install, no account.

[![A maze is solved, a brass lock springs open and a message comes out: Your present is in the washing machine, Dad. Then someone presses Lock a message, says it is for Maya from Dad, writes that message, keeps the maze and adds a question about their dog. They press Send it, and a friend opens the link, answers the question and draws a way through the maze while the wheels of the lock turn along, until the message is out. Then someone asks an AI for a birthday game with dragons, copies its answer and pastes it back. The page solves the whole game by itself, and the printed sheets slide in.](docs/film.gif)](docs/film.mp4)

<sub>66 seconds, no sound. [Sharper video](docs/film.mp4). The page is real. The chats are mock-ups, and the AI's answer is [one of the examples](examples/dragon.json).</sub>

## Lock a message

1. [Open lockparlor](https://ravistakumar.github.io/lockparlor/) and press **Lock a message**. Say who it is for and who it is from.
2. Write what is locked inside.
3. Pick up to three puzzles: a maze, a jigsaw, things to find, a magic glass or a folded word. Add a question only your friend can answer, if you like.
4. Pick who keeps watch and the color of the room, and press **Done**.
5. Press **Send it**. On a phone, pick who gets it. On a computer the link is copied, so paste it into a message.

Your friend solves the puzzles with a finger. The wheels of the lock turn along, each lock springs open, and behind the last one is your message. There is nothing to print and nothing to install. The message travels inside the link, scrambled, and is never sent to us. It keeps out a peek, not somebody who can program, so don't lock up real secrets.

## A whole escape room at home

Your AI writes the story, the locks and the hiding places. lockparlor makes the puzzles, so they are always correct. Then it plays the whole game itself, from the first paper to the last lock, before you print a single page.

A birthday where the dragon forgot the cake. A flat where somebody ate the cheddar. A colleague who may not leave until the plant forgives her.

### Make one

1. [Open lockparlor](https://ravistakumar.github.io/lockparlor/) and press **A whole escape room at home**.
2. Say who plays, what happened and what your home is like, then tap **ChatGPT**, **Claude** or **Gemini**. Your request is copied and the chat opens: paste it there and send it. Any other chatbot works too. The answer looks like code. That is right: copy all of it.
3. Come back and press **Paste the answer**. If the game can't be won, the page says why and writes the fix request for you.
4. Press **Print the game**, on one side of the paper only. Get scissors and tape. Cut, fold the printed envelopes and fill them, hide the papers. The first sheet tells you what goes where, without giving away a code.
5. Press **Open the lock screen** and hand over your phone or laptop. To use another one, press **Copy the players' link** and open that link there. Look innocent.

The whole app is one file, so you can also keep it: open [`lockparlor.html`](lockparlor.html) here on GitHub, press the download button, and open the saved file on your computer. It works offline. lockparlor itself sends nothing anywhere: the only thing that sees your idea is the chatbot you paste it into.

![A brass padlock turns to 3825 and pops open. Then a board of clues and locks lights up in order until the last lock opens](docs/demo.gif)

## How it works

```mermaid
flowchart TD
    A[Your idea] --> B[Your AI writes<br/>a small recipe]
    B --> C[lockparlor<br/>plays the whole game and proves it can be won]
    C -->|good| D[Print it, hide it, play]
    C -->|a problem| E[A message to paste<br/>back to your AI]
    E --> B
```

## What you get

- **The papers.** Mirror writing, a word that appears when you fold the page, a cut-up picture, a maze, things to count, a card with windows, secret symbols and a decoder wheel.
- **Envelopes.** You need no real padlocks or boxes. Each lock is an envelope with a sign on it, which stays shut until the code is right.
- **The lock screen.** A big brass lock with a countdown, sneaky music, hints in three steps and a finale. If time runs out, nobody has to stop.
- **Or no screen at all.** One sheet is a paper lock: look up each part of your code, and the red letters spell a password, or they don't. It never shows the right code.
- **For the host.** A plan, a hint sheet, and the answers on a separate last page. A4 and Letter both work.

## What "proven" means

lockparlor starts with only the papers you hide around the home. It opens every lock it has the clues for, takes out what is inside, and goes on. A game passes only if:

- every lock opens, in some order, and nothing is locked behind itself,
- every paper is needed, and none is missing,
- the clues for a lock join up to exactly its code, which can be read in only one way,
- no text gives away a code before its time.

The tests solve the printed puzzles again from the drawings alone, and a second solver, written separately, has to agree.

## Who can see what

The page you start with is the host's. It has every answer. **Copy the players' link** (or **Save the players' page**, if you opened the file from your computer) gives a lock screen where the texts and the ending are scrambled with the codes themselves, so nobody finds them by looking at the link. It is a game and not a bank: somebody who can program could try all codes one by one, and the hints are only lightly scrambled. If a guest does that at your party, give them the washing-up.

## Keep it safe

Hide papers where everyone can reach them with both feet on the floor. Never use plugs, ovens, medicine or cleaning cupboards, never hide anything in water or outside near a road, and never lock a real door. lockparlor turns down hiding places that sound dangerous, but it only reads words. You know your home. The players' papers need scissors before the game, not during it, so cut everything yourself if small children play.

## Let your AI agent do all of it

lockparlor also runs as a command, as an MCP server for apps such as Claude Desktop and Cursor, and as a skill for coding agents. [How to set that up](docs/agents.md), with the recipe format.

## Good to know

- **How long does it take?** The page gives an estimate, from 15 minutes to well over an hour. It is a guess based on the puzzles and the age of the players, and your aunt may be faster.
- **How old should players be?** The setting "kids" is for 6 to 9, with bigger, easier puzzles and no decoder wheel. They need to know their letters.
- **Which languages?** Stories can be in any language. The puzzles use the letters A to Z and the numbers 0 to 9.
- **How sure is it?** The page solves every game from its own papers before it shows it to you. No family has played a printed one yet. If yours goes wrong, please [open an issue](https://github.com/ravistakumar/lockparlor/issues) with a photo.

## Licence

[MIT](LICENSE). The games you make are yours.
