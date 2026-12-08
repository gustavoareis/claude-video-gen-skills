---
name: cartoon-audio-short
description: Make a vertical animated cartoon short (2D bean-head characters in a colourful inked 3D world). Offers 10 ideas, writes the script, then turns the user's voiceover into a finished MP4 with music and SFX at half the voice level; can also make a silent/captioned cut before the voice exists. Use for any cartoon short or animated story video request.
---

# Cartoon short: idea → script → voiceover → finished MP4

The look: flat 2D bean-head cartoon characters (canvas-drawn cards, stick limbs, ink-dot hands, plum thick-thin outline) in a colourful 3D world with near-black ink outlines, painted textures, light shafts, depth-of-field and gliding cameras. Output: 1080x1920, 30 fps, exactly as long as the voiceover. The user's voice is unchanged. Music and SFX are synthesized and sit at 50 % of the voice level.

Proven on "O homem que vendeu a Torre Eiffel" (PT-BR, 37.4 s, 9 shots, 3 sets): `kit/web/world.js` + `kit/web/story.js` are that worked example.

Everything runs on Node + ffmpeg + Playwright Chromium (no Python, no numpy, no whisper needed). Tested on Windows 11 with an Intel iGPU: ~0.35 s/frame on the GPU path, so a 37 s short renders in ~7 min.

## Rules
- Stories, characters and shots are always original. Never recreate another creator's video shot for shot; offer an original take on the same idea instead.
- No real, named living people as characters, and no brand mascots or logos.
- Captions only if the user asks (`CAPTIONS` in story.js: `none` | `phrase` | `word`). Diegetic text (a sign, a newspaper) is fine and must read correctly (not mirrored) and fit its texture.
- Narration language = the user's language (write numbers as words in the script; captions may show digits).
- Never edit or re-time the voice. The picture is timed to it; every visual reaction lands 0-3 frames before its word.
- Audio levels: music bed at 50 % of the voice's gated RMS (−6 dB); SFX at ≤ 50 % with peaks ≤ 0.7× the voice peak. Always mix with `tools/mix.mjs`. No ducking or compression; only one linear gain + a peak limiter on the whole mix (`tools/finish.mjs`).
- Keep the user informed with a task list. Send a stills contact sheet before the long render.

## Stage 1: Intake (always first)
If an audio file is already attached, skip to Stage 4 (use the script for timing if given). Otherwise ask one AskUserQuestion: "Where are you starting from?"
- **Voiceover ready:** ask for the upload plus the script text.
- **I have a script, need the voiceover:** tighten per Stage 3, give it back with recording tips, ask for the upload.
- **Need video ideas and a script:** go to Stage 2. Ask the target length if not given (default 20-30 s; 45-60 s allowed).
- **"Make the video without audio":** ask whether they want captions + music/SFX, captions only, or fully silent; time the picture to the script at ~3.4 words/s (+0.35 s per sentence end), build Stage 4 with a synthetic `web/timing.js`, and tell them a recorded voice will re-time everything later.

## Stage 2: 10 video ideas
Exactly 10, numbered; ask for a number (or "more"). Each: **Title** (5-8 words), **Hook line** (paradox stated as fact), **Twist** (one line), **Why it animates well** (2-3 big visual moments), **True or legend** (documented / disputed / folklore).
- One surprising story with a physical cause and effect; an everyman; escalating stakes; a twist in the last line; a setting buildable from primitives + cards.
- Mix eras and themes. Verify anything presented as true with a web search before offering it (cite sources). Viral legends are framed as "legend says". Nothing graphic, nothing political, no living people as the butt of a joke. Tragedies (deaths) only with a careful tone.

## Stage 3: Script
Narration only, ~3.7 words/s (20 s ≈ 75 words, 30 s ≈ 110, 60 s ≈ 220). Formula (measured on 20 reference shorts):
1. **Hook**, sentence 1, no setup: the absurd fact (10-16 words max).
2. **Setting** in 1-2 lines, present tense: when, where, who, one concrete detail.
3. **Escalation**, 2-4 beats, each bigger; others doubt or mock; one exaggeration joke.
4. **Pivot** ("But…", "You see,…") to the real mechanism, often with an everyday analogy.
5. **Twist / payoff**: short and ironic; the video ends on its last word.
Plain spoken language, contractions, ~8-15 words per sentence, numbers as words. Never describe what the viewer already sees. One sentence per line.

Reply with: the script in a copyable block (word count + estimated length), a one-paragraph visual plan, recording tips, and "Upload the voiceover when it's ready and I'll make the full video."

Recording tips (give the ones that fit the user):
- One steady, warm narrator voice; export voice only, no music; mp3 or wav.
- **ElevenLabs:** Multilingual v2/v3, a deep narrator voice, speed 1.05-1.1, stability 45-55 %.
- **Google AI Studio (Gemini TTS, "Generate speech"):** pick a deeper voice than the default (Charon = informative, Orus = firm, Gacrux = mature, Algenib = gravelly); put the tone in the *Scene* field (e.g. "narrator telling a curious story for a short video, engaging and slightly ironic, short pauses at sentence ends, a longer pause before the twist"); one sentence per line; temperature 0.7-1.
- Natural pauses at sentence ends make the automatic timing exact.

## Stage 4: Build the video (after the voiceover arrives)
Do everything without stopping; ask only if timing cannot be resolved.

### 4.0 Kit
The kit is in this skill folder at `kit/` (treat it as read-only). Locate the skill folder (`~/.claude/skills/cartoon-audio-short/`), then:
```
node <skill>/kit/tools/setup.mjs <projectDir>
```
It copies `web/` (engine + example story) and `tools/` into the project, installs Playwright if missing and checks ffmpeg and headless Chromium. three.js r160 is vendored (`web/three.module.js`). Requirements: Node 20+, ffmpeg on PATH, Playwright Chromium (`npx playwright install chromium-headless-shell` if missing). On Windows, clone/copy into short paths if git reports "'$GIT_DIR' too big" (long-path limit).

| File | Role | Per story? |
|---|---|---|
| `web/main.js` | engine: toon materials, cards, fx sprites, colour pass → normal/depth pass → ink + DOF + grade → 2D composite (crossfades, captions), `LIGHTS` presets | rarely |
| `web/paint.js` | painted canvas textures (planks, plaster, wallpaper, grass, cobble, stone, roof, Haussmann facade, iron lattice, cloth, water, signs, sky, clouds) | add painters |
| `web/world.js` | **the story's sets**: `buildWorld(ctx)` returns `{sets, anim, clouds}` | yes |
| `web/story.js` | **shots, cameras, DOF, actors, fx, crossfades, world animation, captions** | yes |
| `web/timing.js` | generated phrase/word frames (`tools/timing.mjs`) | generated |
| `web/toonbase.js` | the Pen character library (toon.ts from github.com/mromidev/claude-animated-shorts, MIT, types stripped) | never |
| `web/castx.js` | story cast on top of Pen: `OUTFITS`, `POSES`, extra `FACE`s, hats, props | yes |
| `web/toon.js` | built = toonbase + castx (`node tools/build-toon.mjs`) | generated |
| `web/fx.js` | flat effect sprites (coin, bulb, bills, puff, sweat, sparkle, question) | add kinds |
| `tools/render.mjs` | Playwright renderer (`frames "0-N"`, stills lists, `RESUME=1`, GPU → SwiftShader fallback) | — |
| `tools/timing.mjs`, `audio.mjs`, `mix.mjs`, `finish.mjs`, `sheet.mjs`, `charsheet.mjs` | timing, sound, mix, encode+QA, contact sheets, cast test | `audio.mjs` cue table per story |

### 4.1 Timing
```
node tools/timing.mjs voice.wav script.txt      # --noise -38 --min 0.18 by default
```
ffmpeg silencedetect → speech segments → DP alignment of script phrases (split at . ! ? and line breaks) by syllables vs duration, preferring phrase ends at real pauses. Writes `web/timing.js` (`TOTAL`, `PHRASES[{text,a,b,on,off}]`, `WORDS`) and `work/phrases.json`. Check the printed table: each phrase's `on` should sit at a pause end. If there are fewer segments than phrases it warns and splits by syllables: lower `--min` (0.12) or `--noise` (−45). Claude cannot hear audio: with no script, ask for it.
Total frames = round(duration × 30). Phrase `a` = onset − 3 frames (first = 0).

### 4.2 Shot plan (write it before code)
One row per shot: frames, words, set, light, camera move, characters/poses/expressions, fx and SFX cue.
- Frame 0 is already the hook image. Usually one shot per phrase; merge tiny phrases.
- Illustrate every sentence literally; props carry the jokes.
- Vary sizes: hook MCU → wide reveal → insert on the key object → two-shot → reaction close-up → environment move for the payoff.
- Light for beats: `day` normal, `golden`/`room` for decline or intrigue, `night` for explanation/consequence. A time jump gets a 6-frame white flash.
- Place changes get a 7-frame crossfade (`XFADE` in story.js) where the outgoing shot keeps moving; hard cut only for the sting.
- The twist line gets a sting (music stops, low hit, push-in with 3° roll). The last shot's physical payoff lands on the final word.
- Easiest workflow (used by the example): author the story on a fixed draft timeline (`OLD` frames per phrase), then `warp()` maps it onto the voice's phrase starts from timing.js. Re-recording the voice then only needs `timing.mjs` + re-render.

### 4.3 World (`web/world.js`)
Build from primitives with painted textures: `tbox` (constant texel density), `add`, `toon` (2-step gradient), `texR`, `shaft` (additive light beam, never inked). Sets live far apart (e.g. x = 0, ±1000) and only the shot's set is visible. Fog = horizon colour.
- Set pieces are pivoted groups driven by 0..1 progress in `world(f, anim)` (eased, staggered, spring overshoot).
- Signs: `MeshBasicMaterial` (unlit) so they stay readable; size the font to the texture (`P.sign` does not shrink text: "VENDE-SE" at 150 px overflowed a 768 px canvas).
- Keep one big landmark's signs from overlapping (move or hide a banner when a new tag hangs in the same place).

### 4.4 Cast (`web/castx.js` → `node tools/build-toon.mjs`)
Measured proportions (from the reference study): 3.5 head-heights, bean head h/w ≈ .94, stick limbs ≈ .055 head width in a darkened jacket colour, ink-dot hands, plum ink `#241726`, thick-thin outline weighted away from the light, no catchlights, no blush (except story-motivated embarrassment). Card = 1.35 × 2.25 m, design canvas 600 × 1000, soles at y = 975, head centre ≈ 1.5 m.
- Spec fields: `who, face, arms:[left,right], blink, look, prop, stamped, blush, walk, squash, noHat`.
- Poses (`POSES`, offsets from the shoulder in head-heights, `f` = hand in front): hang, hip, point, up2, hold, holdHigh, give, face, chin, shrug, stamp, stampDown, wave. Add new ones there.
- Faces: Pen set (neutral, stern, grin, laugh, whistle, nervous, shock, relief, dazed, pained, smile…) + sly, smirk, doubt, greedy, worried, embarrassed, sad, idea.
- Hats: bowler, beret, tophat, cap, hair, bald; extras: monocle, glasses, beard, apron, tie, bow tie. Props: newspaper, document (+stamp), briefcase, envelope; add more in `drawProp` using the hand points.
- Render `node tools/charsheet.mjs stills/chars.png` (edit `web/charsheet.html`) and look at it before using new designs.
- Cards turn on yaw only, get a contact blob (~0.95 × 0.38 m) and an alpha-tested shadow, and are never inked by the world pass. Card keys come from rounded values so canvases redraw only on visible change.

### 4.5 Motion
- Cameras: `camKeys(keys, f)` with smootherstep glides (18-45 f) or `e:'out'` bursts; every hold creeps (no static ≥ 4 f; push-ins 0.15-0.35 %/f); 3-5° rolls on drama; `kick()` 7-frame flip-shakes on impacts.
- Characters never freeze: `idle()` bob/roll on every card, `blinkAt()` every ~3 s for 4 f, spring overshoot on gestures, walk bob 3-7 %.
- Secondary motion: flag, swinging tags, water scroll, chandelier sway, falling coins/bills, sweat drops.
- Lens: DOF `{focus, amt}` per shot: close-ups 9-12 px, mediums 3-6, wides 0; focus on the eyes; racks ~14 f.

### 4.6 Look check (before the full render)
`node tools/render.mjs stills/a "15,100,…"` (shot middles, transitions, key actions) then `node tools/sheet.mjs stills/a stills/sheet_a.jpg 8`. Look at it and fix:
- Narrow frame: half-width = d·tan(hfov/2), hfov = 2·atan(tan(vfov/2)·0.5625); at 4 m / fov 40 that is ±0.8 m. Stage characters in depth; check nobody is cut off (a 4.7 m shot with the subject 1.1 m off-centre loses him).
- Faces: a hand raised to the head must be drawn after the head (`up2`, `face` are front poses).
- Close-ups after a cast change: the Pen cast has a smaller head than chunky cards, so re-aim MCU cameras at the head (≈1.5 m) and come ~30 % closer.
- Bars/rails across faces, cameras inside geometry, props < 2 m from the lens, mirrored or overflowing text.
- `world()` gets the story frame `S.f`: never warp it twice (tags vanished once because of that).
Send the sheet to the user with a one-line shot summary, then start the full render.

### 4.7 Sound
Edit the cue table in `tools/audio.mjs` (frames are story frames; `T()` maps them onto the voice). Music: sneaky 1920s pizzicato march (kick/brush snare, plucked bass, off-beat stabs, clarinet melody, brass pad) that stops at the twist, then a low drone and a 3-note button on the last word. SFX synths: whoosh, ting, thunk, low hit, clank, step, flutter, boing, pop.
```
node tools/audio.mjs            # out/music.wav, out/sfx.wav (TOTAL from web/timing.js)
node tools/mix.mjs voice.wav    # out/premix.wav; prints music −6.0 dB vs voice, SFX ≤ −6 dB, peak ≤ 0.7x
```
Lock picture timing before sound; any timing change means re-running audio + mix.

### 4.8 Render + finish
```
node tools/render.mjs frames "0-<TOTAL-1>"     # Bash run_in_background; RESUME=1 resumes; GL=swiftshader forces CPU
node tools/finish.mjs "Title" frames out/premix.wav
```
finish: one linear gain to −14 LUFS + limiter (true peak ≤ −1 dBFS), H.264 CRF 17 + AAC 192k, QA for frozen spans ≥ 0.4 s and black frames, `out/qa_sheet.jpg`. Look at the sheet; fix any freeze/black. Deliver with SendUserFile plus a few lines per shot; offer captions on/off, tweaks, or the next idea.

## Look targets (measured on 20 reference shorts; numbers, not adjectives)
- Format: voice starts at frame 1-4, no intro/outro; 3.5-4.1 words/s; loudness −14 LUFS; bed 5-10 dB under speech.
- Captions when asked in reference style (`'word'`): one word at a time, white heavy sans, thin near-black outline, lower-middle, hard swaps.
- Ink: near-black `#0b0a0c`, ~3-5 px at 1080 wide, silhouettes/depth jumps/creases only, fades 140-520 m; cards never inked by the world.
- Colour: day median luma ~.57, no crushed blacks, sky top ~#5e93d9; golden = peach horizon with violet-blue shadows (never brown); night = blue with a moonbeam.
- Depth: DOF on about a third of screen time, wides sharp; fog = horizon colour.
- Camera: mostly glides and creeping holds; hard cuts rare (0-1 per video); place changes by crossfade, whip or fly-through; rolls 4-5°.
- Light pools: window/moon shafts that also tint the characters.

## Engine gotchas
- Render targets are HalfFloat linear; the final pass ends with `#include <colorspace_fragment>`.
- Normal/depth pass swaps materials per mesh: world → normal + view depth (alpha-tested lattices keep their holes), cards/fx → negative depth marker (ink skips them), blobs/clouds/shafts hidden, sky = alpha 0 → far.
- Ink only on the near side of depth jumps; card pixels never get world ink.
- DOF: 48-tap gather with a per-sample CoC test (no foreground bleed).
- Shadow camera is centred on each shot's action (`lf: {c, span}`).
- Crossfades render two full states per frame (7 frames per transition), so they cost a little render time.
- Headless Chromium flags: Windows `--use-angle=d3d11`, macOS `--use-angle=metal`, Linux `--use-angle=gl`; fallback `--use-angle=swiftshader --enable-unsafe-swiftshader` (3-10 s/frame).
- `node:module.stripTypeScriptTypes` only supports `mode: 'strip'` on Node 26.

## Credits
`kit/web/toonbase.js` is toon.ts from github.com/mromidev/claude-animated-shorts (MIT, © 2026 Mr omi), types stripped; `kit/web/three.module.js` is three.js r160 (MIT). Licences in `kit/LICENSE-toon.txt` and `kit/LICENSE-three.txt`. The reference measurements above come from that repository's reports; its reference frames are private study material and are not included.
