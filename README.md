# Study plans

## Setup (once)
Put this `study/` folder anywhere (or in your website repo). Run Claude Code from inside it, so `/studyplan` is available.

## Making a plan
1. Put the PDF in the folder, e.g. `rudin/rudin.pdf`.
2. `/studyplan rudin/rudin.pdf` writes the map `rudin/index.html` and adds the course to `index.html`. Check the map.
3. `/studyplan rudin next` writes the next chapter file. Short notes: run it again in the same session. Books: `/clear` first, every time.
4. After the last chapter: `/studyplan rudin final` writes the mixed exercise block.

## Using a plan
Open the plans through a web server, not by double-clicking, otherwise progress may not be saved:

    python -m http.server        # inside study/, then open http://localhost:8000/

Hosting works the same way: upload the folder as static files. Progress is stored per browser; use Export/Import on the page to move it between devices (merging, so nothing is lost).

## Tuning
Point values, bonuses, freeze rules and level names are at the top of `plan.js`.
`example/` is the reference the prompt copies its style from. Keep it, but remove its line from `index.html` if you like.
