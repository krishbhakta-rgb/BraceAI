# Plan v2 — real 3D camera + new palette (text-only cut, ~53 s)

## Goals (from the user)
Real depth: a camera that moves THROUGH a 3D world and zooms into the text — not
flat layers with extruded letters. Informational and easy to read first; satisfying
and cool second; don't overdo it. Most viewers on X dark mode.

## A. Palette (tested — see palette-test/feed_dark.png)
Graphite `#141416` (lift `#26262B`, deep `#0A0A0B`) · Signal Yellow `#FFD60A`
(the "fake numbers") · White `#F5F5F0` (text) · Mint `#3DDC97` (real audience) ·
Grey `#A3A3AB` (secondary). Cards become X-dark-mode cards (`#1C1D21`, 1px
`#2F3336` border, white text) so they don't glare and yellow reads on them.
Accent/bg 13.0:1, text/bg 16.8:1.

## B. How the 3D works (architecture)
- ONE virtual camera (position x,y,z + yaw/pitch, fixed 50° FOV ≈ CSS
  perspective 1600px) moves through ONE world. Each scene is placed at its own
  anchor in that world. Every frame: `layer.transform = cameraInverse × anchor`.
  When the camera sits at a scene's anchor, the scene looks exactly as designed.
- Each scene is still its own perspective root (needed because opacity/filter on
  a preserve-3d parent flattens it) — so fog and focus are applied on the roots,
  and z-index is sorted by distance so nearer scenes draw on top.
- **Atmospheric fog**: scene opacity by distance ahead of the camera
  (fades in from 4200→2600 px; fades out as it rushes past 900→250 px, so
  nothing ever reaches the lens / clips).
- **Rack focus (depth of field)**: an arriving scene is blurred (≤ 6 px) until
  the camera is within ~700 px, then snaps sharp. Text is never blurred while
  it's meant to be read.
- **Velocity motion blur**: root blur ∝ camera speed, max 3 px, only mid-flight.
- **Shared depth field**: ~36 soft bokeh dust motes spread through the whole
  world depth (graphite-grey, 2–10 px, blurred). They stream past during flights —
  the strongest cue that the camera, not the text, is moving. Very subtle.
- **Parallax inside scenes**: headline type at z +180, cards at 0, background
  elements at −500, so even slow pushes reveal depth.

## C. Camera path (anchors relative to previous; "push" = slow zoom-in while reading)
| # | Scene | Anchor / move in | Hold behaviour | Transition out (≤ 0.85 s, inOutQuint) |
|---|-------|------------------|----------------|-------------------|
| 1 | Hook "10,000 followers / 2 likes" | origin; camera starts 500 px back and pushes in | push 500 px over 3 s | **Fly-through**: camera dives forward between "10,000" (passes upper-left) and "2 likes" (passes lower-right) |
| 2 | "How? This." + post card | (0,0,−2800), slight yaw 6° | push 160 px; card types | **Arc right**: camera banks right (yaw −28°) and travels to the next anchor |
| 3 | Follow-for-follow trade | (+1900, 0, −4200), yaw −28° | gentle orbit ±4° around the two cards (reveals their thickness/shadows) | **Push into the +1 swarm**: tokens rush past the lens |
| 4 | "It's not connection. / number for number." + digit field | (+1900, 0, −7400) | push 200 px; digits at many depths parallax | **Fly-through** the gap between "number" and "number." |
| 5 | The proof (two exhibits) | (+1900, −300, −10400), pitch −6° (looking slightly down at a "desk") | push 120 px, tiny lateral slide A→B as each number lands | **Dive** into Exhibit A's follower count |
| 6 | Follower wall ("Collecting numbers.") | (+1900, 0, −13600) | wall rows recede; camera tracks forward along it | **Pull back & rise** (the only backward move — signals the conclusion) |
| 7 | "Stop chasing the count… People are." | (+1900, −900, −15400) open dark space | very slow push; dust settles; near-stillness for "People are." | ends on a hold |

## D. Readability rules (hard)
1. Text that must be read is sharp, fully opaque, still (camera ≤ 60 px/s) for its
   entire reading window from the reading-pace timeline. All big moves happen in
   the gaps between lines.
2. Transitions ≤ 0.85 s; nothing crosses the frame faster than ~1 screen/0.4 s
   except blurred out-of-focus elements.
3. Max 2 scenes visible at once, and only during a transition, at clearly
   different depths (one rushing out, one emerging from fog/blur).
4. No element ever closer than 250 px to the camera plane (avoids CSS 3D
   inversion/clipping bugs).
5. Subtitles (only for the two sentences without designed type) stay screen-space,
   never in 3D.

## E. Delivery
4K (3840×2160) 60 fps master, 1440p60 and 1080p60 (X upload) by Lanczos
downscale from the 4K frames; H.264 High, yuv420p, AAC 48 kHz, +faststart.
QA watch pass on the final 1080p before delivery.
