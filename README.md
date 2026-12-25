# Quantum

An interactive website that explains quantum physics to anyone, with every idea running live on the page.

The page is a spectrum. Each chapter is lit by one real wavelength of light, from 780 nm at the edge of infrared to 370 nm in the ultraviolet, and it ends in white, because that is what all the colours add up to. The bar at the top is the navigation: each glowing line is a chapter.

## See it

**Live:** https://vijendramane.github.io/quantum/

To run your own copy, open `index.html` in a browser, or start a local server:

```
npm start        # then visit http://localhost:8000
```

There is nothing to build or install. It is plain HTML, CSS and JavaScript, so any static host will do.

## What is in it

| Lit at | Chapter | What you can do |
| --- | --- | --- |
| 780 nm | The start | Measure the electron in a hydrogen atom, then dive from a grain of sand to a proton |
| 700 nm | Energy comes in lumps | Photoelectric effect: change the light's colour, brightness and the metal |
| 656 nm | Atoms climb ladders | Send hydrogen's electron up and down, and compare five elements' spectra |
| 633 nm | One particle, two openings | Double slit, one particle at a time, watched or not |
| 589 nm | A wave of maybes | Particle in a box, and ten 3D orbitals you can turn and cut open |
| 555 nm | Both at once | Schrödinger's cat, and a qubit you can steer and measure |
| 532 nm | Sharpen one, blur another | Uncertainty principle, which you can also hear |
| 500 nm | Through the wall | Tunnelling, solved live |
| 486 nm | No two share a seat | Pauli exclusion and the first 36 elements |
| 450 nm | Before breakfast | Power up a laser, and spot quantum physics in everyday things |
| 405 nm | Far apart, in step | Entangled photons, and the game that no ordinary plan can win as often |
| 370 nm | Computing with maybes | Grover's search over 16 boxes |
| white | What nobody knows | Four interpretations, a quiz, a timeline and a glossary |

Around the chapters:

- **Quick check:** one question at the end of each chapter. A right answer lights that chapter's line.
- **My progress:** lit lines, quiz score, a card to save as a picture, and a short code that moves progress to another device. It is all kept in the reader's browser. There are no accounts and nothing is sent anywhere.
- **Search**, **settings** (text size, motion, maths, shortcuts), **Listen** (reads a chapter aloud where the browser has a voice), sharing, and a link to carry on from the last chapter.
- **Footer** with the owner, all sections, and the About, Contact, Privacy, Terms, Accessibility and Credits pages. Each has its own address, such as `#privacy`.
- Works offline after the first visit, can be installed as an app, and prints as plain text.

Keyboard: `/` search, `n` and `p` next and previous chapter, `m` motion, `?` the list.

## How it is put together

- `index.html` holds all the text, so the page can be read without JavaScript.
- `css/style.css` has one palette per wavelength at the top. Each chapter picks its own with `data-nm`.
- `js/physics.js` is the maths with no drawing in it: hydrogen wavefunctions, slit interference, a Crank–Nicolson solver for Schrödinger's equation, Bell correlations and Grover's search.
- `js/core.js` runs the animation loop. A simulation only runs while it is on screen.
- `js/cloud.js` draws the electron clouds with WebGL 2. Without WebGL 2 they become dots.
- `js/checks.js` holds the chapter questions, `js/study.js` runs them and the progress panel, and `js/site.js` does search, settings, shortcuts, pages, sharing and reading aloud.
- The other files in `js/` are one per chapter. `js/main.js` is the navigation.
- `sw.js` keeps a copy for offline use. If you add or rename a file, add it to the list there; a test checks this.

## Tests

- `npm test` checks the physics against known results, such as hydrogen's spectral lines and the textbook tunnelling formula, and that no file is missing. It needs Node 18 or later and nothing else.
- `npm run test:site` opens the site in Chromium and checks that every simulation does what the text beside it says, that every feature works, and that the page holds up on small screens, without motion, WebGL, JavaScript or a network. It needs [Playwright](https://playwright.dev) and skips itself without it.

## Hosting

- GitHub Pages serves the site as it is: in the repository's Settings, under Pages, choose "Deploy from a branch", then `main` and `/ (root)`.
- If the address changes, update the two `og:` lines with a full address near the top of `index.html`, and the live link above.
- The Privacy and Terms text at the end of `index.html` is a plain-language draft, not legal advice.

Motion stays off for readers whose device asks for reduced motion, and the button in the top bar pauses it for everyone else.

## Fonts

Anybody, Atkinson Hyperlegible Next and STIX Two Text, all under the SIL Open Font License. See `fonts/LICENSES.txt`.
