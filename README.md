# BraceAI

Point your phone at food and see whether it is safe to eat with braces: a **Safe / Caution / Avoid** verdict plus
**Sticky**, **Corrosive** and **Hard** scores (0–100), personalized to your braces type and sensitivity.

Everything runs on the device and costs nothing to operate: a free on-device image model (Apple's MobileCLIP)
recognizes the food, and a hand-built BraceAI Food Database plus a deterministic rating engine produce the scores.
No API keys, no server, no accounts.

## Folders

| Folder | What is in it |
|---|---|
| `Source Code/Rating Engine` | Pure TypeScript (`@braceai/core`): data contracts, the food repository, the rating pipeline, zero-shot ranking. This is what gets ported to Swift for the Xcode build. |
| `Source Code/Food Database` | Hand-authored data (texture archetypes, modifiers, brands and products, generic foods) and the scripts that generate, validate and embed the database. |
| `Source Code/Web App` | The React + Vite PWA: scanner, results card, fix screen, review tool. |
| `Documentation` | `BUILD-NOTES.md` (every decision and deviation from the prompt), `DB-STATS.md` (database size and coverage). |
| `Markdown Files`, `BraceAI Meaning + Functions`, `BraceAI Referance Photos-- CalAI` | The product prompt, the build spec and the Cal AI reference photos. |

## Run it locally

Node.js 20+ is required (this machine has a portable Node 24 under `%LOCALAPPDATA%\Programs\nodejs`).

```bash
npm install
```

```bash
npm run model:fetch
```

```bash
npm run db:build
```

```bash
npm run db:embed
```

```bash
npm run dev
```

Open http://localhost:5173. Desktop Chrome can use a webcam; any page can use **Gallery** to rate a photo.

To test on a phone on the same Wi-Fi, run `npm run dev:https` and open the `https://<your-computer-ip>:5173` address
it prints (accept the self-signed certificate once). Cameras only work on HTTPS pages.

## Share it with other people

Push this repository to GitHub, enable **Settings → Pages → Source: GitHub Actions**, and the workflow in
`.github/workflows/pages.yml` builds and publishes the app at `https://<user>.github.io/<repo>/` on every push
to `main`. Send that link. The first open downloads about 45 MB (model, runtime, database); after that the app
works offline and can be installed to the home screen.

## Other commands

| Command | Does |
|---|---|
| `npm test` | Golden set, determinism, generator gates, identifier and UI helper tests |
| `npm run identify -- <photo>` | Run the real identifier + rating on an image file from the terminal |
| `npm run build` | Production build into `Source Code/Web App/dist` |
| `npm run build:single` | Static folder build with relative paths (`dist-single`) |
| `npm run typecheck` | TypeScript across all three packages |

## How a scan works

1. **Capture** — the frozen frame is shown instantly; the full-resolution capture, a ≤ 1024 px inference crop
   and a thumbnail are made in the background. Nothing leaves the phone.
2. **Identify** — MobileCLIP embeds the crop; the embedding is ranked against every food class in the database
   (zero-shot). Confident → rate it. Unsure → ask ("Which food is this?"). Not food → say so.
3. **Rate** — each component resolves to a database record (exact → alias → fuzzy → estimate), the dish takes
   its worst component, the braces profile weights the scores, and cutoffs give the verdict. Explanations are
   templated from each record's hand-written rationale. Two scans of the same known food give identical numbers.
4. **Correct** — Fix Results lets the user pick the right food or drag a score; corrections are stored locally and
   can nudge provisional records by at most 10 points. Curated records only change through the review tool.

BraceAI is guidance for eating with braces — not medical advice.
