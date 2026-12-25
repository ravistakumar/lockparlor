// The kinds of puzzle. "most" is how many numbers or letters one can give, "time" is minutes for kids, a family and grown-ups.
export const KINDS = {
  mirror: { title: "Mirror writing", most: [5, 8], says: 30, time: [2, 1.5, 1.5], hard: 1, how: "Something here is the wrong way round. Who could help you look at it?", method: "It is mirror writing. Hold it up to a mirror, or to the back of a dark phone." },
  fold: { title: "Fold it", most: [8, 8], time: [3, 2.5, 3], hard: 2, how: "Fold the paper so that line A touches line B.", method: "Fold the middle away behind the paper, so that line A lies exactly on line B. The two halves join up." },
  pieces: { title: "Cut-up picture", most: [6, 6], time: [3, 3, 4], hard: 2, how: "Someone cut up a picture. Every little arrow points up.", method: "Put the pieces together like a jigsaw. The colored waves run on from piece to piece, and all arrows point up." },
  maze: { title: "Maze", most: [6, 6], time: [3, 2.5, 3], hard: 2, how: "Walk from one arrow to the other. Remember what you step on, in order.", method: "Draw the way from the arrow on the left to the arrow on the right. Only what lies on that way counts, in the order you meet it." },
  count: { title: "Count them", most: [5, 0], digits: true, time: [3, 2, 2.5], hard: 1, how: "Look closely. How many of each?", method: "Count each thing shown at the bottom. The numbers go in the same order as the boxes." },
  window: { title: "Window card", most: [6, 6], tool: "window card", time: [4, 3.5, 4], hard: 3, how: "Most of this is nonsense. You need a card with windows.", method: "Lay the card with the windows on the square, with its sign on top of the sign. Read what shows, row by row, like a page in a book." },
  symbols: { title: "Secret symbols", most: [5, 8], says: 24, tool: "symbol key", time: [5, 4.5, 5], hard: 3, how: "Nobody can read this without the key.", method: "Find each symbol on the key and write its letter under it. The last row is the code." },
  wheel: { title: "Decoder wheel", most: [4, 8], says: 30, tool: "decoder wheel", time: [8, 5.5, 6], hard: 4, how: "You need the wheel. Set it first, then find each letter on the big ring.", method: "Turn the small wheel until its A sits under the big letter in the box. Find each letter on the BIG ring and write down the small one under it." },
};
export const KIND_NAMES = Object.keys(KINDS);
