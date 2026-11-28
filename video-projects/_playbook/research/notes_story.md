# notes_story.md — story, pacing, sound, polish, QA (transferable items only)
Tags: **[NEW]** not in pipeline · **[HAVE]** already in share-shield pipeline · **[PART]** partially there / sharpen.
Licenses: huashu-motion MIT (default music library = author waiver, "no warranty vs Content ID") · cinematic-video-skill MIT ·
marketing-videos MIT · openscreen MIT · video-motion-craft MIT + Apache-2.0 parts (from video-shotcraft, see THIRD-PARTY-NOTICES) ·
anything2explainer **PolyForm Noncommercial (commercial use of toolkit needs author's permission) → take ideas only, copy no code/text** ·
remotion "skills" = docs under Remotion's company license (no LICENSE file) → guidance only. Nothing was run or installed.

## 1. Brief → script templates (launch / ad film)
- [PART] **One message test** (marketing-videos docs/process.md §1; openscreen-demo §2): one sentence a stranger remembers; every scene
  advances it or is cut; "widening the promise right before the title card is how films go mushy." Add as plan-reviewer reject rule.
- [NEW] **Director card per direction** (huashu director.md §4) — planner should emit 3 directions (A Fit / B Amplify / C Unexpected,
  exactly one "depth" direction, never three quiet ones) in this exact block, then render ONE real key frame each:
  `A·<name> language:<id> look:<type,material,light> | Palette: role #hex share — from:<source> | Logline: film in 1 sentence w/ hook+ending |
   Why it fits: message shape + personality sentence | Feel: route, BPM, events/bar, what first 3 s show muted | Risk:`
- [NEW] **Personality sliders** −2..+2 with evidence (director §3): precise↔playful (easing/shape), calm↔energetic (BPM, cut density),
  premium↔accessible (negative space, density), technical↔human, established↔new → one sentence ("Precise, calm, premium… Linear-like")
  that is the brief for every later choice. Brand calm sets the LOOK, not the energy: launch default is energetic (100–125 BPM, onset ≤3 s).
- [NEW] **Message-shape table** (director §2): Claim→kinetic type/3D object; Workflow→cursor-demo/continuous morph; Mechanism→diagram;
  Evidence→data story; List→one object becomes each; Transformation→split/morph; Story→character. Our concept videos = Workflow (+Claim end).
- [NEW] **Launch film skeleton 30–90 s** (huashu library/formats.md): cold open on result or problem (0–5 s) → 2–4 capability moments,
  each a distinct visual → optional non-UI spectacle → proof → availability line + mark held 2–4 s. **Climax at 70–85 %**, last seconds resolve.
  Launch sting 6–15 s @120 BPM/32 beats: hook in motion 0–4 B → product does the one thing 4–16 B → hero on drop 16 B → payoff 20–26 B → mark 26–32 B.
- [NEW] **30 s reel structure** (video-motion-craft motion-laws R6): 0–1.5 HOOK (movement in first 15 frames) · 1.5–3 CONTEXT · 3–22 BODY 3–4 beats
  (HIT → hold 15–20 fr → build) · 22–27 PAYOFF (biggest animation) · 27–30 CTA calm. New visual element ≤ every 90 fr (3 s @30).
- [PART] **Script as data** (marketing-videos src/example/script.ts): `{from,to,text,emphasize:[substr]}` per line = single source for captions,
  scene timing, SFX. Ours: timeline.js + timing_final.json; ADD `emphasize` → accent-colour words + where SFX/hit lands.
- [NEW] **Tagline rule** (motion-laws C2): "feature name + concrete benefit", never metaphor alone; a lead-in title card before the key feature.
- [NEW] **Copy rewritten after picture lock** (C1): every line re-checked against what is actually in frame; no mute animation >3 s w/o caption.
- [HAVE] Fictional data, labelled concept, no real customer data (openscreen-demo §2, marketing-videos truthfulness rule).
- [NEW] **Meta-story option** (formats.md): ~half of Oct-2026 launch films: the film is the product's output (prompt typed → film is result;
  pull-back reveals the editor). Good "C · Unexpected" card for concept videos.

## 2. Hook rules
- [HAVE] Point readable muted ≤3 s; frame 0 works as thumbnail.
- [NEW] Hook is an **onset**, not frantic: 14/21 measured launch films had first cut/onset <3 s, but only 3/18 cut 3× in first 5 s and most
  opened **6–20 dB under their peak** (huashu rhythm.md §2). → don't open at max loudness; open with a hit + room to climb.
- [NEW] **Frame-0 poster metric** (huashu cli/lib/qa.js): approved films had 7–94 % "content" pixels (away from median grey) and 2–18 % edge
  pixels in frame 0; blank/black/lone-mark <2.5 % / <1.2 % = empty poster. Opening: strongest second in first 5 s had motion 2–24 (median ~6,
  96×54 gray mean-abs-diff units), no still stretch >1.1 s; flat opening = peak <1.5 or ≥1.5 s still.
- [NEW] Openscreen-demo §2: "first 3 s show the RESULT … no setup screen, no logo intro". Title fully drawn & readable by 2.5 s.
- [NEW] ECU → hard pull-out on beat 3 as a hook move (rhythm.md §7 example sheet); "one hero, complete action arc" ≥3 s (motion-laws Q5/R3).

## 3. Pacing / beat structures
- [NEW] **Route choice** (rhythm.md §1): Continuous (0–2 cuts) / Montage / **Hybrid = continuous spine broken by 1–2 bursts** (default for
  "tech/cool" launch). Measured 21 launch films: music-driven ones shot every 1.8–3.5 s (median shot 1.2–2.2 s, 15–33 cuts/min).
- [NEW] **Energy curve 0–10 per stretch** written BEFORE beat map; shapes that work: hook ≤3 s, climb in nameable steps, **burst of 5–8 cuts in
  5 s at ~37 % (30–60 %)**, hero on strongest musical point after burst, optional **stop 0.5–1.6 s near-silence then slam**, resolve.
  Boring = flat 3–5 with a hit at end; build peaking in last 2 s.
- [NEW] **Events per bar table** (rhythm.md §3): hook 2–4 (moves 0.25–0.5 s) · build 2–4 rising · stop 0–1 · peak 4–8 (½–1 beat/shot) ·
  resolve 1–2, hold ≥1.5 s on mark. Hard rule: **no stretch >2 bars without something new** except a planned stop.
  Burst shape (Vercel 115 BPM): 1.67,1.37,1.10,1.00 s then 13 one-beat cuts within 28 ms of beat, then 1.10, 3.04 s = accelerate→lock→release.
- [NEW] **Contrast schedule**: change ≥2 of {shot scale, speed, ease family, camera still/travel/whip, density, colour/ground, music texture}
  at every section boundary, ALL at the drop.
- [NEW] **Rhythm sheet** row format (rhythm.md §7): `stretch | bars | energy | events/bar | route moves | music` → plan reviewer checks:
  hook ≤3 s? burst 5–8 cuts/5 s? hero on strongest musical point? ≥2 changes per boundary? any 2-bar gap?
- [NEW] **Beat-map row** (director §5): `bar.beat | time | what happens | language move | sound`; plus **continuity chain**: one line per
  transition naming the object/colour that carries the eye (`send button → orange wok → lime flood`); unnamed link = a cut (keep only if intended).
- [NEW] **Four stills gate**: hook frame, hero moment, densest frame, end card rendered for real before full build; "if a still isn't a poster, the film won't be".
- [NEW] **Slide test + 5 exits** (huashu punch-up.md §3): "could this frame be a slide?" → full bleed / macro / in-space (row in perspective) /
  all-at-once wall / collision; never same exit twice running. Label stays in ONE screen-space position across stretches.
- [NEW] **"Frame is on the change"** (punch-up §4): when something edits/changes the camera is already on it, it fills ≥⅓ frame.
- [NEW] **No still frame anywhere**: every hold drifts 3–6 % scale linear until next move (punch-up §5) — vs motion-laws R5 "≥3 moments of complete
  stillness" + wordmark holds ≥1 s still (R1). Reconcile: drift on content holds, true stillness on mark/stop/key number.
- [NEW] **Speed = acceleration**: mass entrances accelerate (card-dealing metaphor), 0.5 s full stillness after board fills (R2).
- [NEW] "First version is always one notch too fast": 6/6 feedback rounds said slower (R3). Interactions at live-human speed.
- [PART] Reading time. Ours: 0.17 s + 0.045 s/char/word. Cross-checks: openscreen callout ≥1.5 s and ≥1 s per 15 chars (or +1 s per 4 words);
  ≤6 words/callout, ≤42 chars/line, 2 lines; cinematic-video: everything visible by 40–60 % of scene, hold 3–5 s after last element; typing
  12–14 cps body, must end ≥2 s before cut. marketing-videos: "if a viewer can't finish reading, add time, don't cut copy".
- [NEW] **Half-frame cut offset**: put cuts at `(floor(t*fps)+0.5)/fps` so motion-blurred renders never blend two shots; quantise counters to whole frames (punch-up §5).
- [NEW] Continuous-camera product demo grammar (huashu product-demo-continuity.md, ChatGPT dot demo teardown): wide (recognise device) →
  input close-up (camera still while text grows) → wide (what happened) → side-by-side (primary readable, secondary only recognisable) →
  detail push → result notification that answers the opening request. "Short moves, long reads": move 0.3–0.8 s, read separately timed.
  Framing math: wrapper translate `x = vx − bx − s·fx`, `y = vy − by − s·fy` (focus (fx,fy) local, target (vx,vy), layout origin (bx,by), scale s).
  Don't cut "click = instant done" — keep a visible working state (implies fake speed otherwise).

## 4. Music generation — huashu-motion (can we port to numpy? YES)
Files: cli/lib/dsp.js (227 l, primitives), fx.js (322 l, FDN reverb/EQ/glue), score.js (679 l, styles/plan/render), sound.js (SFX + mixdown + duck).
All deterministic (mulberry32-style rng(seed); seed = hash(brand)), 48 kHz Float32, pure JS loops → trivial to vectorise in numpy.
- **Algorithm (built-in direction, score.js plan())**: scene labels = sections. **BPM chosen to put cuts on the 8th-note grid**:
  `pickBpm`: scan bpm in style range step 0.25, err = Σ(cut − round(cut/E)·E)² with E = 30/bpm (+ tiny centre penalty) → pick min. [NEW — we fix BPM=112 by hand]
  Root/loop/motif picked by `hash(seed:salt) % n`; energy per section: floor + (1−floor)·i/(k−2), with drop: ramp to 0.8 before, 1.0 at drop, 0.9 after,
  outro 0.3; **capped at 0.7 when voiced** (VO present). Energy gates which roles play (pad → pulse → kick/hats → bass → lead in octaves).
  Brand **motif** (3–4 scale degrees) opens and closes the film = sonic logo. Drop gets a "suck" breath (1 beat) + reverse crash + subdrop.
  Endings: ring | button (home-chord hit + reverb tail on end card) | stop.
- **Voices (dsp.js) — port list**: polyBLEP saw/square/tri `osc`; `partials(f, list[[ratio,amp,tau]])` struck notes; Karplus-Strong `ks` with
  fractional delay (keep 0.97–0.999); piano = 10 inharmonic partials `fk=f·k·√(1+B k²)`, B=0.00025·(f/262)^0.5, 2 detuned strings ±0.0004,
  two-stage decay (τ·0.22 / τ·2.2), felt thump (LP noise 900+1800·vel, τ 8 ms); rhodes = 2-op FM, index (0.6+1.6vel)·e^(−t/0.3);
  `ensemble` 5 detuned saws ±0.8 % → LP 2200 (strings/pads); `synth` filter-env lo→hi closing over `close`; sub808 = sine with pitch punch
  ×2.2 decaying τ12 ms + tanh drive 2.2 (reads on phone speakers); 808 metal hats = six squares 205.3/304.4/369.6/522.7/540/800 Hz → 2× HP 7 kHz;
  Schroeder reverb combs 1116/1188/1277/1356 (L), +23 samples R, allpasses 556/441, fb 0.78–0.9; braam = 6-voice ensemble + octave-down, drive 1.4.
  `pump()`: kick-keyed gain dip depth·(1−u)^2.2 over 0.9 beat on pad bus. [PART — we have sidechain]
- **Composer mode**: ABC-notation score with `!mark:name!` sync points; each stretch between marks re-tempoed to land both ends exactly;
  >~8 % bend ⇒ wrong bar count (add/remove a bar or switch one to 3/4, don't bend tempo). Rules worth copying into synth_music.py:
  motif stated early → transformed mid → sonic logo at end; roles in own registers, never two parts same octave; lift a whole step at reveal
  approached from its dominant; **the bar before the drop is the most important empty bar**; hook one dynamic lower than drop.
- **Anti-sameness**: "soundprint" (tempo, key, band) compared against recent films; warn if same band. [NEW — add a soundprint line to plan.md and
  compare with previous video's synth_music.py header]. 16 "worlds" with BPM ranges + product fit (music.md): pulse minimalism 130–150 (AI/infra),
  UK garage 128–134 (consumer/phone), minimal techno 122–128, lo-fi 76–90 (calm productivity), ambient glass 60–80 (privacy/calm), jazz trio,
  synthwave 96–112… Privacy/calm row = ambient glass · lo-fi · lyrical waltz (relevant to Share-Shield-type concepts).
- **Author's own verdict**: "Synthesized music is the weakest part of this tool… real track first" (sound.md). Their library tracks are AI-generated,
  rights waived, no warranty vs Content ID. Option: keep numpy synth but borrow structure rules above.
- **cinematic-video-skill template/tools/music.py (MIT, already numpy+scipy, 249 l) — closest drop-in**: timeline.json scenes with `level` 0–8 drive
  arrangement; 3-3-2 syncopation (16th steps 0,3,6,8,11,14); L1 half-time kick (0,6,10); L2+ four-on-floor, pickup kick step 14 every 4 bars;
  bass offbeat pump (2,6,10,14) → rolling 16ths sans downbeat; hats 16ths vel [0.42,0.3,0.95,0.32] + **swing +18 ms odd 16ths**; ghost snares 7,10,15;
  **tom+snare fill in last beat of every scene** (marks each cut); 8th snare roll bar before a card, 32nd roll + riser, impact on next downbeat;
  pad/bass duck ~72 % per kick τ≈0.13 s; harmonic rhythm accelerates (2 bars/chord → 1 at L3+); pad LP cutoff by level [700…3500];
  master: normalise 99.95th pct, tanh drive 1.15 (1.7 killed crest to ~8 dB). Use `oaconvolve`/cumsum, never long np.convolve.

## 5. Music-to-cut sync
- [NEW] **Cuts snapped to beats; hero on downbeat/drop** (huashu sound.md): check list "every scene cut >80 ms from nearest beat" (any beat, not only bar 1).
  For our VO-led timeline: VO words fix the beats → pick BPM with `pickBpm` over the VO-driven cut times instead of fixed BPM, then nudge cuts.
- [NEW] **Beat-sync acceptance (video-motion-craft beat-sync.md)**: if a real/external track: librosa beats → least-squares fit `t_i=t0+iT`
  (scalar tempo can be off 2 %); residual ≤±15 ms; test 0.5×/1×/2× (kicks should land on integer beats); grid metrics match ≥98 %, mean <10 ms,
  drift <5 ms; store float seconds, convert to frames ONCE. Timeline in beats: `beatT(n)=BEAT0+OFFSET+n·T`, keep source BEAT0 and output offset
  in separate constants. Sparse accents → anchor to real attack, not grid. Post-render measure: all cuts within 3 frames; at 60 fps quantisation ±8.3 ms.
- [NEW] **Full-frame hits ≤3 per video**, each on a strongest hit, ≥16 beats apart; beat-synced motion lives on element layer, never camera-per-beat
  ("camera jitters to the beat" complaint). A pump series ≤4 beats, once.
- [NEW] Accelerating cut ladder e.g. `CUT_BEATS=[48,49.5,50.5,51,51.25]`; montage beats `[2,2,1,1,1,1,.5,.5,.5,.5]` then stop (rhythm.md §5).
- [NEW] Feel changes, not tempo: half-time verse → full beat → double-time hats build; stop = tape stop or band out with reverse cymbal into hit.
- [NEW] **Validate audible length ≠ file length** of any bed (marketing-videos video-audio-stack): climax must not land on a baked-in fade.
  Music fade: start on last bar line leaving 1–1.5 s (huashu). If the music should start on its downbeat, start at source 0 on that frame, no fade-in.

## 6. SFX design
- [PART] Ours (synth_sfx.py): whoosh/chime/impact/tick/pop/click/paper/toggle/stack/riser/swell. **Recipes to add/compare (huashu sound.js)**:
  pop = glide(deg5 oct5→oct4, 90 ms, τ35 ms)+HP3k noise 6 ms; **pop `note` = scale degree so a row climbs the scale in the music's key**;
  thud = glide 120→52 Hz 0.22 s τ0.09 + LP900 noise τ25 ms + BP2.5k τ8 ms; stamp = glide 140→60 τ70 ms + BP1.4k; count = 22 ticks at
  t_k = −log2(1−0.999k/n)/10·dur (dense then slowing, like expo.out), pitch 1900→3200 Hz; riser = BP noise centre 500+5000u², shape u^2.2, hard
  cut last 3 %; reverse = reversed HP2.5k noise decaying; subdrop = glide 110→30 Hz, drive 1.3; type = BP 1.8–3.6 kHz bursts every 60–120 ms;
  glitch = random square/BP blips 18–48 ms + bitcrush. Effects re-voiced by music world (kit chip/lofi/cinematic/organic) and live in the music's reverb room.
- [NEW] **Place on the landing frame, not tween start**: back.out lands ~45 % of duration, expo.out most travel in first 30 % (huashu sound.md).
- [NEW] **Density**: ~8–15 SFX per 30 s; ONE impact, ONE chime max; big moments get a beat with nothing else (huashu). Over a real track SFX −8 dB and
  ≤1 per cut. [check: share-shield mix.py has ~30+ cues → likely over-dense]
- [NEW] **Silence as design** (marketing-videos video-audio-stack): no click per typed letter; "a tap you can SEE doesn't need a tap you hear";
  dings only for feel-good moments, at most one (pings on reveal + end card were cut for "tutorial feel"). One specific real-object sound > ten whooshes.
- [NEW] **Timbre ban, not action ban** (video-motion-craft sound-design §3): real-object foley yes (shutter, switch, paper, glass); synthetic
  feedback bleeps / game plucks / cartoon bounces no. → audit our synth "pop/toggle/chime" for game-feel.
- [NEW] **Series not a machine gun** (§4.5): alternate 2 near-identical samples + descending volume ladder 0.40/0.37/0.34/0.31/0.28/0.25 +
  interval compression with the animation (8→3 frames); when dense merge into one swoosh. Huashu alt: pan L→R across 4 cards, climb scale degrees.
- [NEW] **Shot-closing phrase**: riser → ~35 fr → impact (loudness peak of video) → ~25 fr → sparkle (afterglow) (§4.6) — @60 fps ≈ 1.17 s / 0.83 s.
- [HAVE] Peak-aligned cues (`peak=True`). Also: measure attack in 100 ms slices, trim head so peak lands ~6 frames after an instant cut (marketing-videos).
- [NEW] SFX pinned relative to shot start (`SHOTS.x.from + offset` or `beatF(n)`), every line commented with on-screen action; rebuild SFX table
  only after picture lock (3 re-pins cost on one video).
- [NEW] **Hit-ducking table** (huashu sound.js DUCK_HITS): music dips impact 6 dB, stamp 4, thud 3, subdrop 3, shutter 2, hit 2. [PART — ours flat −5 dB/0.18 s gaussian]

## 7. VO / mix (creator voice, VO-led)
- [PART] Ours: music −9 dB under voice (smoothed 0.15 s), voice +4 dB, tanh ceil −2, loudnorm −14/−1.5 2-pass.
- [NEW] **Spectral carve** (huashu sound.js duck()): −10 dB while a word is spoken (bridge gaps <0.3 s) AND a further ~5 dB cut in a BP 2.2 kHz Q0.6
  band (1–4 kHz presence) → voice sits in a hole; implement: `music -= carve·(1−g)·bp(music,2200,Q.6)`.
- [NEW] **Bed level target relative to voice**: music ≈ voice LUFS − 12 LU (mono voice counted +3 LU over one channel); alone −18 LUFS; master −14,
  peak −1.5 dBFS, sub-30 Hz HP; one gentle bus glue compressor (−16 dB thr, 2.5:1) before limiter.
- [NEW] **Don't bring music up in VO pauses <~2 s** (openscreen-sound §5: "a bed that pumps between sentences" = careless mix); level changes
  0.3–0.5 s before first word / after last, ideally on a bar line. 0.3–0.5 s air around each VO line.
- [NEW] Huashu caps arrangement energy at 0.7 when voiced: fewer roles under VO, full band only in VO gaps / end card.
- [NEW] Narration ≈2.5 words/s (openscreen) · speak what the screen doesn't say; never read callouts verbatim.
- [NEW] **Remux audio without re-render** (marketing-videos): `ffmpeg -i film.mp4 -i mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -movflags +faststart`.
- [NEW] **Two deliverables**: with music and SFX-only version from same timeline (video-motion-craft S10).

## 8. Explainer narration structure (anything2explainer reference/narration-guidance.md — ideas only, PolyForm NC)
- One test per sentence: "does the listener now know, picture or feel something new?" Start inside a situation, not a definition.
- One spine; if sections could be reordered, there's no spine. Motivation before mechanism: what goes wrong without it → how → what it buys.
- Numbers converted to felt scale or cut. Analogy only if it enables an inference; carry one through. Jargon after the plain idea.
- Vary rhythm (no 3 same-shape sentences in a row). Never narrate the diagram ("here we see"). Ending reframes the opening, never a summary.
- Seams: section ends on a question/cost; next opens by naming what was achieved then the new question. "Announce nothing, motivate everything."
- Build interface: elements appear −6…+3 frames around their caption block start; ≥1 perceptible picture change per sentence; paragraph = shot,
  hold 30–45 fr at paragraph end, no pause between sentences inside a paragraph; ≤1 glitch/flash-in per shot, only on its core term;
  one recurring example context for the whole film; nav labels are noun phrases, not metaphors. For 30 s concept: compress to situation → turn
  → mechanism-in-one-beat → payoff that reframes the hook.

## 9. Screen-recording polish — OpenScreen (MIT) parameters [all NEW; apply to our recreated-UI cameras & cursors]
- **Auto-zoom planner** (src/lib/ai-edition/timeline/zoom-suggestions.ts): zoom on clicks only (still pointer ≠ reason). OPENING_WIDE 2.5 s, CLOSING_WIDE 1.0 s,
  SHOT_MERGE_GAP 3.0 s (clicks closer share one zoom if they fit), SHOT_LEAD 0.5 s (fully in before click), SHOT_TAIL 1.5 s after last click,
  MIN_SHOT_HOLD 1.8 s, MIN_WIDE_BETWEEN 1.5 s (else yo-yo), fit margin 12 % of frame, auto depths 1.25×/1.5×/1.8× (presets up to 2.2/3.5/5).
  "A couple of zooms per minute", never zoom in+out back to back.
- **Zoom transition duration** = 600 ms + 550 ms·ln(scale) → 0.72 s @1.25×, 0.92 s @1.8×, 1.49 s @5× (zoomMath/constants.ts). Chain zooms ≤1.5 s
  apart: pan between them over 1.0 s, ease cubic-bezier(0.1,0,0.2,1). **Interpolate scale in log space** `a·(b/a)^t` (mathUtils scaleLerp).
  Zoom-in ease = critically damped spring normalised: `(1−(1+x)e^−x)/(1−8e^−7)`, x=7t; zoom-out easeOutCubic; "Screen Studio" ease bezier(0.16,1,0.3,1).
- **Cursor follow** while zoomed: exp smoothing factor adaptive 0.10→0.25 by distance (ramp 0.15 of frame), frame-rate independent:
  `f' = 1−(1−f)^(dt/25ms)`; deadzones 1.25 px translate, 0.002 scale.
- **Cursor path smoothing** (cursor/cursorPathSmoothing.ts + motionSmoothing.ts): offline, resample to 240 Hz, semi-implicit Euler spring;
  default smoothing 0.3 → stiffness ≈ 760−0.6·420 ≈ 508, damping ≈ 34+0.6·24 ≈ 48, mass ≈ 0.82 (≈95 ms lag; 0.67 trailed 190 ms/150 px = too floaty).
- **Cursor look**: size 3.6 = ~98 px arrow at 1080p (~5× system; "cursor effects are part of the product"), cursor motion blur 0.35, click bounce 1
  (2.5 squashed to 40 % / 140 % in 260 ms = too much), non-arrow kinds drawn as arrow except hand. huashu cursor-demo: hover ×1.3–1.55, press −15 %,
  ripple on click, click and state change on same frame, glides power3.out, park pointer once result shows, never over text being read.
- **Background frame**: padding 50 (0–100), border radius 40 (0–64), shadow 0.6 ≈ 27 % opacity ("0.2 = 9 %, shadow nobody could see"),
  motion blur 0.2, wallpaper image/gradient, optional slow wallpaper motion (drift/aurora/waves), background blur 0.
- **Click sound** from telemetry (clickSound.ts): down+up samples, release fallback 110 ms, double-tap 90 ms; off by default.
- **Edit rules**: no cut <0.5 s (reads as glitch) → speed-ramp waits instead; never cut inside a zoom's in/out window; callout enters after zoom has
  arrived, leaves before/as zoom leaves; one thing moves at a time; stagger 50–150 ms; ease-out enter bezier(0.23,1,0.32,1), move bezier(0.77,0,0.175,1),
  durations 150–300 ms small / 300–600 ms panel / 0.6–1.5 s camera; never scale from 0 (start ≥0.9); never linear, never ease-in alone.
- Effects taste: no wide soft gradients / per-pixel grain (compression bands it). Loupe on one detail beats a 4× zoom.

## 10. Remotion best practices that transfer to our HTML renderer
- [HAVE] Every frame = pure function of t (no CSS transitions/animations, no Date.now/Math.random → seeded rng). Keep.
- [NEW] **Clamp every interpolation both sides** (top bug in 3 repos: unclamped interpolate bleeds before/after its range).
- [NEW] **Scale animations need log/expo easing** (perceived scale): remotion timing.md; openscreen scaleLerp.
- [NEW] Spring presets: `Easing.spring({damping:200})` = push with no bounce; default bezier(0.16,1,0.3,1).
- [NEW] **transform:scale on absolute element leaks overflow into layout → siblings shift by varying px per render** (marketing-videos gotchas):
  give each scaled camera layer its own frame-sized `overflow:hidden` viewport. Debug with dots at known x + pixel probe on stills.
- [NEW] **Supersample**: render 2× then Lanczos downscale (stair-stepped rotated edges/clips/strokes read cheap) — [HAVE] we capture DSF 2 for 4K.
- [NEW] **Motion blur by sub-frame sampling**: N samples (8) over shutter angle 180° averaged (remotion motion-blur.md) — doable in our capture:
  render t+k/(N·fps)·(shutter/360) and average; only for fast moves. Pair with half-frame cut offset (§3).
- [NEW] Scene durations in one table; TOTAL computed, never hardcoded; `SCENE_START` absolute starts; scene-relative time pitfalls on stills.
- [NEW] Fonts loaded once at root, render gated until fonts/images ready (delayRender analogue: await document.fonts.ready + img.decode()).
- [NEW] **Type size is a measurement**: cap height / frame height ratio (62 px cap on 1080 ≈ 84–88 px font); measure real rendered text height:
  captions ≥56 px (≥5.2 % frame h), auxiliary ≥32 px (≥3 %) (video-motion-craft V7). Ours: ≥28 px / key ≥40 → consider raising.
- [NEW] `fitText` analogue: measure text box and auto-fit font size to container instead of guessing; adaptive silence detection uses loudnorm
  `input_thresh` as silencedetect noise floor (remotion silence-detection.md) → use for our VO cut points instead of fixed −45 dB.
- [NEW] Editions/variants as data context (partner/locale/theme/9:16) on one scene tree; vertical gets its own sizes, not scaled landscape.
- [NEW] **Persistent backdrop with emotional colour arc + global chrome** bracket scenes so it reads as one film (marketing-videos).
- [NEW] **Continuous geometry**: keep one shape alive and transform it (born oversized, collapsing, hardening, spawning, leaving); fresh geometry per card = slides.

## 11. QA checklists (merge into qa-agent.md)
- [NEW] **Automated motion QA (huashu cli/lib/qa.js, ~100 l, easy port to Python on ffmpeg gray 96×54 raw frames)**: per-frame mean-abs-diff d;
  pop = d[i−1]>6 & d[i]>6 & diff(f[i−1],f[i+1]) < min/3; hard cut = d>14 & >4·(local median±6 fr +1); dead time = ≥1 s with d<0.25;
  motion/sec curve; **contrast = sd/mean of per-second motion; <0.35 = flat film**; healthy launch film motion 4–15/s with one planned dip;
  flat = mean <0.6 and <3 cuts/min; loop gap = diff(first,last). Add `--sheet` style contact sheet [HAVE].
- [NEW] **Music shape check** (cinematic audio_check.py, MIT): per-scene RMS must climb (e.g. −22 → −9 dB) and dip at cards; **crest ≥~9 dB** in loud
  sections; band balance (<150 Hz within 1–2 dB of total = thin mids on laptops); HF envelope folded on one beat should peak on 16th grid,
  strongest on offbeat 8th. Huashu target loudness per stretch e.g. hook −16.5, verse −18.6, build −16.1, stop −21.2, drop −13.9 dB RMS.
- [NEW] **Cut-vs-beat table**: list every cut >80 ms (huashu) / >3 frames (vmc) from nearest beat; no systematic one-directional offset.
- [NEW] **Layout probe** (cinematic qa.md): `data-qa` on every readable element; in-page probe logs OUT (outside 50 px safe frame), CLIP (content >
  own box), SPILL (text child outside box), OVERLAP (unrelated boxes intersect) for elements with effective opacity >0.9; stills at 55 % of scene
  and 1 s before cut. Eye pass list: caret below baseline, decorative line through text, orphan char / 2-char tail, number split from unit, unequal
  card heights, pointer resting on label, background banding seam, empty half-screen, low contrast over busy art, chart labels colliding.
- [NEW] **video-motion-craft review-checklist.md** codes worth adopting (report `code ✓` / `code ✗ (frame N)`, plus "cannot verify" section):
  D2 every entrance animates 2–3 props (no lone fades) · D3 3–6 frame offsets, nothing enters simultaneously · D4 exits faster than entrances ·
  D5 ≥3 moments of stillness · D9 full-frame hits ≤3 · V3 one accent, ≤1 glowing element/frame · V9 CTA not the smallest line · V10 magnify a letter
  edge on push-ins (source ≥2× displayed) · V13 fly-ins end in real layout slots · V16 every alphabet covered by display face (emoji/fallback) ·
  C2 every shot gives new info, no technique leads twice · C7 finale = highest energy w/ every feature represented · S5 nothing plays after its
  action ended · S8 real-object foley · S9 post-render peak not 0 dBFS.
- [NEW] **Reviewer inputs** (huashu verification.md): independent reviewer gets only brief, final MP4, chosen direction, rhythm sheet, a
  **provenance table (every on-screen string → its source)**, and facts to verify — not the maker's explanation. Must answer
  **"where did attention drop / where does it go flat?"** (correctness-only reviews miss "boring", the most common user rejection).
  Never claim motion was reviewed from stills, or by-ear review from metrics; say what was verified by analysis only.
- [NEW] **Punch-up diagnosis first** (punch-up.md §1): before a fix round write 3–4 lines with numbers (motion/s, sheet sameness, score warnings,
  spectrogram gaps while picture busy); report before/after with same numbers; a fix round keeps approved words/claims/palette.
- [NEW] openscreen-review: read whole film at ≥1 fps at readable size for privacy (contact-sheet tiles too small); no pointer over text being read;
  zoom holds ≥1.5 s after result; first 2.5 s and last 1 s wide; no black/dup frame at cuts; effect stops where its span ends.
- [NEW] Final-file check: grab 6–8 frames from the muxed MP4 (catches font-load/encoding failures stills miss) [PART: qa_watch does sheets from MP4].
- [HAVE] 12-category scoring, ticket format, loudness/true-peak/silences/astats, cut triplets, word-sync frames.

## 12. Highest-value ports (ranked)
1 Energy curve + events/bar + burst@30–60 % + contrast schedule into planner/plan-reviewer (huashu rhythm.md). 2 motion-QA metrics (qa.js) as an
automated gate (contrast <0.35, dead time, pops, frame-0 poster). 3 pickBpm-from-cuts + fills on every cut + motif/sonic logo + empty bar before drop
in synth_music.py (huashu score.js + cinematic music.py). 4 VO carve at 2.2 kHz, bed = voice−12 LU, no pump in <2 s gaps, energy cap 0.7 under VO.
5 SFX density cap (8–15/30 s, 1 impact, 1 chime), land on landing frame, series ladder. 6 OpenScreen zoom/cursor constants for our camera rig.
7 Layout probe codes OUT/CLIP/SPILL/OVERLAP + reviewer "where did it go flat" question.
