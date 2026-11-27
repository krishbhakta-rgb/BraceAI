# GOAL
A premium, sleek, ~36 s concept showcase (Twitter/X-ready, 16:9, dark mode) for a feature
X could build: **Unfollow Alerts** — "see exactly who just unfollowed you."
Same standards as "Let's Connect": text-only (no voice), readable without pausing, real 3D
camera through one world, graphite/yellow/white/mint palette, point lands in ≤ 3 s,
QA Director gate (all 12 categories ≥ 8), 4K + 1440p + 1080p (X upload) + phone copy.
Clearly labelled a fan concept — no X logo, no claim it is real.

## Palette (carried over, tested for X dark mode)
graphite #141416 / lift #26262B / deep #0A0A0B · signal yellow #FFD60A (the loss / the alert)
· white #F5F5F0 · mint #3DDC97 (insight / positive) · grey #A3A3AB · cards #202127, 1.5px #3A3D45.

## Storyboard (times approximate; reading pace = 0.17 s + 0.045 s/char per word, +0.55 s after . ? !)
| # | Time | World / camera | On screen |
|---|------|----------------|-----------|
| 1 HOOK | 0–4.2 | origin; slow push-in | giant extruded yellow **1,284** odometer-rolls to **1,283** at 0.35 s (tick) · "Someone just unfollowed you." (white, 0.7 s) · huge serif-italic yellow **"Who?"** (2.1 s) |
| 2 GUESS | 4.2–9.6 | fly forward into a 3D wall of ~60 anonymous avatar circles receding in rows (parallax); camera tracks along it | "X doesn't tell you." then "So you scroll. And guess." · faint "?" marks pop over 5 avatars |
| 3 INTRO | 9.6–13.4 | fly into dark open space; avatars fall away behind | mono "INTRODUCING" → bell glyph + **Unfollow Alerts** (white, "Alerts" yellow) · tag "A CONCEPT FOR X" |
| 4 THE ALERT | 13.4–19.0 | arrive at a floating phone (X-style dark UI), yawed −14° | header "Notifications"; tabs All · Mentions · **Unfollows** (yellow underline slides to it); a row slides in: avatar MC · **Maya Chen unfollowed you** · @mayabuilds · 2m (pop) |
| 5 THE DETAIL | 19.0–26.0 | the row LIFTS out of the phone toward camera (z +320) and expands into a detail card; camera pushes into it | three chips land one at a time with side words: **Who.** "Maya Chen · followed you 214 days" · **When.** "2 minutes ago" · **Why?** "Left right after: “Hot take: tabs > spaces.”" |
| 6 RECAP | 26.0–30.2 | fly right to a weekly recap card | "This week" · **+42** new (mint) · **−3** unfollowed (yellow) · 3 small avatars · sparkline · caption "Plus a weekly recap." |
| 7 WHY + END | 30.2–36.5 | pull back & rise (only backward move), open dark space | "Not to chase anyone." → "To learn what lands." (mint) → end card **Unfollow Alerts** + "Would you turn it on?" + small grey "Fan concept · not an official X feature" |

## Rules (hard)
- Readable text is still, sharp, fully opaque for its whole reading window; moves only between lines.
- Max 2 scenes visible, only during a ≤ 0.8 s flight; nothing closer than 460 px to the lens.
- All text ≥ 40 px at 1080p (except the legal tag ≥ 28 px). Nothing crosses the safe area (80 px).
- Hook frame 0 already shows 1,284 (thumbnail).
- Audio: synthesized bed (new key/tempo), SFX: tick on count drop, whooshes on flights (peak at flight
  midpoint), pop on the alert row, soft paper on card lift, swell on end card. −14 LUFS, ≤ −1 dBTP.
- Deterministic renderFrame(t); 4K capture at DSF 2, 60 fps, 2 workers, double rAF, no will-change.
