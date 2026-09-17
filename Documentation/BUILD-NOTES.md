# BraceAI — Build Notes

Running log of every **Decide:** call and every deviation from
`Markdown Files/Scanning Feature Main Prompt.md` (the prompt) and
`BraceAI Meaning + Functions/BraceAI Functions_Agents.md` (the build spec).
Newest entries at the bottom of each section.

## Product-owner decisions (2026-09-16)

| Topic | Decision |
|---|---|
| Stack | TypeScript. Web app (React + Vite PWA). The pure-TS `Source Code/Rating Engine` package is the port target for a later Swift/Xcode build. |
| Folder layout | Readable top-level folders: `Source Code/Rating Engine` (npm `@braceai/core`), `Source Code/Food Database` (`@braceai/foodgen`), `Source Code/Web App` (`@braceai/web`), `Documentation/`. Root config files (`package.json`, `tsconfig.base.json`, `vitest.config.ts`, dotfiles) must stay at the root for npm/Vite/Vitest. |
| Model spend | **$0.** No API calls. No model-judged scores. No model-written text. |
| Identification | Free on-device MobileCLIP (Apple, ONNX via transformers.js) zero-shot over the database's own food classes, plus confirm chips. |
| Database | Built from scratch, no external data source. Generated catalog: hand-scored archetypes × hand-written brand/product taxonomy × modifiers. Processed/commercial foods first (Cheetos, Goldfish, Doritos, applesauce…). Target ≥ 30k records. |
| Storage | Local-only (bundled DB + IndexedDB). No server. |
| Sharing | GitHub Pages link (camera works on phones) + single-file `BraceAI.html` backup (desktop/Android Chrome). |
| Tooling | Portable Node v24.21.0 + MinGit installed under `%LOCALAPPDATA%\Programs`, added to the user PATH. |

## Deviations from the prompt

| # | Prompt says | What we do | Why |
|---|---|---|---|
| D1 | §4.2 Stage 2 = Claude vision model with structured output | `Xenova/mobileclip_s0` vision encoder (11.8 MB quantized, self-hosted) → cosine vs precomputed class embeddings → top-5 + confidence | $0 constraint. Contract (`IdentificationResult`) unchanged so the identifier stays swappable. |
| D2 | §4.4.4 seed with the Message Batches API | Records are hand-authored (archetypes, modifiers, taxonomy) and expanded by a deterministic generator | $0 and no external source |
| D3 | §4.4.5 `agentEstimateTexture` calls a model | Deterministic keyword → archetype rules + trigram nearest archetypes | $0 |
| D4 | §4.6 model may write the sentence for provisional drivers | Always templated | $0 |
| D5 | §4.8 `confidence < 0.35` → failure sheet | **Pick sheet**: "Which food is this?" top-5 chips + search + Retake. Failure sheet only on model error / not-food | A coarse classifier is often unsure; asking beats failing |
| D6 | `label_anchor` returned by the identifier per component | No localization from CLIP. Single component → viewfinder centre; composites → fixed reading-order layout | No free localizer on web |
| D7 | Explanation template `"{Metric} {score} — {driver.rationale[m]}"` | `"{Metric} {score} — {driver name} {rationale}"`; rationales authored as predicates ("coats wires and pulls at brackets"); Caution/Avoid summary templates added | The prompt's own examples were not producible from its template |
| D8 | Safe tile label "Safe" | Label "Verdict" | "Safe: Caution" reads wrong |
| D9 | §3.7 inference derivative cropped to the viewfinder | Gallery images: full image, centre-fit (no viewfinder existed) | Gap in the prompt |
| D10 | §3.7 12 MP / 48 MP capture, HEIC, EXIF GPS strip | Web: highest video frame (≤ 4K), JPEG q0.92, canvas re-encode (strips EXIF). Native-port items | Browser limits |
| D11 | Haptics / torch everywhere | Android Chrome: `navigator.vibrate`, `torch` constraint. iOS Safari: no-ops (no API) | Browser limits |
| D12 | §4.7 latency budget for a network model | Re-baselined for on-device WASM/WebGPU inference; model warms on camera open. Measured in Phase 7 | — |
| D13 | Server-side review tool | `/review` page in the app; exports `Source Code/Food Database/data/overrides.json` to commit | No server |
| D14 | Results card copies the reference's per-item numbers | Per-item labels show the verdict word (prompt Assumption 2) **plus** new **variant chips** under the title (Crunchy · Puffs · Flamin' Hot…) | Variants are how a 30k catalog stays reachable from a coarse classifier |
| D15 | `curated` requires a human reviewer | Archetypes/modifiers are hand-calibrated against §4.4.1 → derived records are `curated`; scan-estimates and user foods are `provisional`; owner can flag/edit in `/review` | No reviewer on staff; 300 archetypes are reviewable, 30k records are not |
| D16 | (plan) ship the 11.8 MB `q8` MobileCLIP vision encoder | Ship **fp16 (21.8 MB)**. Measured 2026-09-17 with `npm run debug-clip`: the `q8`/`uint8` exports classify every photo as "a black image" (reparameterized convs do not survive 8-bit); fp16/fp32/q4 are correct (pancake photo → "a stack of pancakes with blueberries and maple syrup" 62%). `int8` has no WASM/CPU kernel. | Correctness |
| D17 | §4.8 confidence gates on probability only | Added absolute CLIP-similarity floors: top similarity < 0.20 → not food; < 0.23 → Pick sheet. Softmax is relative, so an app screenshot "won" at 52% with similarity 0.199 while real matches sit at 0.25–0.35. Also added non-food classes for app screenshots and charts. | Measured on the reference images |
| D18 | Class prompts "a photo of {brand}" | Line prompts pair the brand with its texture archetype ("a package of Calbee baked potato crisps") | Bare brand names mean little to CLIP |

## Status at hand-off (2026-09-17)

| Area | State |
|---|---|
| Rating Engine | Complete. 91 tests green: all 20 golden-set rows to the integer, determinism, modifiers, explanation templates, generator gates, identifier ranking/gates, label layout. |
| Food Database | 8,563 records / 662 product lines / 1,392 generics / 42 composites / 330 hand-scored archetypes, 0 validation warnings. Stopped short of the 30k target at the owner's request; the generator scales by adding lines to `data/products/*.ts` (cookies, cereal, drinks, fast food are done; frozen, dairy, kids, spreads, international are the next files). |
| Identifier | MobileCLIP fp16 on-device, class index of 2,719 visual classes. Reference photo → "pancakes with blueberries & syrup" 80%; app screenshot → not food. |
| Web App | Camera screen, analysis loop, results card, pick/fix/failure/queued sheets, home, settings, review tool, PWA. Verified in the desktop browser via the gallery path (the pane has no camera). Phone camera and frame-rate checks are owner-run. |
| Delivery | GitHub Pages workflow ready (needs the owner's repo + Pages enabled). `npm run build:single` produces a relative-path static folder; a true one-file HTML (model + database inlined for `file://`) is **not** done — see D19. |

| D19 | "Send a file" single-file HTML | Not delivered. Chrome blocks module workers, `fetch()` and dynamic `import()` from `file://`, so the model, ONNX runtime and database would have to be base64-inlined (~60 MB HTML) and handed to the worker through Blob URLs. `dist-single/` is a static folder that works from any web server; the GitHub Pages link is the supported way to share. | Time |

## Decide: log

- **D-01** Rounding everywhere: half away from zero (`Math.sign(x) * Math.floor(Math.abs(x) + 0.5)`), as the prompt's golden set requires.
- **D-02** Record ids: `food_` + first 12 hex of SHA-256 over the canonical key (`name|preparation`), so ids are stable across regenerations and across the Swift port.
- **D-03** Search: normalized (lowercase, ASCII-folded, punctuation stripped, singularized) exact/alias match first, then trigram Jaccard ≥ 0.45, ties broken by category match.
- **D-04** DB payload: compact columnar JSON; rationale/anchors are materialized from archetype + modifiers at read time.
