# Catch Up — plan (video 4)

One sentence: *a group chat with 247 unread messages; one tap on "Catch up" turns it into three lines —
what was decided, what's still open, and the two times you were mentioned (tap one to jump there).*

Runtime ≈ 28.5 s at 1920×1080 (VO-led; every cue below is derived from VO word times in `src/timeline.js`,
so all numbers re-time automatically when the real cloned-voice files land). Times below = estimated VO.

## World (new look — nothing shared with the graphite/yellow flat-card films)
- **Real Three.js studio**: deep plum cyclorama (gradient dome #1A0F2E → #2A1747, fogged floor, glossy plum
  floor that catches soft reflections), key light (warm-cream directional, 2048 PCF-soft shadow map), lilac rim
  spot from behind-left, lime kicker from right (low), RoomEnvironment PMREM for reflections.
- **Phone**: extruded rounded-rect body (corner r 1.0 cm, bevel 0.12), brushed-titanium side band
  (metal 1, rough .32), glass front (physical clearcoat, faint env reflection), dark-mode iOS Messages UI on the
  screen plane via a 4 px/pt CanvasTexture (1572×3408, mipmapped, 16× aniso). Stands on the floor, tilted back 8°.
- **Tower**: the 247 unread messages as physical bubbles — extruded iOS bubble shapes (pill + tail, bevelled,
  0.5 cm deep) spiralling out of the screen up to ~1.7 m (helix r 9 cm inner ring + sparse outer ring r 17 cm).
  Incoming = pearl (#ECE8F4, clearcoat, lilac sheen); yours = iOS blue (#0A84FF, only inside real bubbles);
  the 2 bubbles that mention you glow lime. Each face carries a real snippet from the chat (atlas texture).
- **Post** (own passes): HalfFloat MSAA scene target → depth-of-field (CoC from depth, 28-tap golden-angle
  gather at half-res, composited by CoC) → sub-frame accumulation (motion blur) → Khronos-neutral tone map,
  vignette. Film grain is added in ffmpeg (luma-only), not in the page.
- **Readable type** is never a 3D texture at an angle: headlines/captions are screen-space DOM; the summary
  rows are 3D glass slabs whose faces are drawn at ≥ 1.3 texel/px for their reading pose and face the camera
  within ~20° while being read.

## Palette / fonts
| role | value |
|---|---|
| ground | plum #1A0F2E → #2A1747 |
| hero accent | lime #C8F55A (counts, highlights, mention glow, CTA) |
| secondary | lilac #B7A4FF (rim light, "still open") |
| type | cream #F6F1E7 |
| real-UI only | iOS dark mode #000 / #262629 bubbles / #0A84FF / Inter |
- Display: **Unbounded** 600–700 (headline, end-card wordmark), tracking −0.01em, sentence case.
- Captions/secondary: **Familjen Grotesk** 600, 60 px caption pill (≥ 56 px), 44 px secondary.
- Inter only inside the recreated iOS Messages UI and on the summary slabs (they are real UI).
- No mono, no tracked ALL-CAPS eyebrows. `font-synthesis:none`, `tabular-nums` on the 247 counter.

## VO (see vo-script.md) — est. 18.9 s speech, gaps 0.4–1.0 s

## Storyboard
| # | time (est.) | VO | camera (one hero device: the helical dive) | on screen |
|---|---|---|---|---|
| 1 HOOK | 0.00–2.62 | L1 "You muted the group chat for one afternoon." | Frame 0 already moving: low 3/4 wide (cam 55 cm out, 14 cm up, fov 34) on phone + tower; inertia push-in 8 % + orbit +6° over 2.6 s | headline "**247** unread." (Unbounded 150 px, 247 lime, tabular) + "in Lake House 🏡" (Familjen 56 px lilac) at frame 0; caption L1 karaoke; phone shows "✦ Catch up" lime pill |
| 2 WHIP-UP | 2.62–3.00 | — | **speed-ramped crane/whip up** the tower: 0.38 s, 70 % of travel in first 30 %, target rises 0.2→1.6 m, motion blur 6 sub-frames | headline exits up with the move (y −120 px, 0.22 s) |
| 3 DIVE | 3.00–7.95 | L2 "Two hundred forty-seven messages." L3 "Somewhere in there, a plan was made." | **Hero: helical dolly DOWN through the tower** — camera on a helix r 24 cm between inner and outer ring, 1.25 turns, y 1.62 → 0.60 m; time-remapped: fast (0.6 s) → slow-mo drift past snippet bubbles → fast; DOF focus on inner ring, outer-ring bubbles smear past the lens | caption L2/L3; snippet bubbles in focus ("Sat or Sun??", "who has the key", "I can bring snacks 🍿" …) |
| 4 BURST | 7.95–10.95 | L4 "And possibly, you agreed to something." | **4 whip-brakes** on 8th-note grid: each = 0.18 s whip (70 % travel in 30 % time) + 0.45–0.6 s brake/hold on one bubble: "Dev is NOT driving", "Saturday 10?", "ok who has kayaks", "@Rafi you're on kayaks right?" (lime glow = mention 1, longest hold, slow-mo) | caption L4, "agreed" lime |
| 5 CRASH-OUT | 10.95–11.30 | — | **crash zoom out** 9 f (log-distance, overshoot 5 %, settle 5 f) from tower to the phone, face-on, phone ≈ 82 % frame height | chat UI legible as UI: nav "Lake House 🏡", bubbles, "247 new" + "✦ Catch up" pill |
| 6 TAP | 11.30–13.40 | L5 "Tap Catch up." | slow push 4 % toward phone; empty music bar before the drop | touch ripple on the pill on "Catch"; **tower collapse**: 247 bubbles stream back down into the screen (speed ramp: 0.3 s slow lift → 0.55 s accelerating suck), screen flashes lime edge, summary card unfolds in the UI |
| 7 EXPLODED | 13.40–19.70 | L6 "What got decided." L7 "What's still open." L8 "And the two times someone said your name." | **exploded view + orbit**: the card's 3 rows lift off the screen as glass slabs (z +6/+12/+18 cm, spring d .8, 70 ms stagger); camera orbits 0 → 22° yaw, 8° pitch over 6.3 s (slow, never still); each slab lifts +1 cm + lime rim as its VO line starts | slab 1 "✓ Decided — Saturday, 10 am. Dev drives." · slab 2 "◌ Still open — Who's bringing the kayaks?" · slab 3 "@ You were mentioned 2× — Teo 2:14 PM · Priya 6:40 PM" |
| 8 JUMP | 19.70–21.40 | L9 "Tap one, and you're right there." | tap ripple on "Priya 6:40 PM" chip, then **crash zoom IN through the chip** (8 f, overshoot 4 %) — slabs fly past camera (exit), lands on phone screen face-on, tight | chat jumps to Priya's message, lime highlight ring pulses once |
| 9 CLIMAX | 21.40–24.40 | L10 "Turns out you're bringing the kayaks." | slow-mo push 6 % (speed ramp out of the crash), slight roll 0 → 1° | Priya bubble "Rafi said he's bringing the kayaks 🛶" with *your* 👍 tapback; big type "You're bringing the **kayaks**." (Unbounded 104 px) |
| 10 END | 24.40–28.50 | L11 "Catch up. Would you use it?" | **crash zoom out** 10 f overshoot 6 % to wide → slow orbit +8° to end (no freeze) | wordmark "Catch up" (Unbounded 160 px) · "247 messages, three lines." (Familjen 52 px) · CTA "Would you use it?" (Familjen 76 px lime, never smallest) |
"Concept" chip (Familjen 40 px, cream on plum glass) top-right the whole time.

## Transitions & motion rules applied
- Fast moves 0.25–0.4 s; crash zooms 8–10 frames with 4–6 % overshoot; distance interpolated in log space.
- Speed ramps are time-remaps on the camera path (`ramp(u)` = fast-slow-fast integral of a velocity profile),
  never a second ease stacked on top.
- Motion blur: render.js asks the page for camera speed per frame; above threshold it renders `SUBFRAMES`
  (default 6) sub-times across a 180° shutter and averages them in a float target. Still frames render once.
- Text is screen-space, still and opaque for `letters/15 + 1.5 s`; reading holds keep ambient motion
  (camera drift ≥ 0.3 %/s, slab float, bubble bob) and no still run ≥ 2.4 s.
- Carry: the tower bubbles / phone survive every boundary (hook → dive → phone; slabs → chip → phone → end).

## Rhythm sheet (BPM chosen by timeline.js so camera cuts snap to the 8th grid — with estimated VO: 110.5 BPM,
bar 2.17 s, bar lines offset 0.81 s so the drop lands exactly on the tap; bar times below are approximate)
| bar | time | energy | new events | sound |
|---|---|---|---|---|
| 1 | 0.0–2.4 | 4 | frame-0 wide, headline, caption, push | marimba motif (3 notes), soft pad |
| 2 | 2.4–4.8 | 6 | whip-up, dive start, caption L2 | whoosh, kick + shaker enter |
| 3 | 4.8–7.2 | 5 | slow-mo snippets, caption L3 | bubbles pass (soft ticks) |
| 4 | 7.2–9.6 | 7 | burst: 3 whip-brakes | ticks alternating −8/−12 dB |
| 5 | 9.6–12.0 | 8 | mention hold, crash-out, tap | whoosh, glass tap; **empty bar** before drop |
| 6 | 12.0–14.4 | 8 | tower collapse, card, explode, L6 | suck-swoosh + stack settle, drop (full groove), hero chime |
| 7 | 14.4–16.8 | 6 | orbit, slab 2 highlight | glass slide |
| 8 | 16.8–19.2 | 6 | slab 3 highlight, chips | glass slide (−12) |
| 9 | 19.2–21.6 | 8 | tap chip, crash-in, jump | tap, whoosh |
| 10 | 21.6–24.0 | 9 (climax 76 %) | kayak reveal, big type | hollow kayak knock (the one impact), fill |
| 11 | 24.0–26.4 | 6 | crash-out, end card | whoosh, motif returns as sonic logo |
| 12 | 26.4–28.5 | 3 | CTA hold + orbit | pad tail |

## Sound
- Music (new): A dorian, tempo picked from the cuts (110.5 BPM with estimated VO) as a half-time groove, light swing 18 ms. Instruments: marimba-like mallets
  (modal synthesis), FM electric piano chords (Am9 – D9 – Fmaj7 – E7sus4), plucked upright-style bass, brushed
  shaker + rim click + soft kick. Motif A–C–E (up) / end A–C–E–A sonic logo. Empty bar before the drop (tap), a
  fill on the last beat before the climax. Bed ≤ 0.7 energy under VO.
- SFX (13 cues): whoosh ×4 (whip-up, crash-out, crash-in, end crash-out; two variants, falling level), bubble
  ticks ×3 in burst (alternating, −8 → −12 dB), glass tap ×2 (Catch up, chip), suck-swoosh + stack settle
  (collapse), one glass chime (summary ready), glass slide ×2 (slab highlights), hollow kayak knock (impact).
- Mix: bed ducks −9.5 dB under VO + 5 dB dip at 2.2 kHz; per-hit ducks; master −14 LUFS / ≤ −1.5 dBTP in build.sh.

## Self-review against PLAYBOOK
- Novelty (≥ 4/6 differ): hook device (counter + tower wide vs banner pull-back) ✓, world (Three.js studio vs
  CSS desktop) ✓, hero move (helical dive vs flights) ✓, type (Unbounded/Familjen vs Bricolage/Instrument
  Serif) ✓, music (A dorian ~100 mallets vs Eb major 112 saws) ✓, ending (crash-out + orbit end card) ✓.
- Point muted ≤ 3 s: "247 unread." + "in Lake House 🏡" + caption + visible "Catch up" pill at frame 0–2.6 ✓.
- Climax at 76 % ✓. Burst 7.95–10.95 (4 whip-brakes + crash-out = 5 moves in 3.4 s, 28–39 % of runtime) ✓.
- Copy tells: one "X, Y." heading max (end card "247 messages, three lines."), zero "not X but Y", no drumbeat
  fragments ✓. Names: Teo, Priya, Dev, Junie, Marcus, Ola + you = Rafi ✓.
- CTA (76 px) is larger than the sub line (52 px) ✓. Captions 60 px ✓, all other text ≥ 40 px ✓.
- Fix applied during review: removed captions for L6–L8 (slabs already say it; avoids duplicate text);
  cut burst snippets to ≤ 22 characters; made the mention bubble the longest hold so it can be read.
- Risk: burst snippets (0.45–0.6 s) are flavour, not required reading — the caption carries the meaning.

## Build notes (as built)
- Burst stops are snapped to the 8th grid (intervals 2-1-2 eighths); other cuts snap when within ±0.11 s.
- Empty bar = mention hold → crash-out → "Tap Catch up"; full groove + marimba motif drop on the tap frame.
- Far background bubbles (34, r 2.3–5.3 m) drift slowly in every shot: bokeh depth + ambient motion in holds.
