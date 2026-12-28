// tgcloud/lib/commands/tts.js
// ============================================================
// /tts command: job start karta hai aur khatam
// Status check background task tasks/tts_check.js karta hai
// (runtime mein setTimeout nahi hai, isliye yahan wait nahi hota)
// ============================================================
import { fetch, tasks } from 'sdk';
import { sendTo, reportError } from '../reporter.js';
import { getEnv } from '../database.js';

const MAX_CHARS = 3000;
const FIRST_CHECK_SECONDS = 5;

const META = { command: 'tts' };

function parseArgs(message, info) {
  const rawArgs =
    info && typeof info.args === 'string' && info.args.trim()
      ? info.args.trim()
      : (message?.text || '').replace(/^\/tts\b/i, '').trim();

  if (!rawArgs) return { voice: 'female', text: '' };

  const match = rawArgs.match(/^(male|female)\s+([\s\S]+)$/i);
  if (match) {
    return { voice: match[1].toLowerCase(), text: match[2].trim() };
  }
  return { voice: 'female', text: rawArgs };
}

async function fetchJson(url, options = {}) {
  const res = await fetch(url, options);
  const raw = await res.text();
  let data = null;
  try {
    data = raw ? JSON.parse(raw) : null;
  } catch {
    data = { detail: raw };
  }
  return { ok: res.ok, status: res.status, data };
}

export async function ttsCommand(message, ctx, info = {}) {
  const chatId = message?.chat?.id;
  if (!chatId) return;

  try {
    const { voice, text } = parseArgs(message, info);
    if (!text) {
      await sendTo(
        chatId,
        'Usage: /TTS [male|female] <Odia text>\nExample: /TTS [thoughtful] କିଏ କହିଲା ଭୁଲିଗଲି?',
        {},
        META
      );
      return;
    }

    if (text.length > MAX_CHARS) {
      await sendTo(
        chatId,
        `Text ${text.length} chars ka hai; max ${MAX_CHARS} chars allowed hain.`,
        {},
        META
      );
      return;
    }

    const baseUrlRaw = await getEnv('TTS_URL');
    if (!baseUrlRaw) {
      await sendTo(chatId, 'ENV mein TTS_URL set nahi hai.', {}, META);
      return;
    }
    const baseUrl = String(baseUrlRaw).trim().replace(/\/+$/, '');

    const password = await getEnv('TTS_PASSWORD');
    if (!password) {
      await sendTo(chatId, 'ENV mein TTS_PASSWORD set nahi hai.', {}, META);
      return;
    }

    await sendTo(chatId, `TTS start (${voice}): server jagaya ja raha hai...`, {}, META);

    // 1. Wake Render server
    await fetch(`${baseUrl}/health`).catch(() => null);

    // 2. Start render job
    const renderRes = await fetchJson(`${baseUrl}/render`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Password': String(password),
      },
      body: JSON.stringify({ text, voice }),
    });

    if (!renderRes.ok || !renderRes.data?.id) {
      const detail =
        typeof renderRes.data?.detail === 'string'
          ? renderRes.data.detail
          : JSON.stringify(renderRes.data?.detail || renderRes.data || '');
      await sendTo(chatId, `Render fail (${renderRes.status}): ${detail}`, {}, META);
      return;
    }

    const jobId = renderRes.data.id;

    // 3. Status check background task ko do
    await tasks.enqueue(
      'tts_check',
      { chatId, jobId, attempt: 1 },
      { delay: FIRST_CHECK_SECONDS }
    );

    await sendTo(chatId, `Job queued: ${jobId}\nAudio ready hote hi link aayega.`, {}, META);
  } catch (err) {
    await reportError('commands/tts.js', err, ctx);
    await sendTo(chatId, 'TTS command mein unexpected error aaya.', {}, META);
  }
}
