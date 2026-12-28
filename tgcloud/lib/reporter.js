// tgcloud/lib/reporter.js
// ============================================================
// 0. INTRO
// ------------------------------------------------------------
// Poore project ka AKELA "bhejne wala". Koi bhi file seedha
// api.sendMessage nahi chalayegi, sab yahin se jayega.
//
// Section 1: settings (group ID, topic IDs)  -> sirf yahin badalna
// Section 2: sendTo        -> kisi ko bhi (user / group / kahin bhi)
// Section 3: admin report  -> apne group ke topics mein
//
// Reporter kabhi crash nahi karega. Bhejte waqt fail hua toh
// sirf console.error, warna error ka loop ban jayega.
// ============================================================

import { api } from 'sdk';


// ============================================================
// 1. SETTINGS  (abhi hard-coded)
// ------------------------------------------------------------
// Group: "LLM .AI" (forum). Topic ID = message_thread_id.
// Topic ID null ho toh message General topic mein jata hai.
// Naya topic add karna: TOPICS mein ek line.
// ============================================================
const GROUP_CHAT_ID = -1003689077147;

const TOPICS = {
  error: 1358,     // Error topic
  newType: 1871,   // "New type" topic
  ok: 1361,        // Ok topic (save / edit / delete ka notice)
};

const TELEGRAM_LIMIT = 4000;  // Telegram max 4096, thoda margin
const REPORT_LIMIT = 3500;    // admin report ki max lambai


// ============================================================
// 2. USER MESSAGE  (koi bhi file, kisi ko bhi message)
// ------------------------------------------------------------
// sendTo(chat_id, text, options, meta)
//   chat_id : user ya group ka ID
//   text    : message text
//   options : extra Bot API fields (message_thread_id, reply_markup ...)
//   meta    : { area, ctx } tracking metadata
// Kabhi throw nahi karta. Fail hua toh null return.
// ============================================================
function updateId(ctx) {
  return ctx && ctx.update ? ctx.update.update_id : '-';
}

export async function sendTo(chat_id, text, options = {}, meta = {}) {
  try {
    return await api.sendMessage({
      chat_id,
      text: String(text).slice(0, TELEGRAM_LIMIT),
      ...options,
    });
  } catch (err) {
    const area = meta.area || '-';
    console.error(`[reporter] sendTo failed | area=${area} | update_id=${updateId(meta.ctx)} | chat=${chat_id} | code=${err.code} | ${err.description || err}`);
    // admin group ko bhejte waqt fail hua toh report nahi (loop se bachne ke liye)
    if (chat_id !== GROUP_CHAT_ID) {
      await reportError('reporter.sendTo → ' + area, err, meta.ctx);
    }
    return null;
  }
}


// ============================================================
// 3. ADMIN REPORT  (apne group ke topics mein)
// ============================================================

// Group ke topic mein bhejna. topicId null = General.
function toGroup(topicId, text) {
  const options = topicId ? { message_thread_id: topicId } : {};
  return sendTo(GROUP_CHAT_ID, text, options);
}

// Error topic: kisi file mein problem aayi.
//   source : kaunsi file / kaam (jaise "handlers/message")
//   err    : error object ya text
//   ctx    : context object for update_id tracking
export async function reportError(source, err, ctx) {
  try {
    const detail = err && err.stack ? err.stack : String(err);
    const text = `❌ Error\nFile: ${source}\nupdate_id: ${updateId(ctx)}\n${detail}`;
    await toGroup(TOPICS.error, text.slice(0, REPORT_LIMIT));
  } catch (e) {
    console.error('[reporter] reportError failed:', e);
  }
}

// New type topic: code mein jo type nahi hai, uska poora message JSON.
//   type    : entity type (jaise "url")
//   message : Telegram ka message object
export async function reportNewType(type, message) {
  try {
    const json = JSON.stringify(message, null, 2);
    const text = `🆕 New type: ${type}\n${json}`;
    await toGroup(TOPICS.newType, text.slice(0, REPORT_LIMIT));
  } catch (e) {
    console.error('[reporter] reportNewType failed:', e);
  }
}
// Ok topic: database mein sensitive data badla (sirf NAAM, value kabhi nahi).
//   table  : kaunsa table (jaise "env", "acl")
//   name   : kya badla (env mein key ka naam, acl mein chat ID)
//   action : 'save' (naya) | 'edit' (wahi naam, nayi value) | 'delete'
export async function reportChange(table, name, action) {
  try {
    const labels = { save: '🆕 save hua', edit: '✏️ edit hua', delete: '🗑️ delete hua' };
    const text = `${table}: ${name} ${labels[action] || action}`;
    await toGroup(TOPICS.ok, text.slice(0, REPORT_LIMIT));
  } catch (e) {
    console.error('[reporter] reportChange failed:', e);
  }
}

