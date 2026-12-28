import { fetch } from 'sdk';
import { sendTo, reportError } from '../reporter.js';
import { getEnv } from '../database.js';

const MAX_CHARS = 3000;
const POLL_INTERVAL_MS = 3500;
const MAX_POLLS = 60;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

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
        { command: 'tts' }
      );
      return;
    }

    if (text.length > MAX_CHARS) {
      await sendTo(
        chatId,
        `Text ${text.length} chars ka hai; max ${MAX_CHARS} chars allowed hain.`,
        {},
        { command: 'tts' }
      );
      return;
    }

    const baseUrlRaw = await getEnv('TTS_URL');
    if (!baseUrlRaw) {
      await sendTo(chatId, 'ENV mein TTS_URL set nahi hai.', {}, { command: 'tts' });
      return;
    }
    const baseUrl = String(baseUrlRaw).trim().replace(/\/+$/, '');

    const password = await getEnv('TTS_PASSWORD');
    if (!password) {
      await sendTo(chatId, 'ENV mein TTS_PASSWORD set nahi hai.', {}, { command: 'tts' });
      return;
    }

    await sendTo(chatId, `TTS start (${voice}): server jagaya ja raha hai...`, {}, { command: 'tts' });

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
      await sendTo(chatId, `Render fail (${renderRes.status}): ${detail}`, {}, { command: 'tts' });
      return;
    }

    const jobId = renderRes.data.id;
    await sendTo(chatId, `Job queued: ${jobId}`, {}, { command: 'tts' });

    // 3. Poll status
    let finalJob = null;
    for (let i = 0; i < MAX_POLLS; i += 1) {
      await sleep(POLL_INTERVAL_MS);
      const statusRes = await fetchJson(`${baseUrl}/status/${encodeURIComponent(jobId)}`);
      if (!statusRes.ok) {
        if (statusRes.status === 404) {
          await sendTo(chatId, `Job ${jobId} nahi mila (404 — server restart ya sleep).`, {}, { command: 'tts' });
          return;
        }
        continue;
      }

      const job = statusRes.data || {};
      if (job.status === 'done' || job.status === 'error') {
        finalJob = job;
        break;
      }
    }

    if (!finalJob) {
      await sendTo(
        chatId,
        `Timeout: job ${jobId} abhi bhi chal raha hai. Status: ${baseUrl}/status/${jobId}`,
        {},
        { command: 'tts' }
      );
      return;
    }

    if (finalJob.status === 'error') {
      await sendTo(chatId, `TTS error: ${finalJob.error || 'unknown'}`, {}, { command: 'tts' });
      return;
    }

    // 4. Return MP3 link
    const fileUrl = `${baseUrl}/file/${encodeURIComponent(jobId)}`;
    const unknownNote =
      Array.isArray(finalJob.unknown) && finalJob.unknown.length
        ? `\nUnknown tags: ${finalJob.unknown.join(', ')}`
        : '';

    await sendTo(
      chatId,
      `Audio ready (${finalJob.time_taken || 'done'})${unknownNote}\n${fileUrl}`,
      {},
      { command: 'tts' }
    );
  } catch (err) {
    await reportError('commands/tts.js', err, { chatId });
    await sendTo(chatId, 'TTS command mein unexpected error aaya.', {}, { command: 'tts' });
  }
}
