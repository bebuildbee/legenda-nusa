# Legenda Nusa

A single-player 3D browser RPG in the style of Ragnarok Online, set in Indonesia.

**Play:** https://bebuildbee.github.io/legenda-nusa/

- PC (mouse + keyboard) or phone / tablet in landscape
- 6 first jobs: Pendekar, Dukun, Pemburu, Maling, Tabib, Saudagar
- Maps: Kota Nusa, Sawah Pinggiran, Hutan Bambu, Pantai Selatan, Kaki Merapi
- Dungeon runs: Gua Hantu (boss Buto Ijo) and Candi Kuno (boss Garuda)
- **Online**: log in with a username and password and play together (shared monsters, chat, parties, party dungeon runs). The server runs on a laptop: see [server/README.md](server/README.md)
- **Offline**: single player, progress saved in your browser

## Files

- `index.html` – the whole game in one file (this is what GitHub Pages serves)
- `src/` – the source modules. To work on them, serve `src/` with any static server
  (for example `python -m http.server` inside `src/`) and open `index.html`.
  Rebuild the single file with esbuild:
  `npx esbuild src/main.js --bundle --minify --format=iife --outfile=bundle.js`,
  then inline `style.css` and `bundle.js` into `src/index.html`.


## Wiki

The Legenda Nusa Wiki: https://bebuildbee.github.io/legenda-nusa/wiki/ (also at /wiki/ on your own server).
Rebuild its data after changing game data: `sh tools/wiki/build.sh`, then copy `wiki/data.js`.
