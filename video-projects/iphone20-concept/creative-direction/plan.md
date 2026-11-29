# iPhone 20 Concept: plan

VO-led: every time below is derived in `src/timeline.js` from the VO word times (`src/vo_data.js`, estimated
until the cloned files land, then re-synced from `assets/audio/vo/timing.json`). Cuts snap to the 8th-note grid
of the 120 BPM bed (0.25 s). Times here are the estimate.

## World
- Three.js studio, deterministic `renderFrame(t)`, no clock. NeutralToneMapping, PMREM of an own studio room
  (champagne softbox, two strip lights, steel rim strip) for reflections, a soft key spot (PCF shadow),
  steel rim spot, low fill.
- Floor: obsidian mirror. A mirrored copy of the phone (scale y = -1) under a radial-alpha black floor gives a
  fading reflection, plus exponential fog into the black cyclorama. Floating dust motes (deterministic points)
  and additive light streaks on the whips.
- **Phone (own model)**: 7.2 x 15.2 x 0.80 cm. Front and back are generated shells: rounded-rect rings whose
  inset and height follow a quarter ellipse, so the glass curves down on all four edges to a thin champagne
  metal band at the waist. Front shell = emissive screen texture under clearcoat glass (planar UV, the content
  wraps over the curve, ~1 mm black border). Back = frosted pearl glass, blank (no logo), with a vertical
  smoked-glass capsule plateau holding three lenses and a flash. Edges have no buttons; haptic zones glow
  champagne on press.
- DOF: BokehPass with focus = camera distance. Motion blur: sub-frame accumulation (180 deg shutter) on frames
  that move > 10 px.
- Type: DOM on top. Bodoni Moda 700 (display) for the title and feature labels, Onest 500/600 for captions,
  chip and UI. Sentence case, no eyebrows, tracking 0 to -0.01em.

## Shots and camera (rhythm sheet, 120 BPM, 1 bar = 2 s)
| bar | time | energy | new events | camera | sound |
|---|---|---|---|---|---|
| 1 | 0.0-2.0 | 6 | light runs the curved edge (macro), crash pull-out at 1.0, title rises | macro dolly along edge -> log-space crash out (0.5 s, blur) | glass shimmer, whoosh out, pluck motif |
| 2 | 2.0-4.0 | 5 | sub-line "the rumoured one", slow orbit drift, title exits | hero drift | pad + sub enters |
| 3 | 4.0-6.0 | 8 | crash zoom into the top corner, label "Curved on all four edges" | crash in (0.4 s, slight overshoot), then slow push | whoosh in |
| 4 | 6.0-8.0 | 7 | speed ramp slide down the side edge (fast-slow-fast), "about 1 mm" callout | time-remapped slide | glass slide |
| 5 | 8.0-10.0 | 7 | pull up and over the top, punch toward the top of the screen; no island; ring reveals hidden camera | push + tilt | soft tick |
| 6 | 10.0-12.0 | 6 | label "Camera under the screen", Face ID dots | slow macro drift | - |
| 7 | 12.0-14.0 | 8 | orbit 70 deg to the bare side, haptic press ripples on the band | orbit, ease out | haptic thumps x2 (alternating, falling) |
| 8 | 14.0-16.0 | 7 | label "Solid-state buttons", press ripple 3 | hold drift | - |
| 9 | 16.0-18.0 | 9 | **burst**: whip pan to back (blur + streak), cut: capsule macro, cut: band macro, cut: exploded glass/metal/glass | whip, 3 hard cuts | whip, metal tick |
| 10 | 18.0-20.0 | 8 | label "All glass, one thin band", layers settle back | exploded hold drift | the one impact (layers close) |
| 11 | 20.0-22.0 | 9 | whip back to the front, **punch through the screen** into the battery UI (climax ~71 %) | dolly through the glass | rising whoosh + the one chime |
| 12 | 22.0-24.0 | 8 | "6,000 mAh" ring fills, "rumoured" | inside-UI drift | - |
| 13 | 24.0-26.0 | 6 | pull-out from macro to the hero on the mirror floor | log-space pull-out, slow-mo tail | air whoosh |
| 14 | 26.0-28.0 | 5 | "None of it is official" (caption), slow orbit | orbit drift | bed thins (empty half bar) |
| 15 | 28.0-31.0 | 4 | end card: title, "Would you buy it?", disclaimer; light runs the full edge loop | slow turn | sonic logo (motif returns) |

Burst: whip + 3 cuts + whip + punch = 6 cuts between ~16.5 and ~21 s (53-68 %). Section boundaries change
scale + space (+ sound). Carry: the champagne edge light and the phone are in every scene.
Hits: 2 whole-frame landings (layers close, punch-through), >= 16 beats apart.

## Copy (on screen)
- Title: "iPhone 20" + "the rumoured one, built as a fan concept"
- Labels: "Curved on all four edges" (+ "about 1 mm of border"), "Camera under the screen", "Solid-state buttons",
  "All glass, one thin band", "6,000 mAh, supposedly"
- End: "iPhone 20, imagined" / "Would you buy it?" / "Concept based on online rumours. Not affiliated with Apple."
- Chip (always): "Fan concept · not a real product" (Onest 600, 40 px)
Staccato "X. Y." headings: 0. Contrast frames: 0.

## Sound
120 BPM, F# minor. Glass pluck motif C#-A-F# (falls a sixth then a third), returns as the sonic logo
C#-A-F#-C#. Sub pulse, soft kick from bar 3, shaker 16ths, airy pad; empty half bar before the punch-through.
SFX (13 cues): shimmer (hook), whoosh out, whoosh in, glass slide, tick (camera ring), haptic x2, whip x2,
metal tick, layers-close impact, punch riser + chime, air whoosh out. Duck under VO, -14 LUFS / -1.5 dBTP.
