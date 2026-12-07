<p align="center">
  <img src="public/icons/icon.svg" width="84" alt="Fretboard icon">
</p>

<h1 align="center">Fretboard</h1>

<p align="center">
  Learn every note on the guitar neck, then quiz yourself until you know them all!<br>
  <a href="https://bits.andrushika.com/fretboard/"><b>Open the app</b></a>
</p>

<p align="center"><b>English</b> · <a href="README.zh-TW.md">繁體中文</a></p>

<p align="center">
  <a href="https://github.com/Andrushika/guitar-fretboard/actions/workflows/deploy.yml"><img src="https://github.com/Andrushika/guitar-fretboard/actions/workflows/deploy.yml/badge.svg" alt="Deploy status"></a>
  <img src="https://img.shields.io/badge/works-offline-2f8a55" alt="Works offline">
  <img src="https://img.shields.io/badge/TypeScript-React-3178c6" alt="TypeScript and React">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-2f8a55" alt="MIT License"></a>
</p>

<p align="center">
  <img src="docs/images/show.png" width="31%" alt="Show: every note on the neck">
  <img src="docs/images/test.png" width="31%" alt="Test: pick the strings and frets">
  <img src="docs/images/question.png" width="31%" alt="A missed question shows how to count to the answer">
</p>

## What it does

| Mode | What you do |
|---|---|
| **Show** | The whole neck with every note. Turn names, sharps/flats and sound on or off. With names off, tap a fret to check just that one. |
| **Test** | Pick the strings and frets you want, then name the note at a dot, or find a note on a string. |

A few things that make the practice stick:

- **Misses come back.** A note you get wrong comes back after two other questions.
- **Speed counts.** A spot only turns green after you answer it right, quickly, three times.
- **It shows the way.** A miss shows how to count from the nearest open string or 12th fret, like `D12 C10 B9 A7` above.

It works on phone and computer, even offline. Add it to your home screen and it opens just like an app! Your progress stays in your browser.

## Run it yourself

```sh
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm test` | Unit tests for the note maths and the question picker |
| `npm run build` | Type-check and build into `dist/` |
| `npm run shots` | Click through the built app on phone and desktop sizes and save screenshots |

## How it's built

React, TypeScript and Vite, with no backend. Progress is saved in `localStorage`, and a service worker caches the app so it opens offline. Every push to `main` is tested, built and published to [bits.andrushika.com/fretboard](https://bits.andrushika.com/fretboard/) by [GitHub Actions](.github/workflows/deploy.yml).

## License

MIT. See [LICENSE](LICENSE).
