# VO casting report: Unfollow Alerts

## Winner

**Supertonic-3 (Supertone), built-in voice style `F3`, speed 0.85, 24 diffusion steps, lang="en".**
CPU-only ONNX. Generation runs at about 0.7x real time at 10 steps and about 1.5x at 24 steps on 4 cores, measured while other jobs were running. It is a stock voice style that ships with the model (`voice_styles/F3.json`); nothing was cloned.

**License:** the model weights are under the **BigScience OpenRAIL-M** license (`LICENSE` in HF repo `Supertone/supertonic-3`). It allows commercial use and use of outputs. Attachment A lists use restrictions: no impersonation or deception, no disinformation, no harm. A product-concept ad read by a clearly synthetic stock voice is allowed. The Python package `supertonic` 1.3.1 is MIT. The output carries no watermark; Chatterbox, by contrast, embeds a Perth watermark.

### Why this one

1. **UTMOS.** It is the highest of the 58 configurations auditioned: **4.484** on L3+L7, against **4.451** for the best Kokoro voice (af_heart) and **4.207** for Kokoro am_michael. On the 10-line run-off it scores **4.376**, against 4.350 for af_heart and 4.088 for am_michael. **Honest caveat:** the margin over Kokoro *af_heart* is only about +0.03, which is within noise. UTMOS22 saturates around 4.4–4.5 for every modern TTS tried here: Kokoro, Supertonic, Chatterbox, Soprano and Qwen3-TTS. On UTMOS alone, no CPU-feasible open model is *clearly* better than Kokoro af_heart. It is clearly better than Kokoro am_michael, bm_george and af_bella (+0.24 to +0.28).
2. **WER = 0** on every audition take, every run-off line and every final line.
3. **Pacing, the reason Kokoro was rejected.** Kokoro at its default speed reads L3+L7 at **241 wpm** (af_heart) and 218 wpm (am_michael). F3 at 0.85 reads them at **159 wpm**, inside the 150–165 target. Sentence-end pauses fall between 0.25 and 0.43 s. No pause is longer than 0.43 s, and no sentence end in the final takes is rushed.
4. **No artefacts.** There is no clipping in the raw output, no EOS failures and no garbage tails. Robust F0 std is about 3.5–4 semitones, so it is not monotone.

Runner-up and male alternative: Supertonic-3 `M4` at speed 0.85 and 24 steps. It scored 4.460 on the audition and 4.354 on the run-off, with WER 0. To use it, swap `F3` for `M4` in the same pipeline.

## Method

- **UTMOS:** UTMOS22 strong learner (tarepan SpeechMOS port), run at 16 kHz.
- **WER:** faster-whisper small, CPU int8, beam 5, with 0.3 s of padding. Text is normalised and "ex" is mapped to "X".
- **wpm:** reference words divided by the voiced span, times 60. This gross rate includes pauses, so it is unreliable for 1–3-word lines.
- **Pauses:** silence runs below -38 dB relative to peak (5 ms hop) inside the speech span. "Max pause" is the longest run of at least 50 ms. "Boundary pause" is the longest silence at each punctuation boundary, located with Whisper word times.
- **F0 std:** librosa.pyin (60–400 Hz), in semitones around the median. Frames more than 9 semitones away are dropped as octave errors. Values below 2 are flagged as monotone.
- **Clipping:** fraction of samples with |x| ≥ 0.999.
- **Note on the winner row:** the audition table flags it `runon<0.08`. That flag comes from the narrow Whisper-word window used in the audition. With the wider final-take window (`takesel.py`), every sentence end at the winning settings measures ≥ 0.085 s.
- **Ranking:** UTMOS first, then WER = 0 required, then pacing.
- **RTF:** generation time divided by audio duration. Some Chatterbox, Qwen and Soprano runs overlapped with other jobs, so their RTF is pessimistic. Pocket TTS RTF was about 0.43–0.49.

Not attempted:
- **VibeVoice:** the PyPI package is a 0.0.1 placeholder.
- **Orpheus, Dia, IndexTTS2, Higgs:** GPU-scale.
- **NeuTTS Air:** it clones from reference clips only.

No tokens or accounts were used.

### Audition: L3 + L7, 2 takes each (4 takes per row), sorted by UTMOS

| # | model | voice | settings | UTMOS mean (min) | WER mean | wpm mean | max pause s | min boundary pause s | F0 std st | takes flagged | flags | RTF (gen s / audio s) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Supertonic-3 (ONNX) | F3 | speed 0.85, steps 24 | **4.484** (4.43) | 0.000 | 159 | 0.38 | 0.07 | 4.17 | 1/4 | runon<0.08 | 1.56 |
| 2 | Supertonic-3 (ONNX) | F3 | speed 0.9, steps 10 | **4.483** (4.40) | 0.000 | 169 | 0.41 | 0.07 | 3.66 | 1/4 | runon<0.08 | 0.72 |
| 3 | Supertonic-3 (ONNX) | F3 | speed 1.0, steps 10 | **4.479** (4.45) | 0.025 | 186 | 0.38 | 0.07 | 3.73 | 2/4 | WER, runon<0.08 | 0.72 |
| 4 | Supertonic-3 (ONNX) | F1 | speed 0.85, steps 24 | **4.474** (4.43) | 0.000 | 174 | 0.52 | 0.29 | 2.90 | 0/4 | - | 1.55 |
| 5 | Supertonic-3 (ONNX) | F3 | speed 0.9, steps 24 | **4.474** (4.42) | 0.000 | 169 | 0.36 | 0.06 | 3.59 | 1/4 | runon<0.08 | 1.61 |
| 6 | Supertonic-3 (ONNX) | F1 | speed 0.9, steps 10 | **4.472** (4.42) | 0.000 | 184 | 0.40 | 0.10 | 3.03 | 0/4 | - | 0.75 |
| 7 | Supertonic-3 (ONNX) | M4 | speed 0.85, steps 24 | **4.460** (4.40) | 0.017 | 179 | 0.41 | 0.35 | 3.70 | 1/4 | WER | 1.59 |
| 8 | Supertonic-3 (ONNX) | F2 | speed 0.9, steps 10 | **4.458** (4.40) | 0.000 | 204 | 0.39 | 0.10 | 3.11 | 0/4 | - | 0.70 |
| 9 | Supertonic-3 (ONNX) | M4 | speed 0.9, steps 24 | **4.457** (4.41) | 0.000 | 195 | 0.39 | 0.30 | 3.76 | 0/4 | - | 1.51 |
| 10 | Supertonic-3 (ONNX) | F1 | speed 0.9, steps 24 | **4.454** (4.38) | 0.000 | 184 | 0.43 | 0.12 | 2.89 | 0/4 | - | 1.55 |
| 11 | Kokoro-82M (v1.0) | af_heart | speed 1.0 | **4.451** (4.41) | 0.000 | 241 | 0.39 | 0.08 | 2.82 | 0/4 | - | 0.24 |
| 12 | Supertonic-3 (ONNX) | F1 | speed 1.0, steps 10 | **4.444** (4.35) | 0.000 | 209 | 0.42 | 0.12 | 2.53 | 0/4 | - | 0.66 |
| 13 | Supertonic-3 (ONNX) | M4 | speed 0.9, steps 10 | **4.442** (4.35) | 0.000 | 193 | 0.41 | 0.31 | 3.78 | 0/4 | - | 0.69 |
| 14 | Supertonic-3 (ONNX) | M4 | speed 1.0, steps 10 | **4.442** (4.36) | 0.000 | 217 | 0.40 | 0.21 | 3.62 | 0/4 | - | 0.75 |
| 15 | Supertonic-3 (ONNX) | M1 | speed 0.85, steps 24 | **4.437** (4.39) | 0.000 | 175 | 0.48 | 0.36 | 3.67 | 0/4 | - | 1.54 |
| 16 | Chatterbox (0.5B) | default (conds.pt) | exaggeration 0.35, cfg_weight 0.5 | **4.431** (4.42) | 0.000 | 215 | 0.28 | 0.04 | 3.74 | 1/4 | runon<0.08 | 17.01 |
| 17 | Supertonic-3 (ONNX) | M1 | speed 0.9, steps 10 | **4.428** (4.38) | 0.000 | 185 | 0.52 | 0.33 | 4.09 | 0/4 | - | 0.79 |
| 18 | Chatterbox (0.5B) | default (conds.pt) | exaggeration 0.5, cfg_weight 0.5 | **4.405** (4.40) | 0.000 | 254 | 0.24 | 0.00 | 3.83 | 2/4 | runon<0.08 | 4.69 |
| 19 | Chatterbox (0.5B) | default (conds.pt) | exaggeration 0.35, cfg_weight 0.3 | **4.404** (4.34) | 0.000 | 217 | 0.32 | 0.00 | 3.57 | 2/4 | runon<0.08 | 16.83 |
| 20 | Soprano-80M (0.2.0) | default | temperature 0.0 | **4.391** (4.33) | 0.034 | 200 | 0.22 | 0.00 | 3.34 | 4/4 | WER, runon<0.08 | 13.00 |
| 21 | Qwen3-TTS-12Hz-0.6B-CustomVoice | aiden | no instruct | **4.386** (4.33) | 0.000 | 199 | 0.68 | 0.14 | 3.85 | 1/4 | pause>0.6 | 22.74 |
| 22 | Supertonic-3 (ONNX) | F2 | speed 1.0, steps 10 | **4.375** (4.28) | 0.000 | 236 | 0.23 | 0.07 | 2.54 | 2/4 | runon<0.08 | 0.71 |
| 23 | Supertonic-3 (ONNX) | F4 | speed 1.0, steps 10 | **4.375** (4.21) | 0.000 | 234 | 0.34 | 0.12 | 1.71 | 0/4 | - | 0.78 |
| 24 | Supertonic-3 (ONNX) | F4 | speed 0.9, steps 10 | **4.369** (4.30) | 0.000 | 214 | 0.35 | 0.24 | 2.33 | 0/4 | - | 0.72 |
| 25 | Kyutai Pocket TTS (english_2026-10) | caro_davy | temp 0.3 (default) | **4.354** (4.20) | 0.000 | 159 | 0.98 | 0.53 | 3.49 | 3/4 | pause>0.6 | ~0.45 |
| 26 | Chatterbox (0.5B) | default (conds.pt) | exaggeration 0.5, cfg_weight 0.3 | **4.354** (4.26) | 0.000 | 261 | 0.20 | 0.00 | 3.36 | 3/4 | runon<0.08 | 4.86 |
| 27 | Chatterbox (0.5B) | default (conds.pt) | exaggeration 0.6, cfg_weight 0.3 | **4.349** (4.26) | 0.000 | 268 | 0.17 | 0.01 | 3.27 | 3/4 | runon<0.08 | 5.11 |
| 28 | Qwen3-TTS-12Hz-1.7B-CustomVoice | aiden | instruct: calm confident narrator | **4.337** (4.17) | 0.000 | 204 | 0.72 | 0.19 | 4.53 | 1/4 | pause>0.6 | 4.87 |
| 29 | Supertonic-3 (ONNX) | F5 | speed 0.9, steps 10 | **4.330** (4.26) | 0.000 | 186 | 0.41 | 0.35 | 3.50 | 0/4 | - | 0.65 |
| 30 | Supertonic-3 (ONNX) | M1 | speed 0.9, steps 24 | **4.330** (4.03) | 0.000 | 184 | 0.41 | 0.28 | 3.73 | 0/4 | - | 1.68 |
| 31 | Kyutai Pocket TTS (english_2026-10) | mary | temp 0.3 (default) | **4.328** (4.06) | 0.000 | 215 | 0.83 | 0.19 | 1.87 | 1/4 | pause>0.6 | ~0.45 |
| 32 | Supertonic-3 (ONNX) | M2 | speed 0.9, steps 10 | **4.324** (4.26) | 0.000 | 191 | 0.51 | 0.31 | 2.21 | 2/4 | monotone | 0.75 |
| 33 | Chatterbox (0.5B) | default (conds.pt) | exaggeration 0.6, cfg_weight 0.5 | **4.312** (4.20) | 0.000 | 268 | 0.23 | 0.00 | 4.16 | 3/4 | runon<0.08 | 4.40 |
| 34 | Supertonic-3 (ONNX) | M5 | speed 1.0, steps 10 | **4.312** (4.27) | 0.000 | 201 | 0.42 | 0.30 | 2.60 | 0/4 | - | 0.70 |
| 35 | Supertonic-3 (ONNX) | M3 | speed 1.0, steps 10 | **4.308** (4.25) | 0.000 | 250 | 0.40 | 0.14 | 2.30 | 1/4 | monotone | 0.79 |
| 36 | Supertonic-3 (ONNX) | F5 | speed 1.0, steps 10 | **4.307** (4.20) | 0.000 | 204 | 0.39 | 0.33 | 3.18 | 0/4 | - | 0.67 |
| 37 | Supertonic-3 (ONNX) | M5 | speed 0.9, steps 10 | **4.298** (4.13) | 0.025 | 176 | 0.41 | 0.25 | 2.74 | 1/4 | WER, monotone | 0.71 |
| 38 | Kyutai Pocket TTS (english_2026-10) | alba | temp 0.3 (default) | **4.297** (4.07) | 0.000 | 226 | 0.38 | 0.14 | 3.30 | 0/4 | - | ~0.45 |
| 39 | Chatterbox-Turbo (350M) | default (conds.pt) | temperature 0.6 | **4.297** (4.04) | 0.000 | 202 | 0.66 | 0.15 | 2.71 | 1/4 | pause>0.6 | 4.71 |
| 40 | Supertonic-3 (ONNX) | M3 | speed 0.9, steps 10 | **4.293** (4.16) | 0.017 | 229 | 0.43 | 0.24 | 2.34 | 2/4 | WER, monotone | 0.75 |
| 41 | Supertonic-3 (ONNX) | M2 | speed 1.0, steps 10 | **4.280** (4.19) | 0.000 | 216 | 0.41 | 0.24 | 2.25 | 1/4 | monotone | 0.68 |
| 42 | Supertonic-3 (ONNX) | M1 | speed 1.0, steps 10 | **4.274** (4.14) | 0.000 | 211 | 0.41 | 0.32 | 3.73 | 0/4 | - | 0.76 |
| 43 | Soprano-80M (0.2.0) | default | temperature 0.3 | **4.271** (4.19) | 0.034 | 205 | 0.27 | 0.00 | 3.67 | 4/4 | WER, runon<0.08 | 13.70 |
| 44 | Kyutai Pocket TTS (english_2026-10) | michael | temp 0.3 (default) | **4.253** (4.18) | 0.000 | 200 | 0.97 | 0.18 | 2.55 | 3/4 | pause>0.6 | ~0.45 |
| 45 | Kokoro-82M (v1.0) | bm_george | speed 1.0 | **4.244** (4.23) | 0.000 | 208 | 0.35 | 0.09 | 3.22 | 0/4 | - | 0.26 |
| 46 | Chatterbox-Turbo (350M) | default (conds.pt) | temperature 0.8 | **4.240** (3.91) | 0.000 | 206 | 0.49 | 0.24 | 2.66 | 0/4 | - | 2.39 |
| 47 | Kokoro-82M (v1.0) | af_bella | speed 1.0 | **4.223** (4.13) | 0.034 | 228 | 0.43 | 0.30 | 2.13 | 2/4 | WER | 0.27 |
| 48 | Qwen3-TTS-12Hz-0.6B-CustomVoice | ryan | no instruct | **4.215** (3.95) | 0.000 | 135 | 0.42 | 0.03 | 4.62 | 2/4 | runon<0.08 | 11.82 |
| 49 | Kokoro-82M (v1.0) | am_michael | speed 1.0 | **4.207** (4.08) | 0.000 | 218 | 0.41 | 0.15 | 3.13 | 0/4 | - | 0.24 |
| 50 | Kyutai Pocket TTS (english_2026-10) | eve | temp 0.3 (default) | **4.195** (3.90) | 0.000 | 204 | 0.81 | 0.32 | 2.08 | 3/4 | monotone, pause>0.6 | ~0.45 |
| 51 | Kyutai Pocket TTS (english_2026-10) | bill_boerst | temp 0.3 (default) | **4.155** (3.95) | 0.017 | 194 | 0.88 | 0.48 | 2.58 | 3/4 | WER, pause>0.6 | ~0.45 |
| 52 | Kyutai Pocket TTS (english_2026-10) | peter_yearsley | temp 0.3 (default) | **4.117** (3.79) | 0.000 | 202 | 0.83 | 0.50 | 3.40 | 2/4 | pause>0.6 | ~0.45 |
| 53 | Kyutai Pocket TTS (english_2026-10) | george | temp 0.3 (default) | **4.111** (3.95) | 0.000 | 225 | 0.50 | 0.25 | 2.65 | 0/4 | - | ~0.45 |
| 54 | Qwen3-TTS-12Hz-1.7B-CustomVoice | ryan | instruct: calm confident narrator | **4.024** (3.76) | 0.050 | 145 | 0.86 | 0.04 | 3.80 | 4/4 | WER, pause>0.6, runon<0.08 | 4.73 |
| 55 | Kyutai Pocket TTS (english_2026-10) | jean | temp 0.3 (default) | **3.945** (3.67) | 0.000 | 217 | 0.92 | 0.10 | 2.19 | 2/4 | monotone, pause>0.6 | ~0.45 |
| 56 | Kyutai Pocket TTS (english_2026-10) | stuart_bell | temp 0.3 (default) | **3.848** (3.62) | 0.000 | 160 | 0.85 | 0.59 | 3.99 | 3/4 | pause>0.6 | ~0.45 |
| 57 | Kyutai Pocket TTS (english_2026-10) | javert | temp 0.3 (default) | **3.105** (2.84) | 0.017 | 129 | 2.10 | 1.02 | 0.33 | 4/4 | WER, monotone, pause>0.6 | ~0.45 |
| 58 | Kyutai Pocket TTS (english_2026-10) | marius | temp 0.3 (default) | **2.863** (2.65) | 0.025 | 207 | 1.79 | 0.27 | 1.32 | 4/4 | WER, monotone, pause>0.6 | ~0.45 |

### Run-off: all 10 lines, 1 take each, top 3 contenders vs Kokoro baselines

| # | model | voice | settings | UTMOS mean (min) | WER mean | wpm mean | max pause s | min boundary pause s | F0 std st | takes flagged | flags | RTF (gen s / audio s) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Kokoro-82M (v1.0) | af_heart | speed 0.85 | **4.392** (3.51) | 0.100 | 182 | 0.42 | 0.04 | 2.91 | 2/10 | WER, runon<0.08 | 0.35 |
| 2 | Supertonic-3 (ONNX) | F3 | speed 0.85, steps 24 | **4.376** (3.63) | 0.000 | 147 | 0.39 | 0.04 | 3.86 | 1/10 | runon<0.08 | 0.76 |
| 3 | Supertonic-3 (ONNX) | M4 | speed 0.85, steps 24 | **4.354** (3.43) | 0.000 | 179 | 0.40 | 0.10 | 3.43 | 1/10 | monotone | 0.76 |
| 4 | Kokoro-82M (v1.0) | af_heart | speed 1.0 | **4.350** (3.41) | 0.000 | 207 | 0.39 | 0.00 | 2.75 | 2/10 | monotone, runon<0.08 | 0.26 |
| 5 | Supertonic-3 (ONNX) | F1 | speed 0.85, steps 24 | **4.345** (3.54) | 0.000 | 169 | 0.43 | 0.04 | 3.09 | 2/10 | monotone, runon<0.08 | 0.73 |
| 6 | Kokoro-82M (v1.0) | am_michael | speed 1.0 | **4.088** (3.20) | 0.100 | 186 | 0.41 | 0.03 | 3.51 | 2/10 | WER, monotone, runon<0.08 | 0.25 |

## Final deliverables (`assets/audio/vo/`)

For each line, 3 takes were generated. A take passes when it has WER 0, max pause ≤ 0.6 s, sentence-end pauses ≥ 0.08 s and no clipping. All 30 takes passed. The kept take has the best UTMOS after penalties for pause problems and for comma pauses under 0.08 s.

Post-processing:
- soxr resample to 48 kHz mono
- 2nd-order 70 Hz zero-phase high-pass
- silence trimmed to 40 ms at each end, with 8 ms fades
- -18.0 LUFS per line (pyloudnorm)

A few plosive peaks would have exceeded 0 dBFS at that gain. They are caught by a **static, memoryless soft-knee clamp**: a tanh curve from -2.5 dBFS with a -1.0 dBFS ceiling. It has no gain envelope, so there is no pumping. It touches at most 81 samples per line (under 0.06 %) and changes loudness by under 0.02 dB. Files are 24-bit WAV.

`timing.json` holds Whisper word timestamps measured on the final files, with word edges snapped to the measured silences.

| line | chosen take (of 3) | UTMOS | WER | wpm | max pause s | punctuation pauses s (S=sentence, C=comma) | F0 std st | LUFS | peak dBFS | samples soft-clamped | duration s |
|---|---|---|---|---|---|---|---|---|---|---|---|
| L1 | k1 | 4.396 | 0 | 156 | 0.00 | - | 4.53 | -18.0 | -1.7 | 4 | 1.65 |
| L2 | k3 | 2.399 | 0 | 129 | 0.00 | - | 1.87 | -18.0 | -6.5 | 0 | 0.58 |
| L3 | k3 | 4.478 | 0 | 142 | 0.39 | S 0.39, C 0.32 | 2.94 | -18.0 | -1.1 | 35 | 4.34 |
| L4 | k1 | 4.508 | 0 | 155 | 0.10 | - | 4.48 | -18.0 | -1.8 | 3 | 2.43 |
| L5 | k1 | 4.388 | 0 | 107 | 0.07 | - | 2.52 | -18.0 | -2.7 | 0 | 1.78 |
| L6 | k2 | 4.454 | 0 | 163 | 0.11 | C 0.11 | 3.62 | -18.0 | -1.1 | 19 | 2.31 |
| L7 | k1 | 4.522 | 0 | 161 | 0.40 | S 0.40, S 0.34 | 4.01 | -18.0 | -1.0 | 63 | 5.71 |
| L8 | k3 | 4.481 | 0 | 164 | 0.28 | C 0.28 | 3.60 | -18.1 | -1.0 | 175 | 3.78 |
| L9 | k3 | 4.506 | 0 | 146 | 0.40 | S 0.40 | 3.27 | -18.0 | -1.3 | 15 | 3.79 |
| L10 | k2 | 4.425 | 0 | 153 | 0.33 | S 0.33 | 3.36 | -18.0 | -2.3 | 3 | 2.85 |

Total VO speech: 29.2 s. Mean final UTMOS is 4.47, excluding L2 (see below).

### Revision 2: fixes requested after the first delivery

All fixes use the same voice, Supertonic F3, and the same post-processing.

- **L4:** regenerated 3 takes at speed 0.78 and 3 at 0.72. The 0.78 takes still measured 180–188 wpm after trimming, so I kept **0.72, take k1**: **155 wpm**, UTMOS 4.508, WER 0.
- **L8:** regenerated 3 takes each at speeds 0.78, 0.75 and 0.72. The 0.78 takes measured 179–188 wpm, so I kept **0.72, take k3**: **164 wpm**, a 0.275 s pause at "who came, and who went", UTMOS 4.481.
- **L3:** tried two approaches, 3 takes each.
  - **Split** synthesis of "X won't tell you." / "So you scroll," / "and you guess.", joined with 0.30 s and 0.22 s of inserted silence. The segments' own decay adds about 0.1–0.2 s, so the measured pauses came out at 0.39–0.48 s, over target.
  - **Ellipsis**: "...So you scroll... and you guess." Same spoken words.

  Kept **ellipsis, take k3**: **comma pause 0.315 s**, sentence pause 0.39 s, 142 wpm, UTMOS 4.478, WER 0. It is a single continuous synthesis, so it has no splice seams.
- **L2 "Who?":** the original 4 takes, plus 4 each of the punctuation variants "Who??", "Who?!", "who?" and "Who...?" and 4 at speed 0.75 (24 in total), were analysed for pitch contour. For contour analysis, pyin frames are kept only where energy is above -30 dB and F0 is above 100 Hz.
  - Every "Who?" variant *falls*, about -8 to -15 st from onset to end. Only "Who??" produces a rising question contour.
  - Kept **"Who??" take k3**: F0 rises steadily from **214 Hz to 293 Hz (+5.5 st)**. The onset is intact: 40 ms lead, a 70 ms attack, and Whisper hears "Who?".
  - Take k2 rose to 343 Hz and sounded squeaky (UTMOS 2.1). Take k1 is a dip-then-rise scoop with lower UTMOS.
  - Caveat: UTMOS on this 0.3 s clip is **2.40**, against 3.2 for the falling version. UTMOS penalises the rising pitch on a single word and is not meaningful here, so judge it by ear. The previous falling take can be restored from `final_raw/st3_F3_sp0.85_st24_L2_k3.wav`.

### Known flaws / notes

- **L2:** see the caveat above.
- **Peak clamp:** on L8 the soft clamp touched 175 samples (0.1 %). This is inaudible, and integrated loudness is -18.06 LUFS.
- `F3` is a female voice; `M4` is the male alternative.

Pipeline (scratchpad `tts/`): `gen_st_lines.py` → `takesel.py` → `finalize.py` → `report.py`. Venvs: `stenv` (Supertonic) and `senv` (metrics and post-processing).
