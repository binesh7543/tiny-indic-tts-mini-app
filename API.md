# Odia Voice API: web page connect guide

Base URL: `https://tiny-indic-tts.onrender.com`

## 0. Pehle yeh padho (CORS)

Abhi ke `app.py` mein CORS nahi hai. Isliye **kisi doosri jagah par rakha HTML page** (phone ki file, GitHub Pages, doosra domain) browser se is API ko call **nahi kar payega**. Termux/curl par asar nahi.

Do raaste:
1. Server mein CORS jodna (nayi `app.py`, abhi bani nahi hai). Allowed origin: aapke page ka address.
2. Page ko isi server se serve karna (tab CORS ki zarurat nahi).

## 1. Flow

1. `GET /health` se server jagao
2. `POST /render` se job `id` lo
3. Har 2-5 second `GET /status/{id}`
4. `status` = `done` ho to `GET /file/{id}` se MP3

## 2. Endpoints

### GET /health
Password nahi chahiye. Jawab: `{"ok": true}`
Free Render so jata hai, pehli request mein lagbhag 1 minute lag sakta hai.

### POST /render
Headers:
- `Content-Type: application/json`
- `X-Password: <APP_PASSWORD>`

Body:

| Field | Type | Zaruri | Default | Note |
|---|---|---|---|---|
| `text` | string | haan | - | max 3000 characters |
| `voice` | string | nahi | `female` | `female` ya `male` (MMS model mein ek hi awaaz) |
| `echo` | bool | nahi | `true` | nayi engine ise ignore karti hai, mat bhejo |

```json
{"text": "[thoughtful] କିଏ କହିଲା ଭୁଲିଗଲି?", "voice": "female"}
```

Jawab (200): `{"id": "abc123..."}`

| Code | Matlab |
|---|---|
| 401 | password galat |
| 422 | body galat (jaise `text` missing). `detail` yahan list hoti hai |
| 429 | ek audio pehle se ban raha hai |
| 503 | server par `APP_PASSWORD` set nahi |

Error body: `{"detail": "..."}`

### GET /status/{id}
Password nahi chahiye.

Ban raha hai:
```json
{"status": "working", "progress": "2/7"}
```
Shuru mein `progress` khali string hoti hai.

Ban gaya:
```json
{"status": "done", "progress": "7/7", "unknown": [], "time_taken": "1 min 20 sec"}
```
`unknown` = jo tags engine nahi pehchanta.

Fail:
```json
{"status": "error", "progress": "", "error": "padhne layak Odia text nahi mila", "time_taken": "3 sec"}
```
Lamba text ya galat `voice` ka error bhi yahin aata hai, `/render` par nahi.

`404`: job nahi mila (server restart ya sleep, ya purana job hat gaya).

### GET /file/{id}
MP3 (`audio/mpeg`), download naam `voice.mp3`. Job `done` na ho to 404.
`<audio src>` mein seedha laga sakte ho.

Sirf aakhri 5 jobs rakhe jate hain, restart par sab mit jate hain. MP3 turant download kar lo.

### GET /
Server ka apna chhota test page.

## 3. Text format

Sirf Odia script (numbers chalte hain). English akshar nahi padhe jate.

| Likho | Speed | Volume | Baad mein pause |
|---|---|---|---|
| `[sad]` `[sorrowful]` `[sighs]` `[crying]` `[emotional]` | 0.85 | 0.9 | 600 ms |
| `[thoughtful]` `[curious]` `[serious]` `[nostalgic]` `[reflective]` | 0.92 | 1.0 | 450 ms |
| `[whisper]` `[softly]` `[gently]` `[quietly]` `[tender]` `[warm]` | 0.92 | 0.6 | 400 ms |
| `[excited]` `[happy]` `[laughs]` `[cheerful]` `[joyful]` | 1.1 | 1.05 | 250 ms |
| `[angry]` `[shouts]` `[yelling]` | 1.12 | 1.3 | 250 ms |
| `[normal]` `[calm]` `[neutral]` | 1.0 | 1.0 | 300 ms |

- `[short pause]` 400 ms, `[pause]` 700 ms, `[long pause]` 1200 ms
- `…` ya `...` = 800 ms
- Nayi line = 450 ms
- Khali line = 900 ms, aur mood normal ho jata hai
- Mood tag agle tag ya khali line tak chalta hai
- Anjaan tag: normal padhta hai, naam `unknown` mein aata hai
- Hansi, saans, rona ki asli awaaz nahi banti
- Volume ka farak loudness filter ke baad kam sunai de sakta hai

## 4. Server settings (Render Environment, page se nahi badalti)

| Name | Kaam |
|---|---|
| `APP_PASSWORD` | zaruri |
| `VOICE_MODEL` | `tiny` (default) ya `mms` (sirf non-commercial) |
| `TTS_STEPS` | default 12 (v3-clear engine) |
| `TTS_TEMPERATURE` | default 0.4 (v3-clear engine) |

## 5. JavaScript example

```js
const BASE = "https://tiny-indic-tts.onrender.com";

async function call(path, opts) {
  const r = await fetch(BASE + path, opts);
  const d = await r.json();
  if (!r.ok) throw new Error(
    typeof d.detail === "string" ? d.detail : "request galat (" + r.status + ")");
  return d;
}

async function makeVoice(text, voice, password, onProgress) {
  const { id } = await call("/render", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Password": password },
    body: JSON.stringify({ text, voice })
  });
  while (true) {
    await new Promise(ok => setTimeout(ok, 3000));
    const job = await call("/status/" + id);
    onProgress(job.progress);
    if (job.status === "error") throw new Error(job.error);
    if (job.status === "done")
      return { url: BASE + "/file/" + id, time: job.time_taken, unknown: job.unknown };
  }
}
```

Use:
```js
const out = await makeVoice(textBox.value, "female", passBox.value, p => msg.textContent = p);
player.src = out.url;
```

## 6. Suraksha

- Password HTML/JS file mein **likh kar mat rakho**, user se input box mein lo.
- `/file/{id}` ka link jiske paas hai, wo MP3 sun sakta hai.

## 7. Credit (Tiny model, CC-BY-4.0)

Voice: sulabhkatiyar/indic-tiny-tts-odia; data: AI4Bharat Rasa (CC-BY-4.0); vocoder: Vocos (MIT).
