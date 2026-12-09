#!/usr/bin/env python3
"""free-voice: free Google Gemini TTS from the command line (standard library only).

Commands
  say      Make a voiceover:   voice.py say "texto" [--voice V] [--style S] [--out f.wav] [--open]
                               voice.py say --file roteiro.txt ...
  design   New voice from a description (free, preview saved, added to favorites unless --no-fav):
                               voice.py design --name NOME --desc "..." [--gender male|female] [--lang pt-BR] [--preview f.wav]
  list     Browse voices:      voice.py list [--search texto] [--lang pt-BR] [--type prebuilt|prompted] [--limit 50]
  delete   Delete own voice:   voice.py delete voice_xxx
  voices   List favorite voices (there is NO default voice: always pass --voice)
  fav      Manage favorites:   voice.py fav add NOME [--kind K] [--desc D] | voice.py fav remove NOME
  usage    Show today's quota use per key and model
  keys     Check every key in key.txt (never prints the keys)
  page     Build voices.html from a candidates JSON:  voice.py page candidates.json [--open]
  trim     Cut a WAV:          voice.py trim in.wav out.wav --seconds 12

ElevenLabs fallback (paid credits, key in elevenlabs_key.txt):
  el-say      voice.py el-say --file roteiro.txt --voice NOME_OU_ID [--out f.wav] [--speed 1.1] [--yes]
  el-voices   voice.py el-voices [--search texto] [--gender male|female]
  el-map      Link a favorite to an ElevenLabs voice:  voice.py el-map "Narrador Profundo" VOICE_ID
  el-credits  Show remaining ElevenLabs credits for every key in elevenlabs_key.txt (one key per line;
              el-say moves to the next account when one runs out of credits or refuses)

API keys: key.txt next to this file, ONE KEY PER LINE (optional label: `nome = CHAVE`; `#` starts a comment).
GEMINI_API_KEY, if set, is tried first. Keys are never printed. When a key hits its limit (HTTP 429) or fails,
the next key is tried; each model is tried on every key before falling back to a weaker model.
Exit code 3 = every key and model is exhausted (fallback: ElevenLabs, see SKILL.md).
"""
import argparse
import base64
import datetime as dt
import hashlib
import io
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
import wave

HERE = os.path.dirname(os.path.abspath(__file__))
KEY_FILE = os.path.join(HERE, "key.txt")
CONFIG_FILE = os.path.join(HERE, "config.json")
USAGE_FILE = os.path.join(HERE, "usage.json")
VOICES_FILE = os.path.join(HERE, "voices.json")
EL_KEY_FILE = os.path.join(HERE, "elevenlabs_key.txt")
EL_BASE = "https://api.elevenlabs.io"
EL_MODEL = "eleven_multilingual_v2"
BASE = "https://generativelanguage.googleapis.com/v1beta"

# Fallback order. Each model has its own free daily quota (per Google project).
MODELS = [
    "gemini-3.8-flash-tts",
    "gemini-3.8-flash-lite-tts",
    "gemini-3.1-flash-tts-preview",
    "gemini-2.5-flash-preview-tts",
]
# Models that accept designed voices (voice_... ids).
CUSTOM_VOICE_MODELS = {"gemini-3.8-flash-tts", "gemini-3.8-flash-lite-tts"}
MAX_WORDS = 1500           # per request (~10 min of audio)

STUDIO_VOICES = {
    "Zephyr": "Bright", "Puck": "Upbeat", "Charon": "Informative", "Kore": "Firm",
    "Fenrir": "Excitable", "Leda": "Youthful", "Orus": "Firm", "Aoede": "Breezy",
    "Callirrhoe": "Easy-going", "Autonoe": "Bright", "Enceladus": "Breathy",
    "Iapetus": "Clear", "Umbriel": "Easy-going", "Algieba": "Smooth", "Despina": "Smooth",
    "Erinome": "Clear", "Algenib": "Gravelly", "Rasalgethi": "Informative",
    "Laomedeia": "Upbeat", "Achernar": "Soft", "Alnilam": "Firm", "Schedar": "Even",
    "Gacrux": "Mature", "Pulcherrima": "Forward", "Achird": "Friendly",
    "Zubenelgenubi": "Casual", "Vindemiatrix": "Gentle", "Sadachbia": "Lively",
    "Sadaltager": "Knowledgeable", "Sulafat": "Warm",
}


# ---------------------------------------------------------------- small helpers
def die(msg, code=1):
    print(f"ERRO: {msg}", file=sys.stderr)
    sys.exit(code)


def load_json(path, default):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return default


def save_json(path, data):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


EXIT_EXHAUSTED = 3


def load_keys():
    """List of dicts {label, id, key}. id is a short hash, safe to store; the key itself is never printed."""
    raw = []
    env = os.environ.get("GEMINI_API_KEY", "").strip()
    if env:
        raw.append(("env GEMINI_API_KEY", env))
    try:
        with open(KEY_FILE, encoding="utf-8-sig") as f:
            lines = f.read().splitlines()
    except OSError:
        lines = []
    n = 0
    for line in lines:
        line = line.split("#", 1)[0].strip()
        if not line:
            continue
        n += 1
        label, key = f"chave {n}", line
        if "=" in line:
            left, right = (x.strip() for x in line.split("=", 1))
            if left and right:
                label, key = left, right
        raw.append((label, key))
    keys, seen = [], set()
    for label, key in raw:
        if key in seen:
            continue
        seen.add(key)
        keys.append({"label": label, "key": key, "id": hashlib.sha256(key.encode()).hexdigest()[:10]})
    if not keys:
        die(f"Nenhuma API key. Cole suas chaves em {KEY_FILE}, uma por linha.")
    return keys


def pick_key(index=None, key_id=None):
    keys = load_keys()
    if key_id:
        for k in keys:
            if k["id"] == key_id:
                return k
        die("a chave dona dessa voz não está mais no key.txt")
    i = (index or 1) - 1
    if not 0 <= i < len(keys):
        die(f"--key {index}: só existem {len(keys)} chave(s)")
    return keys[i]


def request(method, path, body=None, timeout=600, key=None):
    """Returns (status, parsed_json_or_text). Never raises on HTTP errors."""
    key = key or pick_key()
    data = json.dumps(body).encode("utf-8") if body is not None else None
    req = urllib.request.Request(BASE + path, data=data, method=method)
    req.add_header("x-goog-api-key", key["key"])
    if data is not None:
        req.add_header("Content-Type", "application/json")
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            raw = r.read()
            status = r.status
    except urllib.error.HTTPError as e:
        raw, status = e.read(), e.code
    except urllib.error.URLError as e:
        die(f"Falha de rede: {e.reason}")
    text = raw.decode("utf-8", "replace")
    try:
        return status, json.loads(text) if text else {}
    except ValueError:
        return status, text


def err_text(resp):
    if isinstance(resp, dict):
        e = resp.get("error", resp)
        if isinstance(e, dict):
            return e.get("message") or json.dumps(e)[:500]
    return str(resp)[:500]


def find_audio(obj):
    """Return the last base64 audio string found in an Interactions response."""
    found = []

    def walk(o):
        if isinstance(o, dict):
            if o.get("type") == "audio" and isinstance(o.get("data"), str):
                found.append(o["data"])
            for v in o.values():
                walk(v)
        elif isinstance(o, list):
            for v in o:
                walk(v)

    walk(obj)
    if not found and isinstance(obj, dict):
        oa = obj.get("output_audio") or {}
        if isinstance(oa, dict) and oa.get("data"):
            found.append(oa["data"])
    return found[-1] if found else None


def to_wav_bytes(audio):
    """Google normally returns a WAV; wrap raw 24 kHz PCM if not."""
    if audio[:4] == b"RIFF":
        return audio
    buf = io.BytesIO()
    with wave.open(buf, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(24000)
        w.writeframes(audio)
    return buf.getvalue()


def join_wavs(parts, out_path, gap_s=0.4):
    params, frames = None, []
    for p in parts:
        with wave.open(io.BytesIO(p), "rb") as w:
            params = params or w.getparams()
            frames.append(w.readframes(w.getnframes()))
    silence = b"\x00" * int(params.framerate * gap_s) * params.sampwidth * params.nchannels
    with wave.open(out_path, "wb") as w:
        w.setparams(params)
        w.writeframes(silence.join(frames))


def trim_wav(src_bytes, out_path, seconds):
    with wave.open(io.BytesIO(src_bytes), "rb") as w:
        params = w.getparams()
        frames = w.readframes(min(w.getnframes(), int(w.getframerate() * seconds)))
    with wave.open(out_path, "wb") as w:
        w.setparams(params)
        w.writeframes(frames)


def wav_seconds(path):
    with wave.open(path, "rb") as w:
        return w.getnframes() / float(w.getframerate())


def open_file(path):
    try:
        if sys.platform == "win32":
            os.startfile(path)  # noqa
        elif sys.platform == "darwin":
            os.system(f'open "{path}"')
        else:
            os.system(f'xdg-open "{path}" >/dev/null 2>&1 &')
    except OSError:
        pass


# ---------------------------------------------------------------- quota tracking
def pacific_today():
    return (dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=8)).strftime("%Y-%m-%d")


def load_usage():
    u = load_json(USAGE_FILE, {})
    if u.get("date") != pacific_today():
        u = {"date": pacific_today(), "counts": {}, "blocked_until": {}}
    u.setdefault("counts", {})
    u.setdefault("blocked_until", {})
    return u


def slot(key, model):
    return f"{key['id']}|{model}"


def available(u, key, model):
    for name in (slot(key, model), slot(key, "*")):
        until = u["blocked_until"].get(name)
        if until and time.time() < until:
            return False
    return True


def block(u, name, seconds):
    u["blocked_until"][name] = time.time() + seconds
    save_json(USAGE_FILE, u)


def is_key_problem(status, text):
    t = text.lower()
    return status in (401, 403) or "api key" in t or "api_key" in t or "billing" in t or "permission" in t


def parse_retry_seconds(resp):
    """Find a retry delay in a 429 answer ('retryDelay': '17s' or 'retry in 18h30m5s')."""
    txt = json.dumps(resp) if not isinstance(resp, str) else resp
    m = re.search(r'"retryDelay"\s*:\s*"([\d.]+)s"', txt)
    if m:
        return float(m.group(1))
    m = re.search(r"retry in ((?:[\d.]+\s*[hms]\s*)+)", txt, re.I)
    if m:
        total = 0.0
        for n, unit in re.findall(r"([\d.]+)\s*([hms])", m.group(1).lower()):
            total += float(n) * {"h": 3600, "m": 60, "s": 1}[unit]
        return total
    return None


# ---------------------------------------------------------------- core TTS
def resolve_voice(name):
    """Accept a studio name, a saved own-voice display name, or a voice_... id."""
    if not name:
        favs = ", ".join(f["name"] for f in load_json(CONFIG_FILE, {}).get("favorites", []))
        die("escolha uma voz com --voice (não há voz padrão). Favoritas: " + (favs or "nenhuma"))
    for disp, info in load_json(VOICES_FILE, {}).items():
        if disp.lower() == name.lower():
            return info["id"] if isinstance(info, dict) else info
    for studio in STUDIO_VOICES:
        if studio.lower() == name.lower():
            return studio
    return name  # voice_... id or extended-library id


def voice_owner(vid):
    """Key id that created this own voice (None = first key, for voices saved before multi-key)."""
    for info in load_json(VOICES_FILE, {}).values():
        if isinstance(info, dict) and info.get("id") == vid:
            return info.get("key")
    return None


def tts_once(text, voice, style, model, key):
    content = {"type": "text", "text": text}
    if style:
        content["annotations"] = [{"type": "speech_metadata", "style": style}]
    body = {
        "model": model,
        "input": [{"type": "user_input", "content": [content]}],
        "response_format": {"type": "audio"},
        "generation_config": {"speech_config": [{"voice": voice}]},
    }
    return request("POST", "/interactions", body, key=key)


def synthesize(text, voice, style=None, models=None):
    """One request, trying each model on every key before a weaker model.
    Returns (wav_bytes, model_used, key_label). Exits with code 3 if everything is exhausted."""
    u = load_usage()
    keys = load_keys()
    candidates = models or MODELS
    if voice.startswith("voice_"):
        candidates = [m for m in candidates if m in CUSTOM_VOICE_MODELS]
        owner = voice_owner(voice) or keys[0]["id"]
        keys = sorted(keys, key=lambda k: k["id"] != owner)  # owner key first, others may not know the voice
    errors = []
    for model in candidates:
        for key in keys:
            if not available(u, key, model):
                continue
            st = style
            for attempt in range(3):
                status, resp = tts_once(text, voice, st, model, key)
                if status == 200:
                    audio_b64 = find_audio(resp)
                    if not audio_b64:
                        errors.append(f"{key['label']}/{model}: resposta sem áudio")
                        break
                    u["counts"][slot(key, model)] = u["counts"].get(slot(key, model), 0) + 1
                    save_json(USAGE_FILE, u)
                    return to_wav_bytes(base64.b64decode(audio_b64)), model, key["label"]
                msg = err_text(resp)
                if status == 429:
                    wait = parse_retry_seconds(resp)
                    if wait is not None and wait <= 60 and attempt < 2:
                        print(f"  limite por minuto ({key['label']}, {model}), aguardando {int(wait)+1}s...", file=sys.stderr)
                        time.sleep(wait + 1)
                        continue
                    block(u, slot(key, model), wait or 24 * 3600)
                    print(f"  {key['label']}: cota de {model} esgotada, tentando a próxima", file=sys.stderr)
                    errors.append(f"{key['label']}/{model}: cota esgotada")
                    break
                if status == 400 and st and "annotation" in msg.lower() and attempt < 2:
                    st = None  # older models reject speech_metadata: retry without style
                    continue
                if voice.startswith("voice_") and key["id"] != (voice_owner(voice) or keys[0]["id"]) and status in (400, 403, 404):
                    errors.append(f"{key['label']}: voz pertence a outra conta")
                    break
                if is_key_problem(status, msg):
                    block(u, slot(key, "*"), 6 * 3600)
                    print(f"  {key['label']}: chave recusada (HTTP {status}), pulando", file=sys.stderr)
                    errors.append(f"{key['label']}: HTTP {status}: {msg[:120]}")
                    break
                errors.append(f"{key['label']}/{model}: HTTP {status}: {msg[:120]}")
                break  # 404/400/5xx -> next key/model
    print("COTA_ESGOTADA: nenhuma chave/modelo conseguiu gerar.", file=sys.stderr)
    for e in errors[-8:]:
        print(f"  - {e}", file=sys.stderr)
    sys.exit(EXIT_EXHAUSTED)


def split_text(text, max_words=MAX_WORDS):
    words = text.split()
    if len(words) <= max_words:
        return [text]
    paras = re.split(r"(\n\s*\n)", text)
    chunks, cur = [], ""
    for p in paras:
        if len((cur + p).split()) > max_words and cur.strip():
            chunks.append(cur.strip())
            cur = ""
        if len(p.split()) > max_words:  # huge paragraph: split by sentence
            for s in re.split(r"(?<=[.!?])\s+", p):
                if len((cur + " " + s).split()) > max_words and cur.strip():
                    chunks.append(cur.strip())
                    cur = ""
                cur += " " + s
        else:
            cur += p
    if cur.strip():
        chunks.append(cur.strip())
    return chunks


# ---------------------------------------------------------------- commands
def cmd_say(a):
    if a.file:
        with open(a.file, encoding="utf-8-sig") as f:
            text = f.read()
    elif a.text:
        text = " ".join(a.text)
    else:
        text = sys.stdin.read()
    text = text.strip()
    if not text:
        die("texto vazio")
    voice = resolve_voice(a.voice)
    out = a.out or os.path.join(os.getcwd(), dt.datetime.now().strftime("voiceover-%Y%m%d-%H%M%S.wav"))
    models = [a.model] if a.model else None
    chunks = split_text(text)
    parts, used = [], []
    for i, ch in enumerate(chunks, 1):
        if len(chunks) > 1:
            print(f"  parte {i}/{len(chunks)}...", file=sys.stderr)
        wav, model, key_label = synthesize(ch, voice, a.style, models)
        parts.append(wav)
        used.append(f"{model} ({key_label})")
    if a.trim:
        trim_wav(parts[0], out, a.trim)
    elif len(parts) == 1:
        with open(out, "wb") as f:
            f.write(parts[0])
    else:
        join_wavs(parts, out)
    print(f"OK: {out}")
    print(f"voz: {a.voice} | modelo: {', '.join(sorted(set(used)))} | {wav_seconds(out):.1f}s")
    if a.open:
        open_file(out)


def cmd_design(a):
    body = {"store": True, "voice": {
        "model": a.model or "gemini-3.8-flash-tts", "type": "prompted",
        "display_name": a.name, "gender": a.gender, "language_code": a.lang,
        "prompted": {"input": a.desc}}}
    key = pick_key(a.key)
    status, resp = request("POST", "/voices", body, key=key)
    if status != 200:
        die(f"HTTP {status}: {err_text(resp)}")
    vid = resp.get("id") or resp.get("name", "").split("/")[-1]
    own = load_json(VOICES_FILE, {})
    own[a.name] = {"id": vid, "key": key["id"], "key_label": key["label"]}
    save_json(VOICES_FILE, own)
    print(f"OK: voz '{a.name}' criada ({vid}) na {key['label']}")
    if not a.no_fav:
        desc = a.desc if len(a.desc) <= 110 else a.desc[:107].rstrip() + "..."
        set_favorite(a.name, True, "criada sob medida", desc)
        print("adicionada às favoritas")
    sample = (resp.get("sample_audio") or {}).get("data")
    if sample:
        out = a.preview or os.path.join(os.getcwd(), f"preview-{re.sub(r'\W+', '_', a.name)}.wav")
        raw = to_wav_bytes(base64.b64decode(sample))
        if a.trim:
            trim_wav(raw, out, a.trim)
        else:
            with open(out, "wb") as f:
                f.write(raw)
        print(f"preview: {out}")
        if a.open:
            open_file(out)


def cmd_list(a):
    q = [f"page_size={a.limit}"]
    for k in ("search", "type"):
        if getattr(a, k):
            q.append(f"{k}={urllib.request.quote(getattr(a, k))}")
    if a.lang:
        q.append(f"language_code={urllib.request.quote(a.lang)}")
    status, resp = request("GET", "/voices?" + "&".join(q), key=pick_key(a.key))
    if status != 200:
        die(f"HTTP {status}: {err_text(resp)}")
    for v in resp.get("voices", []):
        print(f"{v.get('id', ''):<28} {v.get('display_name', ''):<26} {v.get('type', ''):<9} "
              f"{v.get('gender', ''):<7} {v.get('language_code', ''):<6} {(v.get('description') or '')[:70]}")


def cmd_delete(a):
    own = load_json(VOICES_FILE, {})
    vid = resolve_voice(a.voice)
    owner = voice_owner(vid)
    status, resp = request("DELETE", f"/voices/{vid}", key=pick_key(key_id=owner) if owner else pick_key())
    if status not in (200, 204):
        die(f"HTTP {status}: {err_text(resp)}")
    vid_of = lambda v: v["id"] if isinstance(v, dict) else v
    for name in [k for k, v in own.items() if vid_of(v) == vid] + [a.voice]:
        set_favorite(name, add=False)
    own = {k: v for k, v in own.items() if vid_of(v) != vid}
    save_json(VOICES_FILE, own)
    print(f"OK: {vid} apagada (e removida das favoritas)")


def cmd_voices(_a):
    favs = load_json(CONFIG_FILE, {}).get("favorites", [])
    if not favs:
        print("Nenhuma favorita. Adicione com: voice.py fav add NOME --desc \"...\"")
    for f in favs:
        print(f"{f['name']:<24} {f.get('kind', ''):<18} {f.get('desc', '')}")
    print(f"\nOuvir amostras: {os.path.join(HERE, 'voices.html')}")


def set_favorite(name, add=True, kind="", desc=""):
    cfg = load_json(CONFIG_FILE, {})
    old = {f["name"].lower(): f for f in cfg.get("favorites", [])}.get(name.lower(), {})
    favs = [f for f in cfg.get("favorites", []) if f["name"].lower() != name.lower()]
    if add:
        favs.append({"name": name, "kind": kind or old.get("kind", ""), "desc": desc or old.get("desc", "")})
    cfg["favorites"] = favs
    save_json(CONFIG_FILE, cfg)


def cmd_fav(a):
    set_favorite(a.voice, a.action == "add", a.kind or "", a.desc or "")
    print(f"OK: {a.voice} {'adicionada às' if a.action == 'add' else 'removida das'} favoritas")


def cmd_usage(_a):
    u = load_usage()
    print(f"dia (Pacífico): {u['date']}  (gerações feitas hoje; 'esgotado' = Google respondeu limite)")
    for k in load_keys():
        print(f"{k['label']}:")
        for m in MODELS:
            flag = "" if available(u, k, m) else "  (esgotado/bloqueado)"
            print(f"  {m:<32} {u['counts'].get(slot(k, m), 0)}{flag}")


def cmd_keys(_a):
    for k in load_keys():
        status, resp = request("GET", "/voices?page_size=1", key=k, timeout=60)
        state = "ok" if status == 200 else f"ERRO HTTP {status}: {err_text(resp)[:100]}"
        print(f"{k['label']:<20} id {k['id']}  {state}")


def cmd_trim(a):
    with open(a.src, "rb") as f:
        trim_wav(f.read(), a.dst, a.seconds)
    print(f"OK: {a.dst}")


# ---------------------------------------------------------------- ElevenLabs fallback
EXIT_NO_CREDITS = 4


def el_keys():
    """ElevenLabs keys, one per line (optional `nome = CHAVE`, `#` comments). Never printed."""
    keys = []
    try:
        with open(EL_KEY_FILE, encoding="utf-8-sig") as f:
            lines = f.read().splitlines()
    except OSError:
        lines = []
    for line in lines:
        line = line.split("#", 1)[0].strip()
        if not line:
            continue
        label, key = f"eleven {len(keys) + 1}", line
        if "=" in line:
            left, right = (x.strip() for x in line.split("=", 1))
            if left and right:
                label, key = left, right
        if key not in (k["key"] for k in keys):
            keys.append({"label": label, "key": key})
    if not keys:
        die(f"Sem chave do ElevenLabs. Cole em {EL_KEY_FILE}, uma por linha.")
    return keys


def el_request(method, path, body=None, timeout=600, raw=False, key=None):
    key = key or el_keys()[0]
    data = json.dumps(body).encode("utf-8") if body is not None else None
    req = urllib.request.Request(EL_BASE + path, data=data, method=method)
    req.add_header("xi-api-key", key["key"])
    if data is not None:
        req.add_header("Content-Type", "application/json")
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            payload, status = r.read(), r.status
    except urllib.error.HTTPError as e:
        payload, status = e.read(), e.code
    except urllib.error.URLError as e:
        die(f"Falha de rede (ElevenLabs): {e.reason}")
    if raw and status == 200:
        return status, payload
    text = payload.decode("utf-8", "replace")
    try:
        return status, json.loads(text) if text else {}
    except ValueError:
        return status, text


def el_err(resp):
    if isinstance(resp, dict):
        d = resp.get("detail", resp)
        if isinstance(d, dict):
            return d.get("message") or d.get("status") or json.dumps(d)[:300]
        return str(d)[:300]
    return str(resp)[:300]


def el_credits(key=None):
    """(remaining, limit) or None if the key cannot read the subscription (restricted key)."""
    status, resp = el_request("GET", "/v1/user/subscription", timeout=60, key=key)
    if status != 200 or not isinstance(resp, dict):
        return None
    limit, used = resp.get("character_limit", 0), resp.get("character_count", 0)
    return max(limit - used, 0), limit


def el_resolve_voice(name):
    """Favorite name with an ElevenLabs mapping -> that voice id; otherwise assume it is an ElevenLabs voice id."""
    for f in load_json(CONFIG_FILE, {}).get("favorites", []):
        if f["name"].lower() == name.lower():
            if f.get("eleven"):
                return f["eleven"], f.get("eleven_name", f["eleven"])
            die(f"'{name}' ainda não tem voz do ElevenLabs ligada. Use: voice.py el-voices e depois "
                f"voice.py el-map \"{name}\" VOICE_ID")
    return name, name


def el_switchable(status, msg):
    """Errors where another account may succeed: no credits, rate limit, plan restriction, bad key, unknown voice."""
    m = msg.lower()
    return status in (401, 402, 403, 429) or "quota" in m or "credit" in m or "voice_not_found" in m \
        or (status in (400, 404) and "voice" in m)


def cmd_el_say(a):
    if a.file:
        with open(a.file, encoding="utf-8-sig") as f:
            text = f.read()
    else:
        text = " ".join(a.text)
    text = re.sub(r"<[^<>]{1,30}>", " ", text)  # drop Gemini-style <tags>
    text = re.sub(r"[ \t]+", " ", text).strip()
    if not text:
        die("texto vazio")
    vid, vname = el_resolve_voice(a.voice)
    model = a.model or EL_MODEL
    cost = len(text) // 2 if "flash" in model or "turbo" in model else len(text)

    # Credits per account; accounts without enough credits go to the end of the line.
    keys, enough, total = el_keys(), [], 0
    for k in keys:
        cr = el_credits(k)
        k["credits"] = cr
        if cr:
            total += cr[0]
        enough.append(cr is None or cr[0] >= cost)
    usable = [k for k, ok in zip(keys, enough) if ok]
    lines = ", ".join(f"{k['label']}: {k['credits'][0] if k['credits'] else '?'}" for k in keys)
    print(f"ElevenLabs: ~{cost} créditos | saldo por conta: {lines}", file=sys.stderr)
    if not usable:
        print("SEM_CREDITOS: nenhuma conta do ElevenLabs tem créditos suficientes para este texto.", file=sys.stderr)
        sys.exit(EXIT_NO_CREDITS)
    if not a.yes:
        die("rode de novo com --yes depois que o usuário aprovar o gasto")

    out = a.out or os.path.join(os.getcwd(), dt.datetime.now().strftime("voiceover-%Y%m%d-%H%M%S.wav"))
    settings = {"stability": a.stability, "similarity_boost": 0.75, "speed": a.speed}
    parts, fmt, used, errors, ki = [], "pcm_24000", [], [], 0
    for ch in split_text(text, 1400):
        body = {"text": ch, "model_id": model, "voice_settings": settings}
        while True:
            if ki >= len(usable):
                print("SEM_CREDITOS: todas as contas do ElevenLabs falharam.", file=sys.stderr)
                for e in errors[-6:]:
                    print(f"  - {e}", file=sys.stderr)
                sys.exit(EXIT_NO_CREDITS)
            key = usable[ki]
            status, resp = el_request("POST", f"/v1/text-to-speech/{vid}?output_format={fmt}", body, raw=True, key=key)
            if status != 200 and fmt.startswith("pcm") and "format" in el_err(resp).lower():
                fmt = "mp3_44100_128"  # plan without PCM: fall back to mp3
                continue
            if status == 200:
                parts.append(resp)
                used.append(key["label"])
                break
            msg = el_err(resp)
            if el_switchable(status, msg):
                print(f"  {key['label']}: HTTP {status} ({msg[:80]}), tentando a próxima conta", file=sys.stderr)
                errors.append(f"{key['label']}: HTTP {status}: {msg[:120]}")
                ki += 1
                continue
            die(f"ElevenLabs HTTP {status}: {msg}")
    if fmt.startswith("pcm"):
        wavs = [to_wav_bytes(p) for p in parts]
        if len(wavs) == 1:
            with open(out, "wb") as f:
                f.write(wavs[0])
        else:
            join_wavs(wavs, out)
        secs = f"{wav_seconds(out):.1f}s"
    else:
        out = os.path.splitext(out)[0] + ".mp3"
        with open(out, "wb") as f:
            f.write(b"".join(parts))
        secs = "mp3"
    print(f"OK: {out}")
    print(f"voz: {vname} (ElevenLabs) | modelo: {model} | conta: {', '.join(dict.fromkeys(used))} | {secs}")
    if a.open:
        open_file(out)


def cmd_el_voices(a):
    q = ["page_size=100"]
    if a.search:
        q.append("search=" + urllib.request.quote(a.search))
    keys = el_keys()
    if not 1 <= a.key <= len(keys):
        die(f"--key {a.key}: só existem {len(keys)} chave(s) do ElevenLabs")
    status, resp = el_request("GET", "/v2/voices?" + "&".join(q), timeout=60, key=keys[a.key - 1])
    if status != 200:
        die(f"ElevenLabs HTTP {status}: {el_err(resp)}")
    for v in resp.get("voices", []):
        lab = v.get("labels") or {}
        if a.gender and lab.get("gender") != a.gender:
            continue
        if v.get("category") == "professional" and not a.all:
            continue  # library voices: blocked by the API on the free plan (HTTP 402)
        desc = " ".join(x for x in (lab.get("gender"), lab.get("age"), lab.get("accent"),
                                    lab.get("description") or lab.get("descriptive"), lab.get("use_case")) if x)
        print(f"{v.get('voice_id'):<22} {v.get('name', '')[:28]:<28} {v.get('category', ''):<11} {desc[:70]}")


def cmd_el_map(a):
    cfg = load_json(CONFIG_FILE, {})
    for f in cfg.get("favorites", []):
        if f["name"].lower() == a.favorite.lower():
            f["eleven"] = a.voice_id
            if a.label:
                f["eleven_name"] = a.label
            save_json(CONFIG_FILE, cfg)
            print(f"OK: {f['name']} -> ElevenLabs {a.label or a.voice_id}")
            return
    die(f"'{a.favorite}' não está nas favoritas")


def cmd_el_credits(_a):
    for k in el_keys():
        cr = el_credits(k)
        if cr:
            print(f"{k['label']:<16} restam {cr[0]} de {cr[1]} créditos")
            continue
        status, resp = el_request("GET", "/v2/voices?page_size=1", timeout=60, key=k)
        state = "chave ok (sem permissão para ver o saldo)" if status == 200 else f"ERRO HTTP {status}: {el_err(resp)[:100]}"
        print(f"{k['label']:<16} {state}")


PAGE = """<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Escolha sua voz</title>
<style>
body{font-family:system-ui,sans-serif;max-width:720px;margin:40px auto;padding:0 20px;background:#faf9f7;color:#1d1d1f}
h1{font-size:22px;margin-bottom:4px}p.sub{color:#666;margin-top:0}
.card{background:#fff;border:1px solid #e5e2dc;border-radius:12px;padding:16px 18px;margin:14px 0}
.top{display:flex;justify-content:space-between;align-items:center;gap:12px}
.name{font-weight:600;font-size:17px}.tag{font-size:12px;color:#8a6d3b;background:#f6efe2;border-radius:6px;padding:2px 8px;margin-left:8px}
.desc{color:#555;font-size:14px;margin:6px 0 10px}audio{width:100%}
button{background:#1d1d1f;color:#fff;border:0;border-radius:8px;padding:8px 16px;cursor:pointer;font-size:14px}
button.ok{background:#2e7d32}
</style></head><body><h1>Escolha sua voz</h1><p class="sub">Ouça e clique em <b>Escolher</b>. O nome é copiado; cole na conversa com o Claude.</p>
__CARDS__
<script>
document.querySelectorAll('button[data-n]').forEach(b=>b.onclick=()=>{navigator.clipboard.writeText(b.dataset.n);
document.querySelectorAll('button[data-n]').forEach(x=>{x.textContent='Escolher';x.className=''});b.textContent='Copiado!';b.className='ok'});
</script></body></html>"""


def cmd_page(a):
    import html
    items = load_json(a.items, [])
    cards = []
    for it in items:
        with open(it["file"], "rb") as f:
            b64 = base64.b64encode(f.read()).decode()
        cards.append(
            f'<div class="card"><div class="top"><div><span class="name">{html.escape(it["name"])}</span>'
            f'<span class="tag">{html.escape(it.get("kind", ""))}</span></div>'
            f'<button data-n="{html.escape(it["name"])}">Escolher</button></div>'
            f'<div class="desc">{html.escape(it.get("desc", ""))}</div>'
            f'<audio controls preload="none" src="data:audio/wav;base64,{b64}"></audio></div>')
    out = a.out or os.path.join(HERE, "voices.html")
    with open(out, "w", encoding="utf-8") as f:
        f.write(PAGE.replace("__CARDS__", "\n".join(cards)))
    print(f"OK: {out}")
    if a.open:
        open_file(out)


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8")
        sys.stderr.reconfigure(encoding="utf-8")
    except Exception:
        pass
    p = argparse.ArgumentParser(description="Free Gemini TTS voiceovers")
    sub = p.add_subparsers(dest="cmd", required=True)

    s = sub.add_parser("say")
    s.add_argument("text", nargs="*")
    s.add_argument("--file")
    s.add_argument("--voice")
    s.add_argument("--style")
    s.add_argument("--out")
    s.add_argument("--model")
    s.add_argument("--trim", type=float, help="cut result to N seconds")
    s.add_argument("--open", action="store_true")
    s.set_defaults(fn=cmd_say)

    s = sub.add_parser("design")
    s.add_argument("--name", required=True)
    s.add_argument("--desc", required=True)
    s.add_argument("--gender", default="male", choices=["male", "female"])
    s.add_argument("--lang", default="pt-BR")
    s.add_argument("--model")
    s.add_argument("--preview")
    s.add_argument("--trim", type=float)
    s.add_argument("--open", action="store_true")
    s.add_argument("--no-fav", action="store_true", help="não adicionar às favoritas")
    s.add_argument("--key", type=int, help="número da chave (1 = primeira do key.txt) onde criar a voz")
    s.set_defaults(fn=cmd_design)

    s = sub.add_parser("list")
    s.add_argument("--search")
    s.add_argument("--lang")
    s.add_argument("--type")
    s.add_argument("--limit", type=int, default=50)
    s.add_argument("--key", type=int)
    s.set_defaults(fn=cmd_list)

    s = sub.add_parser("delete")
    s.add_argument("voice")
    s.set_defaults(fn=cmd_delete)

    s = sub.add_parser("voices")
    s.set_defaults(fn=cmd_voices)

    s = sub.add_parser("fav")
    s.add_argument("action", choices=["add", "remove"])
    s.add_argument("voice")
    s.add_argument("--kind")
    s.add_argument("--desc")
    s.set_defaults(fn=cmd_fav)

    s = sub.add_parser("usage")
    s.set_defaults(fn=cmd_usage)

    s = sub.add_parser("keys")
    s.set_defaults(fn=cmd_keys)

    s = sub.add_parser("el-say")
    s.add_argument("text", nargs="*")
    s.add_argument("--file")
    s.add_argument("--voice", required=True)
    s.add_argument("--out")
    s.add_argument("--model")
    s.add_argument("--speed", type=float, default=1.0, help="0.7 a 1.2")
    s.add_argument("--stability", type=float, default=0.5)
    s.add_argument("--yes", action="store_true", help="o usuário aprovou gastar créditos")
    s.add_argument("--open", action="store_true")
    s.set_defaults(fn=cmd_el_say)

    s = sub.add_parser("el-voices")
    s.add_argument("--search")
    s.add_argument("--gender", choices=["male", "female"])
    s.add_argument("--all", action="store_true", help="incluir vozes da biblioteca (exigem plano pago na API)")
    s.add_argument("--key", type=int, default=1, help="qual conta do ElevenLabs listar (1 = primeira)")
    s.set_defaults(fn=cmd_el_voices)

    s = sub.add_parser("el-map")
    s.add_argument("favorite")
    s.add_argument("voice_id")
    s.add_argument("--label", help="nome da voz no ElevenLabs, para mostrar")
    s.set_defaults(fn=cmd_el_map)

    s = sub.add_parser("el-credits")
    s.set_defaults(fn=cmd_el_credits)

    s = sub.add_parser("trim")
    s.add_argument("src")
    s.add_argument("dst")
    s.add_argument("--seconds", type=float, default=12)
    s.set_defaults(fn=cmd_trim)

    s = sub.add_parser("page")
    s.add_argument("items")
    s.add_argument("--out")
    s.add_argument("--open", action="store_true")
    s.set_defaults(fn=cmd_page)

    a = p.parse_args()
    a.fn(a)


if __name__ == "__main__":
    main()
