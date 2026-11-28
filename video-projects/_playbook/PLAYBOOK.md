# Video Production Playbook (v2)

Every agent (planner, plan reviewer, builder, sound, QA Director, fixers) reads this first.
Pipeline: **brief → script → camera → effects → sound → polish pass → premiere**.
Sources: 21 open-source repos, distilled in `research/notes_{taste,camera,story}.md` (each rule cites repo/file).
Licence rule: onetake, anything2explainer = PolyForm Noncommercial; lemo-opuscar Markdown = CC BY-NC.
Use their *ideas* only — never copy their code or text. Everything else cited is MIT / Apache-2.0.

Standing standards (unchanged): 4K60 + 1440p60 + 1080p60 X-upload + phone copy; point lands muted ≤ 3 s;
text readable without pausing; real 3D camera, not overdone; palette graphite #141416 / yellow #FFD60A /
white #F5F5F0 / mint #3DDC97 / grey #A3A3AB, no blue/orange as our own scheme; real app UI recreated faithfully;
fictional people; "Concept" chip always visible; deterministic `renderFrame(t)`.

---

## 1. Brief (planner)
- Write **three directions** on fixed cards (hook, world, hero device, ending). Render **one real key frame each**
  and pick by looking, not by prose. Then render 4 stills of the chosen one before the full build.
- One-sentence test: a stranger must be able to say the feature in one sentence from the contact sheet alone.
- Novelty check: ≥ 4 of these 6 must differ from the previous video — hook device, world, hero camera move,
  type treatment, music key/tempo, ending device.

## 2. Script and structure
- 30 s launch shape: hook 0–1.5 s → context to 3 s → 3–4 body beats → payoff 22–27 s → calm CTA.
  Climax at 70–85 % of the length.
- **Energy curve**: score each bar 0–10 in the plan as a rhythm sheet (`bar | energy | new events | sound`).
  Hook 2–4 events/bar, peak 4–8; never more than 2 bars with nothing new. One burst (5–8 cuts in ~5 s)
  somewhere in 30–60 % of the runtime. At every section boundary change ≥ 2 dimensions (scale, colour, space, sound).
- **Copy tells to avoid**: ≤ 1 "X. Y." staccato heading per video, ≤ 2 "not X, but Y" frames, no drumbeat
  fragments ("Every. Single. Call.") unless it is THE one. No default AI names (Maya, Alex, Sarah…) — pick specific ones.
- The CTA is never the smallest line on screen.

## 3. Camera and motion
- One world, one camera (we keep our CSS-3D engine). **One hero device per film** (crash-zoom, drone-dive,
  exploded view, orbit, portal zoom-through, tilt reveal, whip-brake) — table in `notes_camera.md` §shots.
- Scale/distance interpolates in **log space** so a push reads as one speed. Lead the subject by ~0.1 s.
- Named curves only: entrance `cubic-bezier(.22,1,.36,1)`, travel `(.65,0,.35,1)`. Exits = 60–75 % of entrance
  length. Staggers 30–80 ms. Every entrance animates 2–3 properties, never just opacity.
- Prefer UI expand/collapse, masks and per-word rises over fades and blur-ins. Design every exit.
- **No handheld shake** in bright UI promos. At most 2–3 landing hits per film.
- **Motion blur**: on flights, render 4–8 sub-frames across a 180° shutter and average them (cap streaks ~8 px);
  still frames render once. (Idea from onetake/Remotion; our own implementation.)
- **Sharp text in 3D**: render at final size (CSS `zoom`) and scale down; never scale a small layer up.
  Avoid whole-scene `filter:blur()` during flights (render cost ×3) — blur only the background layer, ≤ 5 px.
- Clamp every interpolation on both ends. Give each scaled camera layer its own `overflow:hidden` viewport.
- GSAP (free, all plugins, GSAP licence) only when we need SplitText / MorphSVG / CustomEase — drive a **paused**
  timeline with `tl.seek(t)` inside `renderFrame`. Three.js only for real 3D objects / lighting / DOF —
  no `THREE.Clock`, `preserveDrawingBuffer:true`, render synchronously in `renderFrame`, DOM type on top.
  Blender: model only, export GLB, animate in three.js.

## 4. Type and look (anti-"AI look")
- **Fonts**: Inter, Instrument Serif, Geist, Space Grotesk, Fraunces, Plus Jakarta Sans etc. are on the
  overused list (`notes_taste.md` #1). Inter/SF-style is allowed **only inside recreated real UI**.
  The video's own display/serif/caption voice must use a face not on that list. `font-synthesis:none`,
  `tabular-nums` on any changing number.
- Heavy display tracking 0 to −0.02em (not −0.05em).
- **No tracked mono ALL-CAPS eyebrow labels** ("INTRODUCING", "A CONCEPT FOR…"). Use sentence case.
- Text sizes at 1080p: captions ≥ 56 px rendered height, all other text ≥ 40 px (old 28 px floor is retired).
- Read-time floor per text block: `letters / 15 + 1.5 s` fully still, sharp and opaque.
- **Film finish** (ffmpeg, after the downscale, deterministic): luma-only temporal grain
  `noise=c0s=2:c0f=t` (no chroma noise), optional subtle halation (threshold .9, warm tint, .22 mix),
  saturation ≈1.05. Re-check that the yellow still reads #FFD60A after grading. Drop in-page noise layers.
- Exposure: ≤ 0.5 % clipped pixels, ≤ 2 % near-white per frame.

## 5. Sound
- **Tempo from cuts**: choose the BPM (search ~90–128) that puts the most planned cuts on the 8th-note grid;
  compute each cut from its beat index, never by summing rounded beats.
- Music: a 3–4 note motif that returns at the end as a sonic logo; an empty bar before the drop; energy ≤ 0.7
  under voice. Scene-level arrangement, light swing (~18 ms), a fill on the last beat of a section.
- **SFX discipline**: ~8–15 cues per 30 s; ≤ 1 impact and ≤ 1 chime-type hero sound. Land on the frame the
  element lands. Repeats alternate two variants with a falling level (−8 → −12 dB). Real-object sounds
  (switch, paper, shutter) over game beeps; let some visible taps stay silent.
- Never pump the camera on every beat; ≤ 3 whole-frame impacts per film, ≥ 16 beats apart. Moves start
  40–190 ms before a hit; the hit itself is not eased.
- **Voice mix**: duck bed ~ −9 to −10 dB plus a ~5 dB dip at ~2.2 kHz under words; bed sits ~12 LU under
  the voice; don't swell the bed back in pauses shorter than ~2 s. Duck per hit type (impact 6, stamp 4, thud 3 dB).
- Master −14 LUFS integrated, true peak ≤ −1.5 dBTP measured **after** encoding (4× oversampled).

## 6. Capture and encode
- Deterministic guards: snap seek times to the frame grid; pause all CSS/WAAPI animations and set them to t;
  fonts and images ready before frame 0; verification pass = seek away, re-render a frame, compare bytes.
- Faster capture: CDP `Page.captureScreenshot` (`optimizeForSpeed`) can be 3–5× faster than `page.screenshot`.
  Lossless PNG frames, not JPEG.
- **Colour fix (mandatory)**: convert RGB→YUV as BT.709, not ffmpeg's default BT.601 — see `encode_template.sh`.

## 7. QA Director additions (on top of the 12 criteria, all ≥ 8)
- Run `scripts/qa_motion.py <video>`: flags flat films (motion spread < 0.35), dead time (≥ 2.5 s with nothing
  moving = FAIL; 1–2.5 s = warn, fine for reading holds), single-frame pops and an empty frame-0 thumbnail.
  Baseline: Share Shield has 3 dead runs (2.6–3.4 s), Unfollow Alerts 8 (up to 5.3 s). Fix for new videos:
  keep text still but give long holds a slow camera drift or ambient motion so the frame never freezes.
- Rhythm: shot-length variation ≥ 0.25; ≥ 25 % of frames are holds.
- Layout probe: no readable element outside the safe frame, clipped, spilling or overlapping.
- For each key moment, review before / first / middle / last / settled frames plus 0.2 s strips.
- "Carry": something visibly survives and moves across every scene boundary.
- Ask: "Where did attention drop or go flat?" and "Could a stranger say it in one sentence?"
- Checks from §2, §4 and §5 above (copy tells, fonts, eyebrows, sizes, SFX count, loudness after encode).
- Cap: at most 3 fix rounds, then ship the best version and list what remains.
