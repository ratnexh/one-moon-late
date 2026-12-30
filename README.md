# One moon late

A 3D birthday and New Year island you can explore in the browser. Five puzzles, twelve hidden notes, and a mainland that never ends.

The personal messages are encrypted in `locked.js`, and the game needs the password to start.

## Run it

```
python -m http.server 5178
```

Then open http://localhost:5178. It needs an internet connection, because three.js and the fonts load from the web.

## Files

- `index.html`: page, styles and lock screen
- `game.js`: island, puzzles and ending
- `nature.js`: mountains, roads, water, grass, clouds, sky and world streaming
- `locked.js`: the encrypted messages
- `lock.mjs`: builds `locked.js` from `messages.js` and `password.txt`, which are kept out of this repository

## Change the messages or password

With `messages.js` and `password.txt` in this folder, edit them and run `node lock.mjs`.
