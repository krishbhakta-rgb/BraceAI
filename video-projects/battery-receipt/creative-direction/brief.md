# Brief: "Battery Receipt" (phone feature concept) — video 5

**Feature**: when your phone dies (or drops below 10 %), it prints a "receipt" of exactly who ate your
battery today, in plain words ("Instagram, 41 % — mostly while your screen was off"), and one tap fixes
the worst offender ("Stop background refresh · saves ~2 h"). Phone settings-style UI faithfully
recreated (iOS-like Battery screen, lock screen with 1 % warning) — no Apple logo, label it "Concept".
Fictional apps where needed; real app names are fine as plain text only, no logos.

**Style (must be very different from the last 3 videos, which were graphite + yellow, flat UI cards)**
- Palette: noir — near-black #0B0B0C, signal red #FF3B2F (hero accent, the low-battery colour),
  chrome/silver #C9CDD2 with real reflections, warm paper white #F4F1EA for the receipt. No yellow/graphite cards.
- REAL 3D, in depth: Three.js scene with a realistic 3D phone (rounded body, metal frame, glass with
  environment reflections, screen as a plane), a 3D battery that explodes into stacked cells sized by
  each app's share, and a paper receipt that physically prints and curls out of the phone. Studio lighting,
  real shadows, depth of field. Crisp UI/text via CSS3DRenderer sharing the camera (or CanvasTexture ≥2×).
- Camera grammar (the user asked for this specifically): FAST crash zoom in/out, speed ramps
  (fast → slow-mo on the 1 % moment → fast), whip pans with motion blur, a macro push along the receipt,
  an exploded view, one orbit around the phone. Transitions 0.25–0.6 s, not the old 0.8 s glides.
  Text stays perfectly still/sharp for its reading window.
- Type: receipt in a mono face that is not JetBrains Mono (e.g. "IBM Plex Mono", "Space Mono"),
  display in a face NOT on the overused list (e.g. "Bricolage Grotesque" is fine but try "Anton",
  "Big Shoulders Display", "Archivo Black", "Familjen Grotesk"). Sentence case, no tracked ALL-CAPS eyebrows
  (the receipt's own header may use caps — it's diegetic).

**Voice**: the creator's cloned voice (provided later as assets/audio/vo/L*.wav). Write ~10 lines,
calm/wry, ≤ 30 s total. VO-led timeline: if a VO file is missing, estimate its duration (see
share-shield/scripts/mix.py + src/timeline.js) so you can build now.
