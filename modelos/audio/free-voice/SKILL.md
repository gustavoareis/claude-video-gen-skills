---
name: free-voice
description: Make voiceovers, narrations and spoken audio (WAV) for free with Google Gemini TTS, and design or pick custom voices. Use whenever the user asks for a voice, voiceover, narração, locução, áudio falado, TTS, or says "pick a voice" / "escolher voz".
---

# free-voice

Free Google Gemini text-to-speech via `voice.py` in this folder (Python standard library only).
Run it as `python "~/.claude/skills/free-voice/voice.py" <command>` (expand `~` to the user's home).
API keys live in `key.txt` (Google, one per line) and `elevenlabs_key.txt` (fallback). Never print, cat or log them
(`voice.py keys` and `voice.py el-credits` check them safely).

## First-time setup (if `key.txt` is missing or empty)
Requires Python 3 and Claude Code (the script calls Google's API from the user's machine).
1. This folder must be at `~/.claude/skills/free-voice/` (copy it there if not).
2. Open https://aistudio.google.com/apikey in the user's browser and an empty `key.txt` here in a text editor.
   Tell the user, in 3 short steps: sign in, click "Create API key", paste the key into `key.txt` and save.
   Keys starting with `AIza` or `AQ.` are both fine. Do not create the key yourself and never echo it.
3. Check it with `python voice.py keys` (free, no quota). Then run the "Pick a voice" flow below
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
  Never call once per sentence: the free quota is about 10 requests per model per day per account.
- Save output in the user's current project/folder with a descriptive name unless they say otherwise.
- After it runs, tell the user in one line which voice and model were used (the script prints it).

## Writing the text
- The text is read literally. Put direction in `--style` (a few words: "tired", "animado", "sussurrando").
- Inline tags in ANGLE brackets: `<sigh>` `<laugh>` `<chuckle>` `<breath>` `<whispers>` `<gasp>` `<short pause>` `<long pause>`.
- Write numbers, dates and symbols as words ("dois mil e vinte e seis", not "2026").
- Portuguese works well; the voices are multilingual.

## Keys (several Google accounts)
`key.txt` takes one key per line, from the user's own Google accounts (the user uses paid accounts for the
extra keys). Optional label per line: `trabalho = CHAVE`; lines or text after `#` are comments. Unlabeled keys
are shown as "chave 1", "chave 2"… in file order.
- To add a key: open `key.txt` in an editor for the user and let them paste it on a new line. Never ask them to
  paste a key in the chat, never read the file aloud. Then run `python voice.py keys` (shows ok/error per key).
- On a limit (HTTP 429) or a rejected key, the script moves to the next key by itself and says so on stderr.
- Own voices belong to the account (key) that created them: `design --key N` picks the account (default 1).
  `voices.json` remembers the owner and `say` tries that key first. If that account is exhausted, the voice
  usually cannot be used from another account; suggest a studio/catalog voice or the ElevenLabs fallback.

## Quota and models
Order: gemini-3.8-flash-tts → gemini-3.8-flash-lite-tts → gemini-3.1-flash-tts-preview → gemini-2.5-flash-preview-tts.
Each model is tried on EVERY key before dropping to a weaker model (best quality first).
Each model has its own daily quota per Google project (free tier ~10/day; paid accounts much more; resets at
midnight Pacific). On HTTP 429 the script waits if under a minute, otherwise marks that key+model as used up
in `usage.json` and moves on. Own voices (`voice_…`) only work on the 3.8 models.
`python voice.py usage` shows today's generations and what is exhausted, per key.

## Fallback: ElevenLabs (when `say` exits with code 3 / prints `COTA_ESGOTADA`)
Every Gemini key and model is exhausted. Do not retry `say`. Use the ElevenLabs API through `voice.py`.
It saves the file locally, no browser needed. Keys: `elevenlabs_key.txt`, one per line (optional `nome = CHAVE`),
from the user's own accounts (the extra ones are paid accounts). Never print them; `voice.py el-credits` shows
the balance of each account. `el-say` skips accounts without enough credits and, if an account refuses
(no credits, rate limit, plan restriction, invalid key, voice not in that account), continues on the next one.
1. Tell the user in one line that the Gemini quotas ran out. Run `voice.py el-say ... ` WITHOUT `--yes` first:
   it prints the estimated credits and the balance per account, and generates nothing. Ask with AskUserQuestion:
   **Gerar com o ElevenLabs (~N créditos, restam M)** or **Esperar a cota renovar** (meia-noite do Pacífico).
2. Voice: if the chosen favorite already has an ElevenLabs voice linked (`el-map`), `el-say --voice "<favorita>"`
   uses it. If not, run `voice.py el-voices --gender <g>`, pick the closest voice to the favorite's description,
   say which one, and link it so next time is the same: `voice.py el-map "<favorita>" <VOICE_ID> --label "<Nome>"`.
   On the free ElevenLabs plan only premade/own voices work via the API (library voices give HTTP 402);
   `el-voices` already hides library voices (`--all` shows them; `--key N` lists another account).
   Premade voices have the same id in every account, so they survive an account switch; prefer them when mapping.
   Voices created inside one ElevenLabs account only exist there.
3. Generate the whole text in ONE call after the user said yes:
   `voice.py el-say --file <texto> --voice "<favorita ou VOICE_ID>" --out voice.wav --yes [--speed 1.1]`
   Default model `eleven_multilingual_v2` (best for pt-BR). `--speed` (0.7–1.2) exists here, unlike Gemini.
   Gemini `<tags>` are stripped automatically. If the plan has no PCM it saves an .mp3 instead (path printed).
4. Exit code 4 / `SEM_CREDITOS`: no account has enough credits (or all refused); tell the user and offer to wait
   for the Gemini quota. The output says which account was used (`conta: ...`); mention it in one line.
If `elevenlabs_key.txt` is missing or empty, say so: the user creates a key at elevenlabs.io (Developers → API Keys,
permission Text to Speech; allowing "User read" lets the script see the balance) and pastes it on a new line of
that file opened in a text editor (never in the chat). Then run `voice.py el-credits` to check every key.
Note once to the user: the free ElevenLabs plan has no commercial license (attribution required).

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
