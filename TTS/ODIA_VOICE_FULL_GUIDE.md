# Odia Voice Engine: poora guide (server + Telegram integration)

Yeh document `API.md` ki jagah poori reference hai.

## 1. Yeh kya hai

Odia text (tags ke saath) lo, MP3 do. Koi external TTS API nahi, model server ke andar chalta hai.

- Live URL: `https://tiny-indic-tts.onrender.com`
- GitHub: `binesh7543/tiny-indic-tts`
- Host: Render free (0.1 CPU, 512 MB RAM, 15 minute idle par sota hai)
- Stack: Python 3.11, FastAPI, ONNX Runtime, FFmpeg, Docker

Architecture:

```
Telegram user -> Bot / Mini App -> aapka doosra server -> Voice Engine -> MP3
                                   doosra server -> Telegram sendAudio -> user
```

## 2. Files (GitHub repo ke root mein)

| File | Drive mein kahan se | Kaam |
|---|---|---|
| `app.py` | `odia-voice/` | HTTP server, jobs, password |
| `tags.py` | `odia-voice/` | tags ko speed, volume, pause mein badalta hai |
| `engine.py` | `odia-voice/v3-clear/` | awaaz banana, MP3 |
| `requirements.txt` | `odia-voice/v2-mms/` | Python packages |
| `Dockerfile` | `odia-voice/v2-mms/` | build, dono model download |

Sirf reference (deploy mat karo): `odia-voice/engine.py`, `engine_old.py`, `engine_tiny_v2.py`, pehli `Dockerfile` aur `requirements.txt`. `test.sh` Termux test ke liye hai.

Dhyan: `v3-clear` engine ka Render par test abhi confirm nahi hua hai.

## 3. Deploy

1. Paanchon files GitHub root mein.
2. Render: New Web Service -> repo -> Runtime Docker -> Free.
3. Environment set karo (neeche).
4. Deploy. Baad mein badlav ke liye Manual Deploy -> Deploy latest commit.

| Env | Zaruri | Default | Kaam |
|---|---|---|---|
| `APP_PASSWORD` | haan | - | `/render` ka password |
| `VOICE_MODEL` | nahi | `tiny` | `tiny` ya `mms` |
| `TTS_STEPS` | nahi | `12` | tiny: zyada = dheema render, awaaz saaf ho sakti hai |
| `TTS_TEMPERATURE` | nahi | `0.4` | tiny: kam = kam variation |
| `PORT` | Render khud deta hai | `10000` | - |

`MODEL_DIR` aur `MMS_DIR` Dockerfile set karta hai, mat badlo.

## 4. Models

| | tiny | mms |
|---|---|---|
| Voice | female, male | ek hi |
| Sample rate | 24 kHz | 16 kHz |
| Licence | CC-BY-4.0 (commercial ok, credit zaruri) | CC-BY-NC-4.0 (commercial nahi) |
| Steps/temperature | lagte hain | nahi lagte |

MMS build aur awaaz abhi confirm nahi hue.

## 5. API

Server se server call mein CORS nahi chahiye. Browser se seedha call (doosre domain se) abhi block hoga, kyunki `app.py` mein CORS nahi hai.

### GET /health
Jawab `{"ok": true}`. Password nahi. Soye server ko jagane ke liye pehle yahi call karo (lagbhag 1 minute lag sakta hai, timeout 180 sec rakho).

### POST /render
Headers: `Content-Type: application/json`, `X-Password: <APP_PASSWORD>`

| Field | Type | Default | Note |
|---|---|---|---|
| `text` | string, zaruri | - | max 3000 characters |
| `voice` | string | `female` | `female` / `male` |
| `echo` | bool | `true` | engine ignore karta hai, mat bhejo |

Jawab: `{"id": "<job id>"}`

| HTTP | Matlab | Kya karein |
|---|---|---|
| 401 | password galat ya missing | password check |
| 422 | body galat | `detail` list padho |
| 429 | ek job pehle se chal rahi hai | thodi der baad dobara |
| 503 | `APP_PASSWORD` set nahi | Render env |
| 502 ya HTML jawab | server jaag raha ya crash | ruk kar `/health`, Render log |

### GET /status/{id}
Password nahi. Har 5 second poochho.

```json
{"status": "working", "progress": "2/7"}
{"status": "done", "progress": "7/7", "unknown": [], "time_taken": "1 min 20 sec"}
{"status": "error", "progress": "", "error": "padhne layak Odia text nahi mila", "time_taken": "3 sec"}
```

- `progress` shuru mein khali string.
- `time_taken` kabhi ek pal baad aa sakta hai, isliye optional maano.
- 3000 se lamba text, galat `voice`, khali text: error yahan aata hai, `/render` par nahi.
- 404: job gayab (restart, sleep, ya purani job hat gayi). Dobara `/render`.

### GET /file/{id}
`audio/mpeg`, naam `voice.mp3`, 96 kb/s mono. `done` se pehle 404. Password nahi (jiske paas link, wo sun sakta hai).

### GET /
Chhota built-in test page.

### Limits
- Ek waqt mein ek render.
- Sirf aakhri 5 jobs; restart/sleep par sab saaf. MP3 turant apne paas save karo.
- Jobs memory mein hain, worker 1 hi rakho.

## 6. Text aur tags

Odia script aur numbers. English akshar nahi padhe jaate.

| Tag | Speed | Volume | Pause |
|---|---|---|---|
| sad, sorrow, sigh, cry, tear, emotional | 0.85 | 0.9 | 600 ms |
| thought, curious, serious, nostalg, reflect | 0.92 | 1.0 | 450 ms |
| whisper, soft, gentle, quiet, tender, warm | 0.92 | 0.6 | 400 ms |
| excited, happy, laugh, cheer, joy | 1.1 | 1.05 | 250 ms |
| angry, shout, yell | 1.12 | 1.3 | 250 ms |
| normal, calm, neutral | 1.0 | 1.0 | 300 ms |

Tag bracket mein: `[thoughtful]`. Shabd ki shuruaat match hoti hai (`[sighs]`, `[softly]` chalte hain).

- `[short pause]` 400, `[pause]` 700, `[long pause]` 1200 ms
- `…` ya `...` 800 ms; nayi line 450 ms; khali line 900 ms aur mood reset
- Mood agle tag ya khali line tak rehta hai
- Ek shabd dheema: `[sad] ମୁଁ [normal]` (aage-peeche pause aayega)
- Anjaan tag normal padha jata hai aur `unknown` mein aata hai
- Hansi, saans, rona, asli emotion nahi banta
- `[slow]` abhi support nahi

## 7. Doosre server se connect (Python)

Env: `VOICE_URL`, `VOICE_PASSWORD`, `BOT_TOKEN`. Package: `requests`.

```python
import io, os, time, requests

URL = os.environ["VOICE_URL"].rstrip("/")
PW = os.environ["VOICE_PASSWORD"]
BOT = os.environ["BOT_TOKEN"]

def make_voice(text, voice="female", limit=900):
    requests.get(URL + "/health", timeout=180).raise_for_status()
    for _ in range(30):                      # 429: intezar
        r = requests.post(URL + "/render", json={"text": text, "voice": voice},
                          headers={"X-Password": PW}, timeout=180)
        if r.status_code != 429:
            break
        time.sleep(10)
    r.raise_for_status()
    job = r.json()["id"]
    end = time.time() + limit
    while time.time() < end:
        time.sleep(5)
        s = requests.get(f"{URL}/status/{job}", timeout=60)
        s.raise_for_status()
        s = s.json()
        if s["status"] == "error":
            raise RuntimeError(s["error"])
        if s["status"] == "done":
            f = requests.get(f"{URL}/file/{job}", timeout=180)
            f.raise_for_status()
            return f.content, s.get("time_taken", "")
    raise TimeoutError("voice render timeout")

def send_to_telegram(chat_id, mp3, caption=""):
    r = requests.post(f"https://api.telegram.org/bot{BOT}/sendAudio",
                      data={"chat_id": chat_id, "caption": caption},
                      files={"audio": ("voice.mp3", io.BytesIO(mp3), "audio/mpeg")},
                      timeout=180)
    r.raise_for_status()

# mp3, took = make_voice(text)
# send_to_telegram(chat_id, mp3, "Time laga: " + took)
```

`limit` se zyada lage to client rukta hai, server par render chalta rehta hai.

## 8. Telegram

Bot:
1. BotFather se bot banao, token sirf server env mein.
2. User pehle bot ko `/start` kare, tabhi bot use message bhej sakta hai.
3. Text aaye -> allowed user ID check -> turant "Ban raha hai" reply -> peeche `make_voice` -> `sendAudio`.
4. Webhook handler mein render ka intezar mat karo, background job chalao. Telegram message 4096 characters tak hota hai, engine 3000 tak leta hai.

Mini App:
- Mini App sirf aapke server ko text bheje; engine password server par rahe, page mein kabhi nahi.
- Server Telegram `initData` ko bot token se verify kare, `initDataUnsafe` par bharosa nahi.
- Telegram Serverless use karo to lambe intezar ko ek function call mein mat rakho: ek call job `id` de, doosri status poochhe. Uski time aur size limits official docs mein check karo (yahan verify nahi ki gayi).

## 9. Problem aur hal

| Problem | Hal |
|---|---|
| Build: `Dockerfile: no such file` | file repo root mein, naam bilkul `Dockerfile` |
| Build: `MMS Odia model not found` | MMS model path badla/galat; log bhejo |
| Pehli request bahut slow | server so raha tha |
| Render restart / out of memory | log dekho, `TTS_STEPS` ya text chhota karke test |
| Status 404 | job gayab, dobara banao |
| Gunj (slow-motion jaisi) | tiny model mein dekhi gayi hai; steps/temperature se test, hatne ki guarantee nahi |
| Browser CORS error | server se call karo, ya `app.py` mein CORS jodo (abhi nahi bana) |

## 10. Suraksha checklist

- `APP_PASSWORD` naya rakho (purana chat mein share ho chuka hai).
- Bot token, password GitHub ya HTML mein mat likho.
- Bot mein allowed user IDs rakho.

## 11. Credit (tiny)

Voice: sulabhkatiyar/indic-tiny-tts-odia (CC-BY-4.0); data: AI4Bharat Rasa (CC-BY-4.0); vocoder: Vocos (MIT).

## 12. Abhi baaki / test nahi hua

- `v3-clear` engine aur MMS ka asli test
- CORS, Telegram bot, Mini App code
- Section 7 ka code chala kar test nahi kiya
