// tgcloud/lib/commands/topic.js   (v4)
// ------------------------------------------------------------
// Command: /topic_   (table me key: topic_)
// Milta hai: (message, ctx, info)   info = { command, args }
//
// Chalne ke tareeke (args = command ke baad ka text, space ya newline):
//   /topic_ 3f7h         -> ?p=3f7h
//   /topic_<newline>3f7h -> ?p=3f7h
//   /topic_ q SEBI IPO   -> ?q=SEBI+IPO
//   /topic_ (kuch nahi)  -> ek line me use karne ka tareeka batata hai
//
// Secret: sirf getSecret('PYTHON_API_URL', ctx)  (lib/env.js)
// Rule: secret ki value (URL) error ya report me kabhi nahi jayegi.
// Error: reporter.reportError se group ke Error topic me.
// Status: fetch, getSecret, sendTo, reportError - sab test me chal chuke hain.
//
// ============================================================
// BAAD MEIN (updates ki list - abhi code me nahi hai)
// ------------------------------------------------------------
// 1) Reply se jawab lena (force_reply):
//    - nayi file lib/fields/topic_reply.js (isTopicReply + topicReplyField)
//    - yahan TOPIC_PROMPT export karna (sawaal ka text ek hi jagah)
//    - handlers/message.js: 1 import, fields me 'topic_reply' entry,
//      aur 'text' ke check me  && !isTopicReply(message)  jodna
//    - sawaal bhejte waqt: { reply_markup: { force_reply: true } }
// 2) Galat preset code (jaise zzzz): abhi engine chupchap default khabar
//    deta hai. Python me p= na mile to 'error' dena (presets.py/builder.py).
// 3) ACL level check: abhi /topic_ har koi chala sakta hai (Groq quota).
// 4) Inline buttons (callback_query handler): codes ki list engine se
//    mangwane ka endpoint ban jaye tab.
// 5) run.ts ka naya output format, cache, secret param (engine side).
// ============================================================
import { fetch } from 'sdk';
import { sendTo, reportError } from '../reporter.js';
import { getSecret } from '../env.js';

const SOURCE = 'commands/topic';

// Khaali /topic_ par: poora tareeka ek hi line me
const USAGE = 'Use: /topic_ 3f7h (code)  |  /topic_ q SEBI IPO (query)  | /topic_ ke baad space ya enter';

// args -> URL param (galat ho to null)
function buildParam(args) {
  if (/^q\s+/i.test(args)) {
    const q = args.replace(/^q\s+/i, '').trim();
    return q ? 'q=' + encodeURIComponent(q) : null;
  }
  const code = args.toLowerCase();
  if (/^[a-z0-9_-]{1,19}$/.test(code)) return 'p=' + code;
  return null;
}

export async function topicCommand(message, ctx, info) {
  const chatId = message.chat.id;
  const args = (info && info.args) || '';
  let param = '-';
  try {
    // Kuch nahi diya -> ek line me tareeka batao
    if (!args) {
      await sendTo(chatId, USAGE, {}, { area: 'topic', ctx });
      return;
    }

    param = buildParam(args);
    if (!param) {
      await sendTo(chatId, USAGE, {}, { area: 'topic', ctx });
      return;
    }

    const base = await getSecret('PYTHON_API_URL', ctx);
    if (!base) throw new Error('PYTHON_API_URL env me nahi mila');

    const url = base + (base.includes('?') ? '&' : '?') + param;
    const res = await fetch(url);
    // URL error me nahi daalna (secret hai) - sirf param
    if (!res.ok) throw new Error('Engine HTTP ' + res.status + ' | ' + param);

    const data = await res.json();
    if (data.error) throw new Error('Engine error: ' + data.error + ' | ' + param);
    if (!data.heading && !data.question) throw new Error('Engine ne khaali jawab diya | ' + param);

    const link = data.news && data.news.link ? '\n' + data.news.link : '';
    const out = (data.heading || '') + '\n\n' + (data.question || '') + link;
    await sendTo(chatId, out.trim(), {}, { area: 'topic', ctx });
  } catch (err) {
    await reportError(SOURCE, err, ctx);
    await sendTo(chatId, 'Abhi data nahi aa paya. Thodi der baad try karo.', {}, { area: 'topic', ctx });
  }
}
