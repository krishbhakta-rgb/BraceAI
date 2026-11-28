# Brief: "Catch Up" (messaging feature concept) — video 4

**Feature**: in a group chat with 247 unread messages, one tap on "Catch up" turns the pile into a 3-line
summary: what was decided, what's still open, and the 2 times you were mentioned (with jump links).
Generic iPhone Messages-style app, faithfully recreated (real iOS layout, bubbles, nav bar, typing
indicator) — no Apple logo, label it "Concept". Fictional, funny, relatable group chat "Lake House 🏡"
(6 friends planning a weekend; specific non-default names, e.g. Teo, Priya, Dev, Junie, Marcus, Ola).

**Style (must be very different from the last 3 videos, which were graphite + yellow, flat UI cards)**
- Palette: deep plum ground #1A0F2E → #2A1747 gradient, lime #C8F55A (hero accent), lilac #B7A4FF,
  cream #F6F1E7 (type). No graphite/yellow. iOS system blue only inside the real bubbles.
- REAL 3D, in depth: Three.js scene. The 247 messages are physical 3D bubbles (extruded rounded slabs with
  bevel, soft studio lighting, real shadows, depth of field) stacked into a tall spiralling tower.
  The phone is a real 3D object (rounded body, glass, screen as a plane). Crisp UI/text via CSS3DRenderer
  sharing the same camera (or CanvasTexture rendered at ≥2× size).
- Camera grammar (the user asked for this specifically): FAST crash zoom in/out, speed ramps
  (fast → slow-mo on the key moment → fast), whip pans with motion blur, a dolly *down through* the bubble
  tower, an exploded view, one orbit. Transitions 0.25–0.6 s, not the old 0.8 s glides. Still keep text
  perfectly still/sharp for its reading window.
- Type: display face NOT on the overused list (no Inter/Instrument Serif/Fraunces/Geist/Space Grotesk) —
  e.g. "Unbounded", "Syne", "Archivo Expanded", "Familjen Grotesk", "Young Serif". Sentence case, no
  tracked ALL-CAPS eyebrows. Inter only inside the recreated iOS UI.

**Voice**: the creator's cloned voice (provided later as assets/audio/vo/L*.wav). Write ~10 lines,
calm/wry, ≤ 30 s total. VO-led timeline: if a VO file is missing, estimate its duration (see
share-shield/scripts/mix.py + src/timeline.js for the pattern) so you can build now.
