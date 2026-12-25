# For agents and scripts

You need [Node.js](https://nodejs.org) 20 or newer and a copy of this repository. There is nothing else to install.

**Apps that support MCP** (Claude Desktop, Cursor and many others): add this to the app's MCP settings, with your own path.

```json
{
  "mcpServers": {
    "lockparlor": { "command": "node", "args": ["/path/to/lockparlor/bin/lockparlor.mjs", "mcp"] }
  }
}
```

Then say "make an escape room for my daughter's seventh birthday". The AI gets a map of the game back, so it can look at every puzzle. Two pages land in a `lockparlor` folder in your home folder: one for you, one for the players.

**Coding agents** (Claude Code, Codex and others that read skills): point the agent at [`skills/lockparlor/SKILL.md`](../skills/lockparlor/SKILL.md).

**Scripts:**

```bash
node bin/lockparlor.mjs make examples/dragon.json --picture
```

It writes both pages and a map, and exits with 0 when the game can be won and 1 when the recipe needs changes, and says which. `--json` prints the same as data.

## What a recipe looks like

The AI never writes a puzzle, only which kind gives which code. This is a small but complete game:

```json
{
  "name": "The sock thief",
  "line": "One sock is missing. Again.",
  "age": "family",
  "mood": "candy",
  "portrait": "sock",
  "story": "Every week the washing machine eats one sock. Today it left a note, and it is not sorry. Open two locks to get the sock back.",
  "ending": "The sock is under the cat. It was always under the cat.",
  "locks": [
    { "id": "basket", "name": "The laundry basket", "code": "352", "opens": "Nothing but a very suspicious cat hair." },
    { "id": "drum", "name": "The big round door", "code": "WOOL", "opens": "It opens with a sigh." }
  ],
  "clues": [
    { "name": "Washing day", "puzzle": "count", "lock": "basket", "place": "under a pillow", "things": ["sock", "duck", "cup"], "story": "Count the washing. Somebody has to." },
    { "name": "A torn receipt", "puzzle": "pieces", "lock": "drum", "in": "basket", "story": "Torn up by someone with claws." }
  ]
}
```

The full format is in the [guide the AI reads](../skills/lockparlor/SKILL.md), and there are five games to start from in [`examples`](../examples).
