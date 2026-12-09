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
  usage    Show today's quota use per model
  page     Build voices.html from a candidates JSON:  voice.py page candidates.json [--open]
  trim     Cut a WAV:          voice.py trim in.wav out.wav --seconds 12

The API key is read from key.txt next to this file (or GEMINI_API_KEY). It is never printed.
"""
import argparse
import base64
import datetime as dt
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
DAILY_LIMIT = 10           # assumed free-tier requests/day per model; Google's 429 wins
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


def api_key():
    key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not key:
        try:
            with open(KEY_FILE, encoding="utf-8-sig") as f:
                key = f.read().strip()
        except OSError:
            pass
    if not key:
        die(f"Nenhuma API key. Cole sua chave em {KEY_FILE}")
    return key


def request(method, path, body=None, timeout=600):
    """Returns (status, parsed_json_or_text). Never raises on HTTP errors."""
    data = json.dumps(body).encode("utf-8") if body is not None else None
    req = urllib.request.Request(BASE + path, data=data, method=method)
    req.add_header("x-goog-api-key", api_key())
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


def model_available(u, model):
    until = u["blocked_until"].get(model)
    if until and time.time() < until:
        return False
    return u["counts"].get(model, 0) < DAILY_LIMIT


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
    own = load_json(VOICES_FILE, {})
    for disp, vid in own.items():
        if disp.lower() == name.lower():
            return vid
    for studio in STUDIO_VOICES:
        if studio.lower() == name.lower():
            return studio
    return name  # voice_... id or extended-library id


def tts_once(text, voice, style, model):
    content = {"type": "text", "text": text}
    if style:
        content["annotations"] = [{"type": "speech_metadata", "style": style}]
    body = {
        "model": model,
        "input": [{"type": "user_input", "content": [content]}],
        "response_format": {"type": "audio"},
        "generation_config": {"speech_config": [{"voice": voice}]},
    }
    return request("POST", "/interactions", body)


def synthesize(text, voice, style=None, models=None):
    """One request with automatic model fallback. Returns (wav_bytes, model_used)."""
    u = load_usage()
    candidates = models or MODELS
    if voice.startswith("voice_"):
        candidates = [m for m in candidates if m in CUSTOM_VOICE_MODELS]
    last_err = "nenhum modelo disponível hoje"
    for model in candidates:
        if not model_available(u, model):
            continue
        for attempt in range(3):
            status, resp = tts_once(text, voice, style, model)
            if status == 200:
                audio_b64 = find_audio(resp)
                if not audio_b64:
                    last_err = f"{model}: resposta sem áudio"
                    break
                u["counts"][model] = u["counts"].get(model, 0) + 1
                save_json(USAGE_FILE, u)
                return to_wav_bytes(base64.b64decode(audio_b64)), model
            if status == 429:
                wait = parse_retry_seconds(resp)
                if wait is not None and wait <= 60 and attempt < 2:
                    print(f"  limite por minuto em {model}, aguardando {int(wait)+1}s...", file=sys.stderr)
                    time.sleep(wait + 1)
                    continue
                u["blocked_until"][model] = time.time() + (wait or 24 * 3600)
                u["counts"][model] = max(u["counts"].get(model, 0), DAILY_LIMIT)
                save_json(USAGE_FILE, u)
                last_err = f"{model}: cota esgotada ({err_text(resp)[:150]})"
                break
            last_err = f"{model}: HTTP {status}: {err_text(resp)}"
            if status == 400 and style and "annotation" in last_err.lower() and attempt < 2:
                style = None  # older models reject speech_metadata: retry without style
                continue
            if status in (400, 401, 403) and "API key" in last_err:
                die(last_err)
            break  # 404/400/5xx -> try next model
    die(last_err)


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
        wav, model = synthesize(ch, voice, a.style, models)
        parts.append(wav)
        used.append(model)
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
    status, resp = request("POST", "/voices", body)
    if status != 200:
        die(f"HTTP {status}: {err_text(resp)}")
    vid = resp.get("id") or resp.get("name", "").split("/")[-1]
    own = load_json(VOICES_FILE, {})
    own[a.name] = vid
    save_json(VOICES_FILE, own)
    print(f"OK: voz '{a.name}' criada ({vid})")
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
    status, resp = request("GET", "/voices?" + "&".join(q))
    if status != 200:
        die(f"HTTP {status}: {err_text(resp)}")
    for v in resp.get("voices", []):
        print(f"{v.get('id', ''):<28} {v.get('display_name', ''):<26} {v.get('type', ''):<9} "
              f"{v.get('gender', ''):<7} {v.get('language_code', ''):<6} {(v.get('description') or '')[:70]}")


def cmd_delete(a):
    own = load_json(VOICES_FILE, {})
    vid = own.get(a.voice, a.voice)
    status, resp = request("DELETE", f"/voices/{vid}")
    if status not in (200, 204):
        die(f"HTTP {status}: {err_text(resp)}")
    for name in [k for k, v in own.items() if v == vid] + [a.voice]:
        set_favorite(name, add=False)
    own = {k: v for k, v in own.items() if v != vid}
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
    print(f"dia (Pacífico): {u['date']}")
    for m in MODELS:
        flag = "" if model_available(u, m) else "  (esgotado)"
        print(f"  {m:<32} {u['counts'].get(m, 0)}/{DAILY_LIMIT}{flag}")


def cmd_trim(a):
    with open(a.src, "rb") as f:
        trim_wav(f.read(), a.dst, a.seconds)
    print(f"OK: {a.dst}")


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
    s.set_defaults(fn=cmd_design)

    s = sub.add_parser("list")
    s.add_argument("--search")
    s.add_argument("--lang")
    s.add_argument("--type")
    s.add_argument("--limit", type=int, default=50)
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
