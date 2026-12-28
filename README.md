# Padi

Study app: one YouTube playlist, no feed, percent complete, a cheat sheet and quiz per video.

Plain HTML, CSS and JavaScript with no build step. It must be opened from a web address, because YouTube refuses to play from a local file.

## Open it

https://roosoufranklin.github.io/padi/

This works once GitHub Pages is on: Settings > Pages > Deploy from a branch > `main`, `/ (root)` > Save.
On Android, open it in Chrome, then menu > Add to Home screen.

## Android app

Download `Padi.apk` from the [latest release](https://github.com/roosoufranklin/padi/releases/latest). It opens this same website, and adds one-tap screenshots of the video.
The code is in `android/`. GitHub Actions builds it, tests it on an emulator and makes the release.

## Cheat sheets

Add a Gemini API key in the app's settings. The key stays in that browser and is sent only to Google. Never put the key in these files.
Without a key: open a lesson, choose "Do it without a key", and paste the prompt into the Gemini app.

## Files

- `app.js`: screens, player, playlist import, cheat sheets
- `wall.js`, `shapes.js`: the wallpaper; `tools/shapes.py` makes `shapes.js`
- `motion.js`, `style.css`: animation and look
- `notes.js`: screenshots in notes. Pictures are stored in the browser (IndexedDB), not in the backup text.
- `demo.js`: the sample course
