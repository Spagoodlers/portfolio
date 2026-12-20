# Portfolio

My portfolio site: <https://spagoodlers.github.io/portfolio/>

It's a plain HTML, CSS and JavaScript page with no framework and no build step. I wanted something I could open, edit and deploy without a toolchain getting in the way.

## What's on it

- **Games**: every game I've made, shipped or not, newest first. Each one opens to a role line, screenshots, design notes, "under the hood" facts from the repo, and a link to play or read the source.
- **Art, videos and code**: paintings and renders, trailers and timelapses, and a few small repos.
- Each game has its own link (`#game=capture-the-king`), so you can send someone straight to one.

## How it works

The page is data-driven. All the content lives in two JSON files and `script.js` builds the page from them:

| File | What's in it |
| --- | --- |
| `projects.json` | Every game: description, role, highlights, "under the hood" notes, art captions, links, dates |
| `content.json` | Paintings, videos, repos and the Writing section (a book with a cover, a blurb and one chapter as a list of paragraphs, shown in the reader popup) |
| `media/` | Screenshots, GIFs and art, one folder per game |
| `world.js` | The slow, wobbly backdrop behind the page, drawn on a small canvas |
| `media/props/` | The floating office props (sprite sheets) and their credits |

To add a game, add an entry to `projects.json` and a folder under `media/`. Nothing else needs to change.

## Run it locally

The page loads its data with `fetch`, so it has to be served over http (opening `index.html` straight from disk won't work):

```sh
python -m http.server 8000
```

then visit <http://localhost:8000>.

## Deploying

Pushing to `main` deploys to GitHub Pages through the workflow in `.github/workflows/pages.yml`.

## Notes

- I checked it with keyboard-only and phone-sized visitors, an automated accessibility scan, and a script that clicks around at random trying to break it.
- Dates and credits come from git history, file timestamps and my own notes. Where a game had collaborators, the game's page says so.

## Photo credits

The pushpins (`media/textures/pin-*.png`) are cut from a photograph, "Push-pin.jpg" by Xiaopihar on Wikimedia Commons, licensed CC BY-SA 4.0. I recolored them for blue, green and yellow. The masking-tape strips are in `media/textures/`. No generated art is used on the page.

The floating office props (cones, staplers, soda cans, old computers and so on) are free 3D models by other artists. I rendered them to sprite sheets in Blender. The names, links and licences are in `media/props/CREDITS.txt`.

When you change CSS, JS or the JSON files, bump the `?v=` number in `index.html` and `script.js` so visitors do not get stale cached copies (GitHub Pages caches for 10 minutes).

## Updating the content

After editing `projects.json` or `content.json`, run `python tools/prerender.py`. It bakes the stats, the featured three games and a plain game list into `index.html`, so link previews and search engines see real content without running JavaScript.
