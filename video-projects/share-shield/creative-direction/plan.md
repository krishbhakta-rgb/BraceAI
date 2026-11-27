# GOAL
~32 s premium, muted-first (NO voice) concept demo for X/Twitter: **Share Shield** — a feature for your
computer that, the moment you share your screen, hides notifications, tidies the desktop and blurs
private tabs; when the call ends it hands everything back.
Same standards as "Unfollow Alerts" (see reference_unfollow_plan.md, qa-agent.md):
- Text-only: big word-by-word type + karaoke caption pill only where no big type says it. Readable without pausing
  (reading pace 0.17 s + 0.045 s/char per word, +0.55 s after . ? !).
- Point lands muted in ≤ 3 s. Frame 0 works as a thumbnail.
- REAL app fidelity: a faithful recreation of real macOS (Tahoe-style) desktop UI — menu bar, Dock, Finder
  icons, notification banners, Safari-like browser, a call app window — not a made-up "coded" UI. No Apple
  logo, no real call-app branding (fictional "Meet"-neutral app named "Huddle"). Clearly labelled concept.
- Real 3D camera through one world (same engine), not overdone. Palette for X dark mode: graphite #141416,
  signal yellow #FFD60A, white #F5F5F0, mint #3DDC97, grey #A3A3AB. No blue/orange as the video's own scheme
  (macOS system blue inside the real UI is fine).
- Fictional people only. Funny, relatable, never mean.
- Deliver 4K60 + 1440p60 + 1080p60 X-upload + phone copy; QA Director gate (all 12 ≥ 8).

## Storyboard (≈ 32 s)
| # | Time | World / camera | On screen |
|---|------|----------------|-----------|
| 1 HOOK | 0–3.2 | macOS desktop seen as a shared screen: a red "● You're sharing your screen" pill top-center; camera starts tight on a notification banner sliding in top-right: **"Mom — did you shower today?? 🙃"**, then pulls back | big type: "You just shared your screen." → serif yellow "Everyone saw that." |
| 2 PAIN | 3.2–8 | fly across the messy desktop: ~30 Finder icons ("final_FINAL_v7.docx", "taxes 2025.pdf", "Screenshot 2026-11-…png", "untitled folder 4"), a browser with 47 tabs, 2 more banners pop (Group chat "💀💀💀", "Your order has shipped") | "Messy desktop. 47 tabs. Notifications." → "Every. Single. Call." |
| 3 INTRO | 8–11.5 | dark open space | mono "INTRODUCING" → shield glyph + **Share Shield** ("Shield" yellow) → "A CONCEPT FOR YOUR MAC" |
| 4 TURN ON | 11.5–16 | call app window ("Huddle") with a **Share screen** button; cursor clicks it; a macOS-style sheet: "Share Shield is on" with 4 toggles ✓ Hide notifications ✓ Tidy desktop ✓ Share one window ✓ Blur private tabs | big type: "One click." |
| 5 THE MAGIC | 16–23 | same desktop as S2, re-shot: icons sweep into one neat stack (3D, staggered), banners slide into a "3 held" tray chip in the menu bar, private tabs blur, only the slide deck window stays crisp | caption pill synced to each beat: "Notifications: held." "Desktop: tidied." "Private tabs: blurred." |
| 6 AFTER | 23–27 | call ends: a sheet "Call ended · 3 notifications held · Restore desktop" with the 3 banners listed | "Call ends. Everything comes back." |
| 7 END | 27–32 | pull back & rise | "Share your work." / serif mint "Not your life." → shield + **Share Shield** + "Would you use it?" + mono grey "Reply yes / no" + small grey "Concept · not an Apple feature" |

## Audio (no voice)
Synth bed (new key/tempo vs previous video), SFX: notification "ding" for each banner (synth a soft 2-tone chime),
whoosh on flights, click on Share, soft "swoosh-stack" on icon tidy, pop on toggles, swell on end card.
−14 LUFS integrated, ≤ −1 dBTP.

## Rules (hard)
Readable text still/sharp/opaque for its full reading window; ≤ 0.8 s flights; outgoing scenes fade by distance
before 1.3x; no dead frames > 0.3 s; nothing cut by frame edges at rest; all text ≥ 28 px at 1080p (key text ≥ 40);
"Concept" chip visible the whole time; deterministic renderFrame(t), 4K capture DSF 2, 60 fps, double rAF.
