# BraceAI — Scanning Feature: Main Orchestrator Prompt

**Feature:** Food Scan (Camera → Analysis → Results Card)
**Companion docs:** `BraceAI` (concept doc), `BraceAI Functions/Agents` (build spec, Sections 4.3, 6, 14), `Agents for App` (Cal AI reference photos)
**Visual reference:** `BraceAI Referance Photos-- CalAI/CalAI Food Scanning Referance Photo.webp`
**Status:** v1 — stack-agnostic. Platform/framework is decided later; nothing in this doc should depend on it.

---

## 0. Your Role

You are the orchestrator responsible for building BraceAI's core loop: the user points their phone at food, taps the shutter, and within a few seconds sees whether that food is safe to eat with braces.

This document is the single source of truth for that feature. Read it fully before planning. It has three parts:

| Part | What it covers | Output |
|---|---|---|
| **A — Scanner UI** | Camera screen, bounding box, capture quality, motion, feel | A camera screen indistinguishable in polish from Cal AI's |
| **B — Analysis Pipeline** | How a photo becomes four ratings: identify the food, resolve every component, score it from the BraceAI Food Database, personalize, explain | A deterministic, testable pipeline with a latency budget |
| **C — Results Card** | The screen the user sees after the scan, mirroring Cal AI's Nutrition card | The results sheet with Fix Results / Log It |

Where this doc says **"Decide:"** you make the call and record it in your build notes. Where it says **"Do not:"** that is a hard constraint. Where it says **"Assumption:"** the author made a default that the product owner can override — build to the default unless told otherwise.

### Assumptions made in this doc (override if wrong)

1. **"4–8K camera quality"** means: capture at the device's full native photo resolution (12 MP / ~4000×3000 minimum, up to 48 MP / ~8000×6000 on capable sensors). The *inference* copy sent to the model is a downscaled derivative. The full-res original is kept only on-device.
2. **Per-component floating labels** on the results photo show the component name and its individual verdict (e.g. `Syrup · Caution`), not a number — because BraceAI's headline output is a verdict, not a count.
3. **Barcode and Ingredient-Label modes are out of scope** for this prompt. Their buttons still appear in the mode row (the Cal AI reference shows them) and route to a clean "Coming soon" stub — never a dead tap.
4. The **BraceAI Food Database is owned and hosted by BraceAI** (per the product owner). External food databases may be used *only* as an ingredient/nutrition source to help seed it, never as the source of Sticky / Corrosive / Hard scores.
5. **Food identification method is your decision** (Part B, Stage 2 lists the options). The default recommendation is a multimodal vision model with structured output.

---

## 1. Product Context (read once)

BraceAI is Cal AI's exact scan-and-show experience, re-pointed from *"how many calories is this?"* to *"can I safely eat this with braces?"*

Every scan produces **four core outputs**:

| Output | Type | Meaning |
|---|---|---|
| **Safe** | verdict: `Safe` / `Caution` / `Avoid` | The one-word answer |
| **Sticky** | 0–100 | Likelihood of clinging to brackets and wires (caramel, gum, taffy) |
| **Corrosive** | 0–100 | Acidity, sugar, and staining potential that wears enamel and discolors ceramic/ligatures |
| **Hard** | 0–100 | Bite force needed — the thing that snaps wires and pops brackets |

Ratings are **personalized** by the user's braces profile (braces type + sensitivity level, collected in onboarding). The same bowl of popcorn reads *Caution* for a relaxed metal-braces user and *Avoid* for a very-careful one.

The quality bar, stated by the product owner: **sleek, smooth, high quality — and it must not look AI-generated.** Section 2 turns that into rules.

---

## 2. Quality Bar & Anti-Slop Rules (apply to every screen in this doc)

Cal AI works because it is *restrained*. Copy the restraint, not just the layout.

### 2.1 Visual system

| Token | Value | Notes |
|---|---|---|
| Background (light) | `#F7F7F5` off-white | Same warm off-white family as Cal AI. Not pure `#FFFFFF`. |
| Surface / cards | `#FFFFFF` | 20–24 px corner radius on sheets, 16 px on tiles, 999 px on pills |
| Ink (primary text, primary button) | `#0B0B0B` near-black | Never pure black on pure white |
| Ink secondary | `#6B6B6B` | Labels, captions |
| Hairline | `#EAEAE7` | 1 px dividers only where Cal AI uses them |
| Verdict — Safe | `#2E9E5B` | Muted green. Not neon. |
| Verdict — Caution | `#E0A100` | Amber |
| Verdict — Avoid | `#D9463B` | Muted red |
| Camera chrome | white on a `rgba(0,0,0,0.35)` scrim | Circular 44 px buttons |
| Type | One sans family (system default is fine). Weights 400 / 500 / 600 only. | Headline 22–24 px semibold, tight letter-spacing (−1%). Body 15–16 px. Caption 13 px. |
| Spacing | 8 pt grid; 16 px screen gutters; 12 px gap between tiles | |
| Icons | One icon set, 1.5–2 px stroke, 20–24 px, monochrome ink. Tile icons sit in a 40 px rounded square tinted with a 10% wash of a single hue. | See the Cal AI tiles: flame / wheat / drumstick / droplet |
| Shadows | Only on floating elements (shutter, "+" button, floating labels): `0 4px 16px rgba(0,0,0,0.12)` max | |

### 2.2 Do not (visual)

- Do not use gradients on cards, buttons, or backgrounds. No purple-to-blue. No glow.
- Do not use glassmorphism/blur except for the single translucent mode-row capsule on the camera screen (the reference uses exactly one).
- Do not use emoji as icons. Do not use "sparkle" iconography anywhere except the ✦ on the *Fix Results* button, which is lifted from Cal AI.
- Do not use stock confetti, particle bursts, lens flares, or Lottie "celebration" packs.
- Do not use exclamation marks or filler copy (*"Analyzing your delicious meal!"*). Copy is short, plain, lowercase-calm: *"Scanning…"*, *"Caution — syrup is sticky."*
- Do not add screens, tabs, or controls that are not in this doc or the build spec.

### 2.3 Motion principles

| Rule | Value |
|---|---|
| Duration | Micro-interactions 120–180 ms · Enters 240–320 ms · Sheet/scene transitions 320–420 ms · Nothing over 600 ms except the analysis loop |
| Easing | Enters: ease-out (`cubic-bezier(0.16, 1, 0.3, 1)`). Exits: ease-in. Moves: ease-in-out. Springs only where listed in §3.5 and §5.5, damping ratio ≥ 0.8 (no visible bounce). |
| Stagger | 30–40 ms between sibling elements, max 5 siblings staggered |
| Frame rate | Every animation runs on the UI/compositor thread at the display's native refresh rate (60/120 Hz). Never animate layout on the JS/main thread if the platform has a separate UI thread. |
| Interruptibility | Every animation is interruptible; a tap during a transition is honored, not queued. |
| Reduced motion | If the OS reduced-motion setting *or* the app's Animations toggle is off: cross-fades replace moves, count-ups are instant, scan line becomes a static pulse. |
| Haptics / SFX | Only fire through `playTapFeedback()` and the mapped events in §3.6 / §5.5, and only if Sounds / Haptics are ON in Settings. |

---

## PART A — SCANNER UI

## 3. Camera Screen

Entry points (from the build spec): `onScanFoodTap()` from the "+" menu, `onPlusButtonLongPress()` shortcut, `onEmptyStateScanTap()`, `onRescanTap()`, `onRetakeTap()`.

### 3.1 Layout (match the left phone in the reference photo)

Full-bleed live camera preview edge to edge, including under the status bar. Everything else floats over it.

```
┌──────────────────────────────────────┐
│ 9:41                        ▪▪▪ ◔ ▮  │  status bar (light content over camera)
│                                      │
│  (←)         Scanner           (…)   │  top bar: circular 44px back · title 17px semibold white · circular 44px menu
│                                      │
│                                      │
│         ┌─               ─┐          │
│                                      │
│         │   corner-bracket  │        │  viewfinder (§3.2)
│         │   viewfinder      │        │
│                                      │
│         └─               ─┘          │
│                                      │
│                                      │
│   ╭──────────────────────────────╮   │  mode row capsule (§3.3)
│   │ (● Scan food) ▥  ▣  ⛉  ✎     │   │
│   ╰──────────────────────────────╯   │
│                                      │
│   (⚡)          ( ◯ )                │  flash (left) · shutter (center) (§3.4)
│              ─────────               │  home indicator
└──────────────────────────────────────┘
```

**Positions (portrait, safe-area aware):**

- Top bar: 16 px below the status bar. Back and menu are 44 px circles filled `rgba(0,0,0,0.35)` with a white 20 px glyph. Title centered, white, 17 px / 600.
- Viewfinder: horizontally centered; vertically centered in the space between the top bar and the mode row. Size: 68% of screen width, aspect 1:1 by default; it may grow to 4:5 when tracking a tall subject (§3.2).
- Mode row capsule: 24 px above the shutter row; horizontally inset 24 px; height 52 px.
- Shutter row: shutter center sits 40 px above the home indicator / safe-area bottom. Flash button is left-aligned at the 24 px gutter, vertically centered with the shutter.

### 3.2 The bounding box (viewfinder)

This is the element the product owner called out. It must feel *alive and precise*, not decorative.

**Geometry**

- Four L-shaped corner brackets only. No full rectangle, no dashed lines, no grid.
- Each bracket: arms 28 px long, stroke 3 px, stroke color white at 95% opacity, corner radius 12 px on the outside of the L so the four corners imply a rounded rectangle.
- Bracket line caps are rounded.
- Between the brackets: nothing. The camera preview shows through untouched. Do not darken outside the box (the reference does not).

**States** — the viewfinder is a state machine. Every transition is animated (§3.5).

| State | Trigger | Look |
|---|---|---|
| `idle` | Camera opened, nothing detected | Brackets at rest size, 95% white, slow "breath": scale 1.00 → 1.015 → 1.00 over 2400 ms, ease-in-out, looping. Breath stops the instant any other state begins. |
| `tracking` | On-device subject detection (see below) has a candidate region ≥ 40% of the viewfinder | Brackets glide to the detected region's bounds (clamped to 50–85% of screen width, aspect between 1:1 and 4:5), following with a 200 ms ease-out on each update, throttled to ≤ 10 updates/s so it feels smooth rather than jittery. Opacity 100%. |
| `locked` | Tracking region stable (< 6% movement) for 500 ms, focus confirmed | Brackets snap 4 px inward (tighten) over 150 ms and a single 1 px inner hairline at 40% white fades in for 150 ms. Light haptic (`impactLight`) once. This is the "ready" cue. |
| `capturing` | Shutter pressed | See §3.5 capture sequence. |
| `low-light` | Scene luminance below threshold for > 1 s | Brackets drop to 70% opacity; a 13 px caption *"Low light — try moving closer to a window"* fades in 8 px below the box. Flash icon gets a subtle ring pulse. |
| `no-subject` | 4 s in `idle` with no candidate | Caption *"Center the food in the frame"* fades in below the box. Disappears on the first `tracking`. |

**Subject detection for `tracking`** — Decide: use the platform's on-device saliency/object detection (no network, must run at ≥ 15 fps on a 3-year-old mid-range device). This is *not* the food identifier; it only finds "the main thing on the table" so the brackets can follow it. If no acceptable on-device detector exists on the chosen stack, the brackets stay in `idle` and the feature still ships — tracking is polish, not a dependency.

**Tap-to-focus** (`onFocusTap(x, y)`): a 64 px square with 2 px white stroke appears at the tap point, scales 1.2 → 1.0 over 180 ms, holds 700 ms, fades out. Exposure locks to that point. Pinch zoom (`onPinchZoom`) is continuous 1×–5×, with a small `1.0×` pill fading in above the mode row while pinching and fading out 800 ms after.

### 3.3 Mode row

A single translucent capsule (`rgba(255,255,255,0.72)` with 20 px backdrop blur — the one allowed blur) containing five controls, matching the reference left to right:

| Control | Glyph | Function (build spec) | Behavior in this scope |
|---|---|---|---|
| **Scan food** | small food/plate icon + label | `onScanModeChange("food")` | Active by default. Active state = white 999 px pill, ink text, 15 px / 500, with 12 px horizontal padding. |
| Barcode | barcode glyph | `onScanBarcodeTap()` | Out of scope: switches the pill, swaps the overlay to a thin red scan line, and shows a *"Barcode scanning coming soon"* caption. Shutter disabled in this mode. |
| Gallery | image glyph | `onGalleryThumbTap()` / `onPickFromGalleryTap()` | In scope: opens the system photo picker; a picked image enters the pipeline exactly like a capture, skipping §3.5 steps 1–3. |
| Saved | bookmark glyph | Opens Safe List / Avoid List quick-log sheet | Out of scope: stub sheet with "Coming soon". |
| Manual | pen glyph | `onAddCustomFoodTap()` | In scope only as navigation: opens the Custom Food Builder (built elsewhere). |

Switching the active pill: the white pill slides to the new position over 220 ms ease-out; the label of the previously active item collapses to icon-only over the same duration.

### 3.4 Shutter and flash

- **Shutter** (`onShutterTap()`): 72 px outer ring (3 px white stroke, 70% opacity) with a 60 px solid white disc inside. Press: disc scales to 0.86 over 90 ms ease-out, releases to 1.0 over 160 ms with a spring (damping 0.85). Medium haptic on press-down, not release.
- **Flash** (`onFlashToggle()`): 44 px circle `rgba(0,0,0,0.35)`. Cycles Off → On → Auto; glyph cross-fades 120 ms. Auto is the default.
- **Flip camera** (`onFlipCameraTap()`) lives in the "…" menu along with *Scan tips* (`onScanHelpTap()`).

### 3.5 Capture sequence (the money shot)

This is a fixed choreography. Total time from shutter tap to the analysis loop being visible: **≤ 450 ms**.

| t (ms) | What happens |
|---|---|
| 0 | Shutter press-down animation + medium haptic. Camera is instructed to capture at full resolution (§3.7). Preview frame is frozen immediately from the live stream so the UI never waits on the sensor. |
| 0–120 | Full-screen white flash: opacity 0 → 0.55 → 0 over 120 ms. Shutter SFX (soft, mechanical, ≤ 120 ms). |
| 60–320 | Brackets converge: the four corners move inward by 6 px and the 1 px inner hairline brightens to 60%, then the whole viewfinder scales 1.0 → 0.97 → 1.0 (260 ms, damping 0.9). Communicates "captured this region." |
| 200–450 | Top bar title cross-fades *Scanner* → *Scanning…* (160 ms). Mode row and shutter row fade out and drop 12 px (200 ms ease-in). A slim *Cancel* text button fades in where the shutter was (`onCancelAnalysisTap()`). |
| 450 → | Analysis loop begins (§3.6). The frozen frame stays on screen — never cut to a blank or a spinner. |

If the user picked from the gallery, skip rows 1–3 and go straight from the picker dismissal to the analysis loop with the picked image shown full-bleed.

### 3.6 Analysis loop (while Part B runs)

- A single horizontal scan line, 2 px, white at 80% with a 24 px soft vertical falloff on both sides, sweeps top → bottom of the *viewfinder region* over 1400 ms ease-in-out, pauses 200 ms, sweeps bottom → top. Loops until results arrive.
- The brackets hold their captured position with a 1600 ms opacity breath between 80% and 100%.
- Optional (if the identifier streams partial results): as components are recognized, small 6 px white dots fade in at their approximate positions on the photo, 40 ms stagger. These become the floating labels in Part C.
- **Target:** results arrive in ≤ 4 s (§4.7). At 4 s the title changes to *"Almost there…"*. At 8 s the request is aborted and `onAnalysisFailed()` shows the failure sheet (Retake · Try Barcode · Add Manually) with a plain message *"We couldn't read that."* No error codes on screen.
- Cancel at any time returns to the live camera with the brackets in `idle` — with the mode row and shutter animating back up (200 ms ease-out).

**Haptic / SFX map for the camera screen**

| Event | Haptic | SFX |
|---|---|---|
| Viewfinder `locked` | impactLight | none |
| Shutter press | impactMedium | shutter click |
| Analysis complete, handing off to results | notificationSuccess (Safe) / notificationWarning (Caution, Avoid) | verdict chime — three distinct short chimes, one per verdict, ≤ 400 ms, same key/family so they feel related |
| Analysis failed | notificationError | none |

### 3.7 Camera quality & capture pipeline

**Preview stream**

- Highest preview resolution the device sustains at its native frame rate (30 fps minimum; 60 fps where available) without dropped frames. Typically 1080p–4K.
- Continuous autofocus with tap-to-focus override. Auto exposure with lock during capture. Auto white balance.
- Video stabilization on if it does not reduce preview resolution.

**Capture**

- Full native sensor resolution still photo. **Minimum 12 MP (~4000×3000, "4K").** Use the sensor's high-resolution mode where the platform exposes it (48 MP / ~8000×6000, "8K") *only if* capture latency stays under 300 ms; otherwise fall back to the standard 12 MP mode. Latency beats megapixels — the user should never feel the shutter lag.
- HDR / smart-HDR enabled. Flash per user setting.
- Encode as HEIC where supported, else JPEG at quality ≥ 0.92. Keep EXIF orientation; strip GPS before anything leaves the device.

**Three derivatives are produced from each capture** (in a background thread, never blocking the UI):

| Derivative | Spec | Purpose | Leaves device? |
|---|---|---|---|
| `original` | Full-res HEIC/JPEG | Food Detail full-screen view (`onDetailPhotoTap()`), pinch-zoom, rescans | **No.** Stored in the app's private cache. Cleared by `onClearCacheTap()`. |
| `inference` | Longest edge **1568 px**, JPEG q 0.85, center-cropped to the viewfinder region plus a 12% margin on each side | Sent to the identifier. 1568 px is the long-edge limit at which Claude's vision input is used without server-side downscaling; larger images only cost upload time. Cropping to the viewfinder is what makes the bracket meaningful — the user framed it, the model sees what they framed. | Yes (over TLS, deleted server-side after the response unless the user submits a correction) |
| `thumb` | 400 px long edge, JPEG q 0.8 | Home list, History rows, share card | No |

**Do not:** send `original` to any server by default. Do not sample the preview stream for inference — always use the real capture; preview frames are lower quality and unstabilized.

### 3.8 Permissions & edge states

- First open: if camera permission is undetermined, show the build spec's Camera Permission screen (`onRequestCameraPermission()`) before this screen. If denied: `onCameraDenied()` screen with *Open Settings*. Never show a black preview with no explanation.
- Offline: the global `onConnectionLost()` banner appears; the shutter still works, the capture enters the queued-offline path and the results card shows a *"Queued — we'll rate this when you're back online"* state instead of scores. `syncQueuedScans()` fills it in later.
- Interruptions (call, app backgrounded): pause the preview; on return, resume in `idle` — do not resume a half-finished capture.

---

## PART B — ANALYSIS PIPELINE

## 4. From Photo to Four Ratings

### 4.1 Pipeline overview

```
capture (inference derivative)
   │
   ▼
[1] Preprocess ──────────── on device: crop, resize, strip metadata, hash
   │
   ▼
[2] Identify ─────────────── agentIdentifyFood(): what food is this, and what is it made of?
   │                          → dish name, components[], portion, confidence, visual texture cues, label anchors
   ▼
[3] Resolve ──────────────── map each component to a BraceAI Food Database record
   │                          → hit (curated / provisional) or miss
   ▼
[4] Score components ─────── DB record → raw Sticky / Corrosive / Hard
   │                          miss → agentEstimateTexture() rubric-scored, stored as provisional
   ▼
[5] Compose dish ─────────── component scores → dish-level raw scores (worst-component rule)
   │
   ▼
[6] Personalize ──────────── agentApplyProfile(): braces type weights + sensitivity cutoffs
   │
   ▼
[7] Verdict ──────────────── agentVerdict(): Safe / Caution / Avoid, per component and overall
   │
   ▼
[8] Explain ──────────────── agentExplain(): one sentence per score, naming the driving component
   │
   ▼
ScanResult → Results Card (Part C) → onLogFoodTap() / onFixResultsTap()
```

Stages 1 and 3–8 are deterministic code. Only stage 2 (and stage 4's miss path) calls a model. **This is deliberate:** the model is the eyes; the database and the rules are the judgment. Two users scanning the same known food on the same profile must get identical numbers.

### 4.2 Stage 2 — Identification (`agentIdentifyFood`)

The product owner has left the identification method to you. Choose one, document why, and design the rest of the pipeline against the **`IdentificationResult` contract in §6.2** so the method can be swapped later.

| Option | How | Strengths | Weaknesses | When to pick |
|---|---|---|---|---|
| **A. Multimodal vision model with structured output** *(recommended default)* | Send the `inference` image + a system prompt that requests the `IdentificationResult` JSON schema. Use structured outputs (`output_config.format` on the Messages API) so the response is schema-valid without post-parsing. Default model: `claude-opus-5` with adaptive thinking. | Handles home-cooked, mixed, plated, and regional dishes out of the box. Returns components, not just a label. Returns texture cues ("visibly glossy syrup", "whole nuts") that feed scoring. Zero training data needed. | Per-scan API cost. Network latency (~1–2.5 s). Needs a fallback for offline. | Ship v1 with this. It is the only option that gets *components* reliably on day one. |
| **B. Hybrid: on-device classifier + vision model** | A small on-device food classifier (top-1000 foods) answers instantly for common single foods; anything under a confidence threshold, or multi-item, goes to option A. | Instant for "an apple". Works offline for common foods. Cheaper at scale. | Two systems to maintain; the classifier gives a label, not components, so it must be paired with DB records that already carry composition. | v2, once scan logs show which foods dominate. |
| **C. Custom-trained vision model** | Train/fine-tune your own classifier + segmenter on a labeled food image set. | Lowest marginal cost. Full control. | Weeks to months to build. Weak on unusual dishes. Still no component decomposition without a separate segmentation model. | Only if per-scan cost becomes the constraint. |

**Requirements for whatever you choose:**

- **Output the contract in §6.2, nothing less.** Especially: `components[]` with `role` (`main` / `secondary` / `garnish`), `preparation` (raw / cooked / frozen / melted / dried / …), and `visual_cues[]`. Hardness of a carrot depends on whether it is raw or cooked; the identifier must say which.
- **Return `label_anchor`** (normalized x, y in the inference image) for each component so Part C can place the floating labels where the food actually is.
- **Confidence is honest.** `confidence < 0.55` on the dish must surface in the UI as an editable name with a subtle *"Is this right?"* affordance (Part C §5.1), and must route the user toward `onFixResultsTap()` without nagging.
- **Prompting guidance for option A:** the system prompt states the app's purpose (braces safety, not nutrition), lists the schema fields with one-line definitions, gives 3–4 few-shot examples covering a single food, a plated multi-component meal, a packaged snack, and a drink, and instructs the model to list *every* distinct edible component including sauces, toppings, and coatings — those are usually the sticky/hard culprits. Ask for `preparation` and `visual_cues` explicitly. Keep the system prompt byte-stable so prompt caching applies; put the image and any per-scan context after it.
- **Never let the model score Sticky / Corrosive / Hard for a food that exists in the database.** Identification and scoring are separate stages on purpose.

### 4.3 Stage 3 — Resolution against the BraceAI Food Database

Each `component.name` is resolved to a `FoodRecord` (§6.3):

1. Exact match on canonical name or any alias (case-, accent-, and plural-insensitive).
2. Fuzzy match (trigram or embedding similarity) with a threshold you tune; ties broken by category match.
3. Match must respect `preparation`: `carrot|raw` and `carrot|cooked` are different records. If only the base food exists, apply the preparation modifier table (§4.4.3).
4. **Miss** → Stage 4 miss path.

Expose this as a typed data-access layer (repository/ORM) over the database so the app, the seed scripts, and the review tool share one schema.

### 4.4 Stage 4 — The BraceAI Food Database (the thing that makes this app *BraceAI*)

No public dataset scores foods for braces. BraceAI owns this data. Build it as a first-class product asset with its own schema, seed pipeline, review workflow, and growth loop.

#### 4.4.1 Scoring rubric — anchors every score is calibrated to

Scores are 0–100 integers. Every score in the database must be defensible against these anchors. Seeding prompts, reviewers, and the miss-path estimator all use the same table.

**Hard** — bite force required, and whether the food is a single hard mass vs. crumbles

| Score | Anchor foods |
|---|---|
| 0–10 | yogurt, pudding, mashed potato, soup, smoothie, ice cream (soft-serve) |
| 11–25 | banana, pancakes, scrambled eggs, soft bread (crust removed), pasta, rice, cooked fish |
| 26–40 | soft-cooked vegetables, soft cheese, deli meat, cake, soft tortilla, boneless chicken (small pieces) |
| 41–55 | sandwich with crust, pizza (soft crust), cooked steak, soft pretzel, apple slices (thin), cereal in milk |
| 56–70 | crusty bread, thin-crust pizza, granola, tortilla chips, dry cereal, corn on the cob (kernels cut off) |
| 71–85 | raw carrot, raw celery, whole apple (bitten), popcorn, bagel, corn on the cob (bitten), pretzels (hard) |
| 86–100 | whole almonds/nuts, hard candy, ice cubes, jawbreakers, corn nuts, pork rinds, bones, unpopped kernels |

**Sticky** — tendency to cling to brackets and pull on wires; chewiness counts

| Score | Anchor foods |
|---|---|
| 0–10 | water, plain rice, lettuce, apple slices, grilled chicken, most vegetables |
| 11–25 | bread, pasta, cheese, banana, yogurt, cake, pancakes (plain) |
| 26–40 | peanut butter (thin spread), honey drizzle, soft cookies, oatmeal, jam |
| 41–55 | melted cheese (pizza), maple syrup on food, marshmallow (soft), raisins, dried mango |
| 56–70 | peanut butter (thick), fruit snacks, soft caramel sauce, chewy granola bar, sticky rice |
| 71–85 | caramel, toffee (soft), licorice, chewy candy, dried fruit leather, mochi |
| 86–100 | gum, taffy, hard caramel, gummy bears/worms, Starburst-type candy, jelly beans |

**Corrosive** — acidity (pH) + sugar load + staining pigment; weight staining higher for ceramic

| Score | Anchor foods |
|---|---|
| 0–10 | water, milk, plain rice, eggs, chicken, bread |
| 11–25 | banana, cheese, oatmeal, most cooked vegetables, unsweetened tea |
| 26–40 | coffee (stains), pancakes with syrup, apple, strawberries, sweet cereal |
| 41–55 | orange, grapes, blueberries (stain), ketchup, sweet yogurt, chocolate |
| 56–70 | orange juice, pickles, tomato sauce, balsamic dressing, sweetened iced tea, red wine (stain) |
| 71–85 | soda (regular), lemonade, energy drinks, sour candy (mild), vinegar-based hot sauce, curry (turmeric stain) |
| 86–100 | lemon/lime juice straight, extreme sour candy (citric/malic acid coating), sports drinks + citrus, undiluted vinegar |

#### 4.4.2 Record schema — see §6.3 `FoodRecord`

Key fields: canonical name, aliases, category, `preparation`, the three raw scores, a one-line `rationale` per score (this is what the explanation uses), `evidence` (rubric anchor it was calibrated against, any source), `status` (`curated` / `provisional` / `flagged`), `review` metadata, `components[]` for composite foods (a "PB&J" record points at bread, peanut butter, jelly).

#### 4.4.3 Preparation modifiers (applied when a base record exists but the preparation variant does not)

| Preparation | Hard | Sticky | Corrosive |
|---|---|---|---|
| raw → cooked / steamed / boiled | ×0.45 | ×1.0 | ×1.0 |
| raw → roasted / baked | ×0.65 | ×1.0 | ×1.05 |
| any → fried / crispy | ×1.3 (cap 100) | ×0.9 | ×1.0 |
| any → frozen | ×1.6 (cap 100) | ×0.8 | ×1.0 |
| any → melted | ×0.3 | ×1.4 (cap 100) | ×1.0 |
| any → dried / dehydrated | ×1.2 | ×1.5 (cap 100) | ×1.1 |
| any → chopped small / shredded / thin-sliced | ×0.6 | ×1.0 | ×1.0 |
| any → pureed / blended | ×0.15 | ×0.9 | ×1.0 |
| any → with sticky topping (syrup, caramel, honey) | ×1.0 | max(own, topping) | ×1.15 |

Record which modifier was applied in `ScanResult.components[].scoring_source` so a reviewer can see it.

#### 4.4.4 Seeding the database (Phase 1, before launch)

Target: **≥ 2,500 records** covering the foods people with braces actually encounter: the top common foods in the launch market, every classic "braces don't-eat list" item, common packaged snacks and candies, drinks, fast-food menu staples, school-lunch staples, and holiday foods. Coverage of the *risky* tail matters more than the safe head — a missing "yogurt" is harmless; a missing "corn nut" is a broken bracket.

Process:

1. **Build the name list** from: a curated list of braces-risk foods (orthodontic patient handouts), a common-foods list for the launch market, and — for packaged goods — product names and ingredient lists from an open product database used *for ingredients only*.
2. **Score in bulk with the model** using the rubric in §4.4.1 verbatim in the prompt, asking for all three scores, a rationale per score, the nearest anchor food, and a self-reported confidence. Run this through the Message Batches API (asynchronous, 50% of the per-token price) with the same structured-output schema as §6.3. Use `claude-opus-5`.
3. **Sanity gates in code before anything is written:** scores within 0–100, rationale non-empty, nearest anchor within ±15 of the assigned score, no record where all three scores are identical, composite records list ≥ 2 components.
4. **Human review queue.** Every seeded record lands as `provisional`. A reviewer (ideally an orthodontist or orthodontic assistant; at minimum a trained team member) approves, edits, or rejects. Approved → `curated`. Build a minimal internal review tool: table view, filter by status/category/score range, inline edit, one-click approve, keyboard shortcuts. Prioritize review of anything with Hard ≥ 60 or Sticky ≥ 60 — those are the records that, if wrong, cause a broken appliance or a user distrusting the app.
5. **Launch gate:** 100% of records with any score ≥ 60 are `curated`. Everything else may launch `provisional` and is labeled as such in the API response (Part C shows an "estimated" micro-label for provisional data — see §5.3).

#### 4.4.5 Growing the database (Phase 2, after launch — the miss path)

When Stage 3 misses:

1. `agentEstimateTexture()` scores the component with the rubric, using the identifier's `visual_cues` and `preparation`. Model: `claude-opus-5`, structured output, adaptive thinking. This runs *in the scan request path*, so it shares the latency budget — keep the prompt short and the schema tight.
2. The result is written to the database as `provisional` with `evidence.source = "scan-estimate"`, the scan ID, and the confidence.
3. The user sees the scores immediately, with the "estimated" micro-label.
4. The record enters the review queue. It is promoted to `curated` when a reviewer approves it, and its score is refined (not replaced) by user corrections via `agentLearnFromCorrection()`: corrections adjust a provisional record by a bounded step (≤ 10 points per correction, weighted by that user's correction history), and never touch a `curated` record without reviewer approval.
5. Repeated misses for the same normalized name are deduplicated into one record.

#### 4.4.6 Do not

- Do not let scores come from a nutrition database's fields directly (sugar grams ≠ stickiness). Nutrition/ingredient data is *input to the rubric*, not a score.
- Do not let the model rescore a food that has a `curated` record. Ever.
- Do not ship a record with no rationale — the explanation layer depends on it.

### 4.5 Stage 5 — Composition (dish-level raw scores)

A dish is as dangerous as its worst component, not its average. For each metric:

```
dish_score[m] = max over components c of ( c.score[m] × prominence(c.role) )

prominence: main = 1.00 · secondary = 0.90 · garnish = 0.75
```

Round each `dish_score[m]` to an integer (half away from zero) **after** the max, before personalization. Record `driver[m] = the component that produced the max` — the explanation names it.

Example (the reference photo — pancakes with blueberries and syrup, all `curated`):

| Component | Role | Hard | Sticky | Corrosive |
|---|---|---|---|---|
| Pancakes | main | 15 | 20 | 25 |
| Maple syrup | secondary | 0 | 48 | 45 |
| Blueberries | garnish | 12 | 8 | 42 |

Dish raw: **Hard 15** (pancakes) · **Sticky 43** (syrup, 48×0.9 = 43.2) · **Corrosive 41** (syrup, 45×0.9 = 40.5 → 41).

### 4.6 Stages 6–8 — Personalize, verdict, explain

**Profile weights** (`agentApplyProfile`, built by `buildBracesProfile()` in onboarding):

| Braces type | Hard | Sticky | Corrosive | Rationale (from build spec §3.2) |
|---|---|---|---|---|
| metal (and `unknown`) | ×1.00 | ×1.00 | ×0.90 | Brackets and wires: hard and sticky are the threats |
| ceramic | ×1.00 | ×1.00 | ×1.15 | Ceramic and clear ligatures stain |
| clear aligners | ×0.60 | ×0.70 | ×1.00 | Trays come out to eat; staining still matters |
| retainer | ×0.50 | ×0.60 | ×0.80 | Most relaxed of the four |

`personalized[m] = clamp(round(dish_score[m] × weight[m]), 0, 100)`

**Cutoffs by sensitivity** (`onSensitivityChange`): a metric is *green* below the Safe cutoff, *red* at or above the Avoid cutoff, *amber* between.

| Sensitivity | Safe if all metrics < | Avoid if any metric ≥ |
|---|---|---|
| 1 — Relaxed | 50 | 80 |
| 2 — Balanced (default) | 40 | 70 |
| 3 — Very Careful | 30 | 60 |

**Verdict** (`agentVerdict`): `Avoid` if any personalized metric ≥ Avoid cutoff; else `Safe` if all metrics < Safe cutoff; else `Caution`. Computed for the dish and for each component (components use their own scores × weights so the floating labels are per-item).

**Summary driver** (the metric named in the one-line summary and used for the Braces score): the metric with the highest personalized score. Ties break Hard > Sticky > Corrosive, because Hard is what causes emergencies.

Check against the build spec's own example: popcorn, Hard raw 72, metal → 72. Sensitivity 1 → 72 < 80 → **Caution**. Sensitivity 3 → 72 ≥ 60 → **Avoid**. ✓ Matches "popcorn reads Caution at level 1 and Avoid at level 3."

Reference photo on metal / Balanced: Hard 15, Sticky 43, Corrosive 37 → not all < 40 → **Caution**, driven by syrup's stickiness. On aligners / Balanced: Hard 9, Sticky 30, Corrosive 41 → **Caution**, now driven by corrosive. Both are sensible — the explanation must say *which* driver, which is why drivers are tracked.

**Explanation** (`agentExplain`): templated, not generated, whenever the driver's record is `curated`:

- `Safe`: *"Soft, not sticky, low acid. Go ahead."*
- Metric line: `"{Metric} {score} — {driver.rationale[m]}"` e.g. *"Sticky 43 — maple syrup coats wires and pulls at brackets."*
- Only when the driver is `provisional` (scan-estimated) may the model write the sentence, and it must be ≤ 20 words, no exclamation marks, present tense.

**Safe swap** (`agentSuggestSwap`, only on Caution/Avoid): query the database for up to three `curated` records in the same category whose personalized verdict is Safe, preferring the closest name/embedding. Deterministic; no model call.

### 4.7 Latency budget (P50 / P95 on a mid-range device, good 4G)

| Stage | P50 | P95 |
|---|---|---|
| Capture → frozen frame on screen | 0 ms (preview frame) | 16 ms |
| Preprocess (crop, resize, hash) | 120 ms | 250 ms |
| Upload inference image (~250–450 KB) | 250 ms | 700 ms |
| Identify (model) | 1,400 ms | 2,600 ms |
| Resolve + score + compose + personalize + verdict + explain | 30 ms | 120 ms |
| Miss path (only if a component is unknown) | +900 ms | +1,800 ms |
| **Results card begins its reveal** | **≈ 1.9 s** | **≤ 4.0 s** |

Levers if over budget: run resolution for early-streamed components while the identifier is still finishing; cache `IdentificationResult` by image hash for 24 h (rescans of the same photo are free); pre-warm the prompt cache with a `max_tokens: 0` request when the camera opens; keep the identification schema tight — every extra field is output tokens.

### 4.8 Privacy, safety, failure handling

- The inference image is transient server-side. Persist it only if the user submits a correction (it becomes training evidence) and say so on the correction screen.
- Strip EXIF GPS on device. Never log raw images.
- If the identifier returns something that is not food (a hand, a table, a pet): `IdentificationResult.is_food = false` → show *"That doesn't look like food"* with Retake. Do not score it.
- If the identifier returns `confidence < 0.35` on the dish: skip scoring, show the failure sheet's *"We couldn't read that"* variant with Retake / Add Manually — a wrong verdict is worse than no verdict.
- Every model call has a timeout that respects the 8 s abort in §3.6, retries once on transient errors, and never retries on a 4xx.
- BraceAI is guidance, not medical advice. The results card carries a one-line footer (§5.4) and *Something broke on my braces* stays one tap away in Support.

---

## PART C — RESULTS CARD

## 5. Results Screen

Match the right phone in the reference photo: the photo stays as the hero, per-item labels float over it, and a white sheet with the scores rises from the bottom.

### 5.1 Layout

```
┌──────────────────────────────────────┐
│ 9:41                        ▪▪▪ ◔ ▮  │
│  (←)      Braces Safety        (…)   │  same chrome as the camera screen, over the photo
│                                      │
│      ╭─────────────╮                 │
│      │ Blueberries │   ╭──────────╮  │  floating labels at label_anchor (§5.2)
│      │ ● Safe      │   │ Pancakes │  │
│      ╰─────────────╯   │ ● Safe   │  │
│   ╭──────────╮         ╰──────────╯  │
│   │ Syrup    │                       │
│   │ ● Caution│         [ photo ]     │
│   ╰──────────╯                       │
│ ╭────────────────────────────────────╮
│ │ (Breakfast)                        │  category chip, 12px, grey wash
│ │ Pancakes with          ( − 1 + )   │  title 22px/600, editable · portion stepper pill
│ │ blueberries & syrup                │
│ │                                    │
│ │ ┌───────────┐  ┌───────────┐       │  2×2 tile grid, 12px gap
│ │ │ ◔ Safe    │  │ ◍ Sticky  │       │
│ │ │  Caution ✎│  │  43     ✎ │       │
│ │ └───────────┘  └───────────┘       │
│ │ ┌───────────┐  ┌───────────┐       │
│ │ │ ◌ Corrosive│ │ ◆ Hard    │       │
│ │ │  37     ✎ │  │  15     ✎ │       │
│ │ └───────────┘  └───────────┘       │
│ │                                    │
│ │ ♥ Braces score            6/10     │  score bar (§5.3)
│ │ ────────────────────────────       │
│ │                                    │
│ │ (✦ Fix Results)   (   Log It   )   │  outlined pill · solid ink pill
│ │              ─────────             │
│ ╰────────────────────────────────────╯
```

- The photo fills the top ~45% of the screen and is the *same* frozen frame from the camera — there is no reload or flicker at handoff (§5.5).
- Sheet: white, 24 px top radius, 20 px padding, drop shadow `0 -4px 24px rgba(0,0,0,0.08)`. It is scrollable if content exceeds the space; the two buttons are pinned to the bottom inside the sheet.
- Title: 22 px / 600, two lines max, editable (`onEditFoodNameTap()`) — a tap turns it into a text field with the caret at the end. When `dish.name_editable_hint` is true (identifier confidence < 0.55), a 13 px secondary-color *"Is this right?"* line sits directly under the title; tapping it enters edit mode. It disappears once the name is confirmed or edited. No badge, no icon, no color — a question, not a warning.
- Portion stepper (`onPortionChange`): 999 px pill with 1 px hairline border, `−  1  +`, 36 px tall. Changes the day's totals, not the ratings (per build spec).

### 5.2 Floating component labels

One per `component` with a `label_anchor`, max 4 (drop `garnish` first if there are more).

- White pill, 12 px radius, 10 px vertical / 12 px horizontal padding, shadow per §2.1.
- Line 1: component name, 14 px / 600 ink. Line 2: 6 px verdict dot + verdict word, 12 px / 500, dot colored per §2.1.
- Position: anchored at `label_anchor`, nudged to avoid overlap with other labels and the top bar using a simple repulsion pass; never covering more than 25% of another label; clamped 12 px inside the photo bounds.
- Tap a label → scrolls the sheet to that component's row in the breakdown (§5.3) and pulses the row's background once.

### 5.3 Score tiles, score bar, and breakdown

**Tiles** (2×2, each 16 px radius, white, 1 px hairline border). Left: 40 px rounded icon square with a 10% tint of the tile's hue. Right: label 13 px secondary, value 20 px / 600 ink. Small ✎ (pencil) at 12 px in the corner opens `onRatingOverride` for that metric (Sticky/Corrosive/Hard) or `onVerdictTap()` for the Safe tile.

| Tile | Icon | Value | Hue of icon wash |
|---|---|---|---|
| Safe | shield/checkmark | verdict word, colored per verdict | verdict color |
| Sticky | droplet/honey | 0–100 | amber |
| Corrosive | citrus/wave | 0–100 | blue-grey |
| Hard | diamond/rock | 0–100 | slate |

Tap the tile body → `onStickyDetailTap()` / `onCorrosiveDetailTap()` / `onHardDetailTap()` opens a small sheet: the metric explanation line, the driving component, and the plain-English "what this metric means" (`onMetricInfoTap`).

**Braces score bar** (the analog of Cal AI's *Health score*): `score10 = round(10 − max(personalized) / 10)` displayed as `n/10`, bar fill colored by verdict. Tap → `onWhyThisRatingTap()` breakdown.

**Breakdown section** (below the bar, collapsed by default with a *"Why this rating"* disclosure): one row per component: name, role tag, three small numbers, verdict dot, and its rationale line. This is where floating-label taps land.

**Provisional data:** if any driver is `provisional`, a 12 px micro-label *"estimated"* appears next to the affected tile value, secondary color, no icon. Tapping it explains that this food is new to BraceAI and invites *Fix Results*.

**Footer (13 px, secondary, always present):** *"Guidance for eating with braces — not medical advice."*

### 5.4 Buttons

| Button | Style | Function | Behavior |
|---|---|---|---|
| ✦ **Fix Results** | Outlined pill, 1 px hairline, ink text, 48 px tall | `onFixResultsTap()` | Opens the correction screen (build spec §6.6). On return with changes, the tiles re-run the count-up for changed values only. |
| **Log It** | Solid ink pill, white text, 48 px tall, primary | `onLogFoodTap()` | Saves the scan, updates the day's safety ring, plays the success animation, and closes to Home. Disabled while an edit is in progress. |
| Retake / Save / Share | In the "…" menu | `onRetakeTap()` / `onSaveToListTap()` / `onShareResultTap()` | Share exports a clean card: photo thumb, food name, four values, verdict, BraceAI wordmark. No UI chrome in the export. |
| **Find a safe swap** | Text button under the tiles | `onSuggestAlternativeTap()` | Only on Caution / Avoid. Shows three Safe foods from `agentSuggestSwap` as a horizontal row of small cards. |

### 5.5 Reveal choreography (from analysis complete to a settled card)

| t (ms) | What happens |
|---|---|
| 0 | Analysis loop stops mid-sweep; the scan line fades over 120 ms. Verdict haptic + chime (§3.6). |
| 0–320 | Title cross-fades *Scanning…* → *Braces Safety*. Brackets fade out 200 ms. |
| 80–400 | Sheet slides up from off-screen with ease-out (`0.16, 1, 0.3, 1`), 320 ms. The photo above it scales 1.0 → 1.04 over the same time (subtle parallax, ease-out). |
| 200– | Floating labels pop in at their anchors: scale 0.85 → 1.0 + opacity, 200 ms, 40 ms stagger, in reading order (top-left first). |
| 320– | Tiles fade + rise 8 px, 220 ms, 35 ms stagger (Safe, Sticky, Corrosive, Hard). |
| 400–1000 | Numbers count up 0 → value over 600 ms ease-out. The Safe tile's verdict word types in the color over 200 ms once its neighbors are ≥ 50% through their count. Score bar fills over the same 600 ms. |
| ~1000 | Buttons fade in, 180 ms. Card is interactive from t = 400 ms onward — the count-up never blocks a tap. |

Reduced motion: sheet cross-fades in, labels/tiles appear together, numbers are instant.

---

## 6. Data Contracts

All stages communicate through these shapes. Field names are fixed; types are indicative. Use structured outputs so model responses validate against §6.2 and §6.3 without hand-parsing.

### 6.1 `ScanRequest`

```jsonc
{
  "scan_id": "uuid",
  "user_id": "uuid",
  "captured_at": "ISO-8601",
  "source": "camera | gallery",
  "image": { "hash": "sha256", "width": 1568, "height": 1176, "bytes": "…" },
  "viewfinder_crop": { "x": 0.16, "y": 0.22, "w": 0.68, "h": 0.68 },   // normalized, informational
  "profile": {
    "braces_type": "metal | ceramic | aligners | retainer | unknown",
    "sensitivity": 1 | 2 | 3
  },
  "locale": "en-US"
}
```

### 6.2 `IdentificationResult` (output of Stage 2)

```jsonc
{
  "is_food": true,
  "dish": { "name": "Pancakes with blueberries & syrup", "category": "meal | snack | drink | dessert", "confidence": 0.93 },
  "portion": { "count": 1, "unit": "plate", "confidence": 0.6 },
  "components": [
    {
      "name": "pancakes",
      "role": "main | secondary | garnish",
      "preparation": "cooked",                          // raw | cooked | fried | frozen | melted | dried | chopped | pureed | none
      "visual_cues": ["fluffy", "stacked", "soft"],
      "estimated_share": 0.7,                           // 0–1 share of the dish
      "label_anchor": { "x": 0.52, "y": 0.48 },         // normalized in the inference image
      "confidence": 0.95
    },
    { "name": "maple syrup", "role": "secondary", "preparation": "none", "visual_cues": ["glossy", "pooled", "sticky"], "estimated_share": 0.15, "label_anchor": { "x": 0.30, "y": 0.62 }, "confidence": 0.88 },
    { "name": "blueberries", "role": "garnish", "preparation": "raw", "visual_cues": ["whole", "small", "dark-pigmented"], "estimated_share": 0.15, "label_anchor": { "x": 0.55, "y": 0.30 }, "confidence": 0.97 }
  ],
  "notes": "optional free text, ≤ 200 chars, not shown to the user"
}
```

### 6.3 `FoodRecord` (a row in the BraceAI Food Database)

```jsonc
{
  "id": "food_01H…",
  "name": "maple syrup",
  "aliases": ["pancake syrup", "syrup"],
  "category": "condiment",
  "preparation": "none",
  "scores": { "hard": 0, "sticky": 48, "corrosive": 45 },
  "rationale": {
    "hard": "Liquid; no bite force.",
    "sticky": "Coats wires and pulls at brackets; sugar film lingers.",
    "corrosive": "High sugar feeds acid-producing bacteria around brackets."
  },
  "anchors": { "hard": "water", "sticky": "maple syrup on food", "corrosive": "orange" },
  "components": [],                        // non-empty for composite foods (ids of other records)
  "status": "curated | provisional | flagged",
  "evidence": { "source": "seed-batch-2026-09 | scan-estimate | reviewer | correction", "scan_id": null, "model_confidence": 0.9 },
  "review": { "reviewed_by": "user id or null", "reviewed_at": null, "version": 3 },
  "created_at": "ISO-8601", "updated_at": "ISO-8601"
}
```

### 6.4 `ScanResult` (what the results card renders and what gets logged)

```jsonc
{
  "scan_id": "uuid",
  "dish": { "name": "Pancakes with blueberries & syrup", "category": "meal", "name_editable_hint": false },
  "verdict": "Caution",
  "scores": { "hard": 15, "sticky": 43, "corrosive": 37 },          // personalized
  "raw_scores": { "hard": 15, "sticky": 43, "corrosive": 41 },
  "braces_score_10": 6,
  "drivers": { "hard": "pancakes", "sticky": "maple syrup", "corrosive": "maple syrup" },
  "explanations": {
    "summary": "Caution — the syrup is sticky.",
    "hard": "Hard 15 — pancakes are soft and need little bite force.",
    "sticky": "Sticky 43 — maple syrup coats wires and pulls at brackets.",
    "corrosive": "Corrosive 37 — sugar in the syrup feeds acid around brackets."
  },
  "components": [
    { "name": "pancakes", "role": "main", "verdict": "Safe", "scores": { "hard": 15, "sticky": 20, "corrosive": 23 },
      "record_id": "food_…", "record_status": "curated", "scoring_source": "db", "label_anchor": { "x": 0.52, "y": 0.48 } },
    { "name": "maple syrup", "role": "secondary", "verdict": "Caution", "scores": { "hard": 0, "sticky": 48, "corrosive": 41 },
      "record_id": "food_…", "record_status": "curated", "scoring_source": "db", "label_anchor": { "x": 0.30, "y": 0.62 } },
    { "name": "blueberries", "role": "garnish", "verdict": "Safe", "scores": { "hard": 12, "sticky": 8, "corrosive": 38 },
      "record_id": "food_…", "record_status": "curated", "scoring_source": "db", "label_anchor": { "x": 0.55, "y": 0.30 } }
  ],
  "has_provisional": false,
  "safe_swaps": [ { "record_id": "food_…", "name": "pancakes with butter", "verdict": "Safe" } ],
  "profile_used": { "braces_type": "metal", "sensitivity": 2 },
  "timings_ms": { "preprocess": 110, "upload": 240, "identify": 1380, "score": 22, "total": 1752 },
  "images": { "thumb": "local-uri", "original": "local-uri" }
}
```

### 6.5 `Correction` (from `onSubmitCorrectionTap`)

```jsonc
{
  "scan_id": "uuid",
  "wrong_food": true,
  "corrected_dish_name": "…",
  "corrected_components": [ { "name": "…", "record_id": "food_… or null" } ],
  "overrides": { "sticky": 70 },           // only metrics the user dragged
  "note": "free text",
  "consent_to_store_image": true
}
```

---

## 7. Acceptance Criteria

The feature is done when every line below passes on a mid-range device from ~3 years ago and on a current flagship.

### 7.1 Scanner UI

- [ ] Camera opens to a live preview in ≤ 600 ms from tap on *Scan Food* (warm) / ≤ 1.2 s (cold).
- [ ] Viewfinder brackets match §3.2 geometry to the pixel at 1× and 3× device scale; all six states are reachable and animate per §3.5.
- [ ] Capture sequence measures ≤ 450 ms from shutter tap to visible analysis loop, with the frozen frame never replaced by a blank or spinner.
- [ ] Capture resolution ≥ 12 MP on every supported device; high-res mode used only when capture latency < 300 ms.
- [ ] Inference derivative is ≤ 1568 px long edge and ≤ 600 KB; original never leaves the device (verified by network capture).
- [ ] No dropped frames in any animation on the 3-year-old device (measure with the platform's frame profiler).
- [ ] Reduced-motion and Sounds/Haptics toggles are honored everywhere in this doc.
- [ ] Denied-permission, offline, low-light, and no-subject states all render their designed copy — no raw error strings.

### 7.2 Pipeline

- [ ] The **golden set** below returns the expected verdicts on the given profiles (unit tests, no model call — records are seeded fixtures).
- [ ] Two scans of the same `curated` food on the same profile yield byte-identical `scores` and `explanations`.
- [ ] A component that is not in the database produces a `provisional` record, an "estimated" micro-label, and a review-queue entry — and a second scan of it hits the database (no second model estimate).
- [ ] P95 total ≤ 4.0 s over 200 real scans on 4G; 8 s abort path renders the failure sheet.
- [ ] Non-food images (hand, table, blank wall) never produce scores.
- [ ] Prompt cache read tokens are non-zero on consecutive identification calls (system prompt is byte-stable).
- [ ] Seed batch produces ≥ 2,500 records; 100% of records with any score ≥ 60 are `curated` before launch.

**Golden set.** Fixture raw scores are given as `Hard / Sticky / Corrosive` and sit inside the §4.4.1 anchor bands. Profile is metal / Balanced (sensitivity 2) unless noted. Expected values were computed with the exact rules in §4.5–4.6 (round half away from zero); they must match to the integer.

| Food (fixture raw H/S/C) | Profile | Personalized H/S/C | Expected verdict | Summary driver |
|---|---|---|---|---|
| Plain yogurt (5/15/15) | metal, 2 | 5/15/14 | Safe | — |
| Banana (15/20/20) | metal, 2 | 15/20/18 | Safe | — |
| Pancakes, blueberries & syrup — §4.5 components | metal, 2 | 15/43/37 | Caution | Sticky (syrup) |
| Same components | aligners, 2 | 9/30/41 | Caution | Corrosive (syrup) |
| Popcorn (72/10/15) | metal, **1** | 72/10/14 | Caution | Hard |
| Popcorn (72/10/15) | metal, **3** | 72/10/14 | Avoid | Hard |
| Raw carrot sticks (78/5/12) | metal, 2 | 78/5/11 | Avoid | Hard |
| Steamed carrots — from raw carrot via `cooked` modifier (35/5/12) | metal, 2 | 35/5/11 | Safe | — |
| Whole apple (76/8/34) | metal, 2 | 76/8/31 | Avoid | Hard |
| Thin apple slices — from whole apple via `chopped` modifier (46/8/34) | metal, 2 | 46/8/31 | Caution | Hard |
| Whole almonds (92/10/5) | metal, 2 | 92/10/5 | Avoid | Hard |
| Caramel candy (40/82/50) | metal, 2 | 40/82/45 | Avoid | Sticky |
| Chewing gum (20/98/20) | metal, 2 | 20/98/18 | Avoid | Sticky |
| Regular soda (0/5/80) | metal, 2 | 0/5/72 | Avoid | Corrosive |
| Regular soda (0/5/80) | ceramic, 2 | 0/5/92 | Avoid | Corrosive |
| Black coffee (0/2/36) | metal, 2 | 0/2/32 | Safe | — |
| Black coffee (0/2/36) | ceramic, 2 | 0/2/41 | Caution | Corrosive |
| Cheese pizza — crust main (48/10/20), melted cheese secondary (5/45/15), tomato sauce secondary (0/10/50) → dish raw 48/41/45 | metal, 2 | 48/41/41 | Caution | Hard (crust) |
| Ice cubes (100/0/0) | metal, 2 | 100/0/0 | Avoid | Hard |
| Photo of a hand | any | — | *no verdict* — "That doesn't look like food" | — |

### 7.3 Results card

- [ ] Handoff from analysis to results has no photo reload/flicker (same frame instance).
- [ ] Reveal choreography timings in §5.5 are met; card is interactive from t = 400 ms.
- [ ] Floating labels never overlap each other by more than 25% or leave the photo bounds.
- [ ] Every tile, the score bar, the title, the stepper, and both buttons wire to the build-spec functions named in §5.
- [ ] Share export is a clean card with no UI chrome.
- [ ] Footer disclaimer present on every result.

---

## 8. Build Order for This Feature

1. **Contracts first** (§6) — types, validation, fixtures for the golden set.
2. **Database schema + repository layer + seed script + review tool** (§4.4). Get 200 hand-checked records in before touching the model so the pipeline can be tested deterministically.
3. **Pipeline stages 3–8** (§4.3–4.6) against fixtures. Golden set green.
4. **Stage 2 identifier** (§4.2) behind the `IdentificationResult` contract; then the miss path (§4.4.5).
5. **Camera screen** (§3) with `idle` → `capturing` → analysis loop, using a stubbed pipeline that returns the reference-photo `ScanResult` after 1.8 s. Nail the motion here before wiring real data.
6. **Results card** (§5) against the stub.
7. **Wire real pipeline; measure latency; tune** (§4.7).
8. **Edge states, reduced motion, haptics/SFX, permissions** (§3.8, §2.3).
9. **Full seed batch + review to launch gate** (§4.4.4).

Report back at the end of steps 3, 5, and 7 with measurements against §7 before continuing.

---

## 9. Out of Scope for This Prompt

Barcode pipeline (`agentBarcodeLookup`), ingredient-label OCR (`agentLabelReader`), the Home dashboard, History, Custom Food Builder internals, streaks/badges (`agentStreakTracker`), daily tips, onboarding, auth, paywall. Buttons that lead to these must navigate or stub cleanly — never dead-end.

---

*Companion to "BraceAI" and "BraceAI Functions/Agents". If a screen or function changes here, update those docs in the same change.*
