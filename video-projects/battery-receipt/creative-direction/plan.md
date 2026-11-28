# Battery Receipt: plan (video 5)

**One sentence**: when your phone hits 1 %, it prints a receipt of which apps ate your battery, in plain words,
and one tap fixes the worst one.

## Direction (picked from three)
| Card | A "Noir studio" (chosen) | B "Checkout counter" | C "Night table" |
|---|---|---|---|
| Hook | macro on a red **1 %** lock screen, crash-zoom out | phone on a shop counter scanner | phone buzzing on a bedside table at 23:47 |
| World | one black glossy stage, phone lies flat, red key + chrome rim light | supermarket | bedroom, lamp |
| Hero device | **speed-ramped crash zoom** (in/out, overshoot) | dolly along the counter | slow push |
| Ending | receipt tears off and lands, end card | till drawer | lights off |
A wins: one world for all shots, fastest muted read (the red 1 % and the paper), the most room for real 3D
(glass, chrome, paper, exploded battery). B needs props that fight the UI; C is too dark to read.

Novelty vs Share Shield (need ≥ 4/6): hook device ✔ (macro lock screen vs banner), world ✔ (3D studio vs desktop),
hero move ✔ (crash zoom/speed ramp vs glides), type ✔ (Big Shoulders + Plex Mono vs Bricolage + JetBrains),
music ✔ (D minor 100 BPM pulse vs Eb major 112), ending ✔ (torn receipt vs shield card). 6/6.

## Palette / type
- Noir `#0B0B0C` (stage, floor), signal red `#FF3B2F` (the 1 %, Instagram cell, key accent, one key light),
  chrome `#C9CDD2` (phone frame, cells, rim light; real reflections from RoomEnvironment/PMREM),
  paper `#F4F1EA` (receipt, warm), ink `#1A1A1A` on paper, grey `#8E9196` for secondary text. No yellow, no graphite cards.
- Display: **Big Shoulders Display** 800, tracking 0 (title, end card, big numbers). Captions: **Familjen Grotesk** 600,
  60 px, sentence case. Receipt: **IBM Plex Mono** 500/700 (header caps are diegetic). Inter only inside the recreated iOS UI.
- Phone UI: iOS-like lock screen (time, date, Low Battery alert with red battery glyph) and an iOS-like Settings > Battery
  screen with a "Battery Receipt" card. No Apple logo. "Concept" chip top-right, always.

## Camera grammar
Hero device: **the speed-ramped crash zoom** (log-space distance, 6–12 frames, 3–5 % overshoot, settle 0.3 s).
Support: speed-ramped slides along the receipt (fast 0.3 s → slow drift), one whip pan (yaw 60° in 8 frames),
one orbit around the exploded battery (time-remapped: fast-slow-fast). Every reading hold keeps a slow drift
(≈ 1–2 % scale/s) so no frame freezes; text itself never moves relative to its surface during reads.
Motion blur: render.js `SUBFRAMES=6` across a 180° shutter, only on frames where `motionAt(t)` > threshold.
DOF: BokehPass focused on the subject; aperture opened only on wides (paper text in focus while read).

## Storyboard (first estimate; actual draft cuts with estimated VO: crash out 1.5, print 2.1–4.2, crash in 5.1, ramps 9.6 / 13.2, crash out + explode 17.4/17.7, whip 21.0, tap 22.6, crash in to +2 h 24.9, rise 27.3, end card 27.75, total 31.8 s; the real one is computed in src/timeline.js, cuts snapped to the 8th grid of 100 BPM = 0.3 s)
| # | Time | VO | Camera move (parameters) | On screen |
|---|------|----|--------------------------|-----------|
| 1 HOOK | 0.0–2.4 | L1 | starts top-down macro 9 cm above the battery glyph (fov 30), slow push-in 3 %/s; **crash zoom out** at 1.2 s: distance 9→34 cm in 9 frames, overshoot 4 %, tilt 90°→55° | lock screen 23:47, red **1 %** (display 190 px on screen), "Low Battery" alert; phone buzzes on the table; caption L1 |
| 2 PRINT | 2.4–5.1 | L2 | low 3/4 view; speed ramp: rise +6 cm and dolly toward the slot fast (0.3 s) then slow-mo 20 % while paper feeds | screen: "Printing your receipt…"; 58 mm paper feeds out of the top edge, curls up at the tip; title **Battery Receipt** (150 px) left; caption L2 |
| 3 RECEIPT | 5.1–15.6 | L3–L6 | **crash zoom in** to the paper (8 frames, overshoot 3 %), then macro push along the receipt: hold Instagram block (drift), **speed ramp slide** 0.35 s to Maps, hold, slide to Puzzle Kingdom, hold | receipt lines ≥ 60 px on screen: "Instagram 41 %" / "mostly while your screen was off", "Maps 18 %" / "you were lost. fair.", "Puzzle Kingdom 12 %" / "not opened in 3 weeks" |
| 4 EXPLODE | 15.6–19.8 | L7 | **crash zoom out** (10 frames) as the phone lifts; back glass and battery separate (exploded view); **orbit** 0°→110° around the stack, remapped fast-slow-fast | battery splits into 5 stacked cells sized by share; Instagram cell red and tallest; labels 44 px; caption L7 |
| 5 FIX | 19.8–25.2 | L8, L9 | **whip pan** (8 frames, blur) back to the phone face-up; **crash zoom in** to the button on "One tap" (7 frames); tap; switch flips; slow pull-back drift | Settings > Battery: card "Worst offender: Instagram · 41 % · mostly in the background", button "Stop background refresh · saves ~2 h" → "Stopped · +2 h tomorrow"; caption L8/L9 |
| 6 END | 25.2–30.0 | L10 | receipt **tears off**; ramp: fast rise to a top-down hero, then 0.5 %/s drift | **Battery Receipt** (170 px) + "Would you read yours?" (64 px) + "Concept · not an Apple feature" (40 px) |

Burst (30–60 %): 9.6–21.0 s (draft timing) = slide, slide, crash out, explode, orbit = 5 events in ~6 s.
Climax: exploded battery + tap at 17–24 s (57–80 %).
Carry across every boundary: the paper (S2→S3→S4 it stays attached and visible; S5 it lies beside the phone; S6 tears).

## Rhythm sheet (100 BPM, bar = 2.4 s)
| bar | time | energy | new events | sound |
|---|---|---|---|---|
| 1 | 0.0–2.4 | 5 | buzz, 1 %, crash out | haptic buzz, whoosh, low pulse only |
| 2 | 2.4–4.8 | 5 | screen change, paper feeds, title | thermal printer, kick enters |
| 3 | 4.8–7.2 | 6 | crash in, Instagram line | whoosh, motif A–F–E |
| 4 | 7.2–9.6 | 5 | sub-line rises, drift | bed only (under VO) |
| 5 | 9.6–12.0 | 7 | ramp to Maps | paper slide |
| 6 | 12.0–14.4 | 7 | ramp to game | paper slide (−4 dB) |
| 7 | 14.4–16.8 | 8 | empty bar before drop, crash out, lift | drums drop out → riser of air → whoosh |
| 8 | 16.8–19.2 | 9 | explode, cells stack, orbit | metal clicks, full groove |
| 9 | 19.2–21.6 | 8 | whip pan, button | whoosh |
| 10 | 21.6–24.0 | 7 | tap, switch, +2 h | switch, one chime (hero) |
| 11 | 24.0–26.4 | 6 | tear, rise | paper tear |
| 12–13 | 26.4–31 | 4 | end card, drift | motif returns as sonic logo, tail |
Never > 2 bars without a new event (bar 4 is the only quiet bar).

## Sound
Music: D minor, 100 BPM, dark minimal pulse: sub-bass on 8ths (sidechained), muted heartbeat kick (double hit),
clock-tick rim on 16ths, FM bell motif A4–F4–E4 (the "draining" fall) at bar 3 and as the sonic logo at the end,
filtered drone. Empty bar 7 before the drop. ≤ 0.7 energy under voice.
SFX (12): haptic buzz, whoosh ×4 (two variants, falling levels), thermal printer feed, paper slide ×2, metal latch,
cell clicks, switch, chime (+2 h), paper tear. Duck bed −9 dB under VO with a 2.2 kHz dip; master −14 LUFS.

## Self-review against the playbook (fixed in this version)
- Point muted ≤ 3 s: red 1 % at frame 0, paper visibly printing by 2.6 s and the title "Battery Receipt" at 2.7 s ✔.
- Copy tells: 1 "not X" frame (L7, implied), no staccato drumbeat, sentence case everywhere outside the receipt header ✔.
  Fictional app "Puzzle Kingdom"; real names (Instagram, Maps, Messages) as plain text only, no logos ✔.
- Text sizes: captions 60 px, receipt lines ≥ 60 px when read, labels ≥ 44 px, end-card small line 40 px ✔.
- Read floor letters/15+1.5 s enforced in timeline.js (holds = max(voice, floor)) ✔.
- Dead time: every hold has drift or ambient motion (paper flutter, light sweep on the floor) ✔.
- Landing hits ≤ 3 (crash out at 1.2, explode at ~16.8, tear at ~25.2) and ≥ 16 beats apart ✔.
- Earlier draft had 0.8 s transitions; replaced by 0.25–0.4 s moves to meet the brief ✔.
