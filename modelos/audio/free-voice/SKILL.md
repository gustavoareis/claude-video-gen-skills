---
name: free-voice
description: Make voiceovers, narrations and spoken audio (WAV) for free with Google Gemini TTS, and design or pick custom voices. Use whenever the user asks for a voice, voiceover, narração, locução, áudio falado, TTS, or says "pick a voice" / "escolher voz".
---

# free-voice

Free Google Gemini text-to-speech via `voice.py` in this folder (Python standard library only).
Run it as `python "~/.claude/skills/free-voice/voice.py" <command>` (expand `~` to the user's home).
The API key lives in `key.txt` here. Never print, cat or log it.

## First-time setup (if `key.txt` is missing or empty)
Requires Python 3 and Claude Code (the script calls Google's API from the user's machine).
1. This folder must be at `~/.claude/skills/free-voice/` (copy it there if not).
2. Open https://aistudio.google.com/apikey in the user's browser and an empty `key.txt` here in a text editor.
   Tell the user, in 3 short steps: sign in, click "Create API key", paste the key into `key.txt` and save.
   Keys starting with `AIza` or `AQ.` are both fine. Do not create the key yourself and never echo it.
3. Check it with `python voice.py list --limit 3` (free, no quota). Then run the "Pick a voice" flow below
   so the user has some favorites.
`usage.json`, `voices.json`, `voices.html` and `config.json` are created on use; they are personal, not shipped.

## ALWAYS ask which voice first
There is NO default voice. Before every voiceover, run `python voice.py voices` and ask the user which voice to use
(AskUserQuestion with the favorites as options; they can also name any studio/catalog voice or ask for a new one).
Mention they can listen to samples in `voices.html` in this folder. Only skip asking if they already named a voice
in the request. `voice.py say` without `--voice` fails on purpose.

## Make a voiceover
```
python voice.py say --file roteiro.txt --voice "Narrador Profundo" --out narracao.wav --open
python voice.py say "Olá, tudo bem?" --voice Kore --style "calmo e acolhedor" --open
```
- `--voice` is required. It accepts a studio name
  (Kore, Puck, Charon…), an own voice's name from `voices.json`, or a `voice_…` id.
- Put the WHOLE script in ONE call. The script itself splits only above ~1,500 words.
  Never call once per sentence: the free quota is about 10 requests per model per day.
- Save output in the user's current project/folder with a descriptive name unless they say otherwise.
- After it runs, tell the user in one line which voice and model were used (the script prints it).

## Writing the text
- The text is read literally. Put direction in `--style` (a few words: "tired", "animado", "sussurrando").
- Inline tags in ANGLE brackets: `<sigh>` `<laugh>` `<chuckle>` `<breath>` `<whispers>` `<gasp>` `<short pause>` `<long pause>`.
- Write numbers, dates and symbols as words ("dois mil e vinte e seis", not "2026").
- Portuguese works well; the voices are multilingual.

## Quota and models
Order: gemini-3.8-flash-tts → gemini-3.8-flash-lite-tts → gemini-3.1-flash-tts-preview → gemini-2.5-flash-preview-tts.
Each model has its own free daily quota (per Google project, resets at midnight Pacific).
`usage.json` tracks it; on HTTP 429 the script waits if under a minute, otherwise moves to the next model.
Own voices (`voice_…`) only work on the 3.8 models. `python voice.py usage` shows what is left.

## Voices
- 30 studio voices: Zephyr bright, Puck upbeat, Charon informative, Kore firm, Fenrir excitable, Leda youthful,
  Orus firm, Aoede breezy, Callirrhoe easy-going, Autonoe bright, Enceladus breathy, Iapetus clear, Umbriel easy-going,
  Algieba smooth, Despina smooth, Erinome clear, Algenib gravelly, Rasalgethi informative, Laomedeia upbeat,
  Achernar soft, Alnilam firm, Schedar even, Gacrux mature, Pulcherrima forward, Achird friendly,
  Zubenelgenubi casual, Vindemiatrix gentle, Sadachbia lively, Sadaltager knowledgeable, Sulafat warm.
- More: `python voice.py list --search "deep" --lang pt-BR`.
- Own voice from a description (free, does not use the 10/day):
  `python voice.py design --name Narrador --gender male --lang pt-BR --desc "1-2 sentences: age, timbre, accent, delivery" --trim 12`
  Saves name→id in `voices.json`, a preview WAV, and adds it to the favorites automatically (`--no-fav` to skip).
  Delete with `python voice.py delete Narrador` (also removes it from the favorites).
- Favorites (names + short descriptions) live in `config.json`: `voice.py voices`, `voice.py fav add|remove NOME`.

## "Pick a voice" flow
1. Ask in one line what they want (e.g. "narrador grave e calmo").
2. Design 3 own voices from 3 different fitting descriptions (`design ... --trim 12 --preview <scratch>/a.wav`).
3. Pick 2 fitting studio voices; one short sample each with `say ... --model gemini-2.5-flash-preview-tts --trim 12`
   (keeps the good models' quota free; if that model fails, drop `--model`).
4. Write a candidates JSON `[{"name","kind","desc","file"}]` and run `python voice.py page cand.json --open`
   (builds `voices.html` here with players and "Escolher" buttons). Wait for the user's answer.
5. The designed voices are already favorites: `delete` the ones they reject (that also unfavorites them).
   Add studio/catalog voices they like with `voice.py fav add NOME --kind K --desc D`.
   When rebuilding `voices.html`, include previous favorites too so it stays a full sample library.

Note for the user (mention once): Google's free tier may use the submitted text to improve its products, so nothing private.
