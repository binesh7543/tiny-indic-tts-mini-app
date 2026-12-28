// tgcloud/lib/fields/text.js
// ------------------------------------------------------------
// Field: normal text (message.text, bina bot_command wala)
// Milta hai: (message, ctx)
// Kaam: user ka text AI text URL ko bhejta hai (GET, plain text reply)
//       aur jawab usi chat mein bhejta hai.
// Secret: AI_TEXT_URL env table se, sirf getSecret() ke through
//         (use_system.md RULE 1). Value kabhi user/error/report mein nahi.
// ------------------------------------------------------------

import { fetch } from 'sdk';   // is runtime mein fetch SDK se aata hai
import { sendTo } from '../reporter.js';
import { getSecret } from '../env.js';

// ---- Settings (sirf yahan badlo) -----------------------------
const SECRET_NAME = 'AI_TEXT_URL';   // env table ka key
const MAX_USER_CHARS = 1500;         // URL lamba na ho, isliye user text kaat dete hain
const MAX_REPLY_CHARS = 4000;        // Telegram message limit 4096 hai

// ---- Fixed messages (user ko dikhne wale) ---------------------
const MSG_NOT_READY = 'AI abhi set nahi hai. Thodi der baad try karo.';
const MSG_FAILED = 'Abhi jawab nahi mil paya. Thodi der baad try karo.';

export async function textField(message, ctx) {
  const chatId = message.chat.id;
  const userText = String(message.text || '').slice(0, MAX_USER_CHARS);
  console.log('[text]', userText);

  // 1) URL env se mango (na mile toh null)
  const baseUrl = await getSecret(SECRET_NAME, ctx);
  if (!baseUrl) {
    console.warn('[text] secret nahi mila:', SECRET_NAME); // sirf naam, value nahi
    await sendTo(chatId, MSG_NOT_READY);
    return;
  }

  // 2) Prompt banao (abhi sirf current message, history nahi)
  const prompt = [
    'You are a helpful conversational assistant. Reply naturally in the language the user uses.',
    'User: ' + userText,
    'Assistant:',
  ].join('\n\n');

  // 3) AI ko hit karo: base URL + encoded prompt, GET, plain text jawab
  try {
    const response = await fetch(baseUrl + encodeURIComponent(prompt), {
      method: 'GET',
      headers: { Accept: 'text/plain' },
    });
    if (!response.ok) throw new Error('HTTP ' + response.status);

    const answer = (await response.text()).trim();
    if (!answer) throw new Error('khaali jawab');

    await sendTo(chatId, answer.slice(0, MAX_REPLY_CHARS));
  } catch (err) {
    const reason = err && err.message ? err.message : String(err);
    console.warn('[text] AI fail:', reason);

    // TEMP DEBUG: wajah dekhne ke liye chat mein dikha rahe hain.
    // Jab sab theek chalne lage to is line ko sirf MSG_FAILED bhejne wali bana dena.
    await sendTo(chatId, MSG_FAILED + '\n[debug] ' + reason.slice(0, 150));
  }
}
