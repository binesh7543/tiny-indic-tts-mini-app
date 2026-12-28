// tgcloud/tasks/tts_check.js
// ============================================================
// TTS job ka status EK BAAR check karta hai (background task)
// ------------------------------------------------------------
// input: { chatId, jobId, attempt }
// done    -> MP3 link bhejo
// error   -> error bhejo
// pending -> RETRY_SECONDS baad khud ko dobara enqueue karo
// ============================================================
import { fetch, tasks } from 'sdk';
import { sendTo, reportError } from '../lib/reporter.js';
import { getEnv } from '../lib/database.js';

const RETRY_SECONDS = 10;
const MAX_ATTEMPTS = 30; // lagbhag 5 minute

const META = { command: 'tts' };

export default async function (input, ctx) {
  const { chatId, jobId, attempt = 1 } = input || {};
  if (!chatId || !jobId) return;

  try {
    const baseUrl = String((await getEnv('TTS_URL')) || '').trim().replace(/\/+$/, '');
    if (!baseUrl) {
      await sendTo(chatId, 'ENV mein TTS_URL set nahi hai.', {}, META);
      return;
    }

    const id = encodeURIComponent(jobId);
    let status = 0;
    let job = {};

    // Network ya JSON ki gadbad ho toh agli baar phir try hoga
    try {
      const res = await fetch(`${baseUrl}/status/${id}`);
      status = res.status;
      if (res.ok) job = (await res.json()) || {};
    } catch (err) {
      console.warn('[tts_check] status fail:', String(err));
    }

    if (status === 404) {
      await sendTo(chatId, `Job ${jobId} nahi mila (404: server restart ya sleep).`, {}, META);
      return;
    }

    if (job.status === 'error') {
      await sendTo(chatId, `TTS error: ${job.error || 'unknown'}`, {}, META);
      return;
    }

    if (job.status === 'done') {
      const unknownNote =
        Array.isArray(job.unknown) && job.unknown.length
          ? `\nUnknown tags: ${job.unknown.join(', ')}`
          : '';
      await sendTo(
        chatId,
        `Audio ready (${job.time_taken || 'done'})${unknownNote}\n${baseUrl}/file/${id}`,
        {},
        META
      );
      return;
    }

    if (attempt >= MAX_ATTEMPTS) {
      await sendTo(
        chatId,
        `Timeout: job ${jobId} abhi bhi chal raha hai. Status: ${baseUrl}/status/${id}`,
        {},
        META
      );
      return;
    }

    await tasks.enqueue(
      'tts_check',
      { chatId, jobId, attempt: attempt + 1 },
      { delay: RETRY_SECONDS }
    );
  } catch (err) {
    await reportError('tasks/tts_check.js', err, ctx);
    await sendTo(chatId, 'TTS check mein error aaya.', {}, META);
  }
}

