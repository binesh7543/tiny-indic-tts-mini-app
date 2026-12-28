// tgcloud/lib/fields/document/json.js   (FINAL v2 - pichli json.js ki jagah)
// ============================================================
// 0. INTRO
// ------------------------------------------------------------
// Diagram:
//   document.js ──(document)──────────────►  json.js ──► server /render
//   koi bhi nayi file ──(direct JSON data)──►
//
// json.js ka kaam sirf ek: JSON data CineBox server ko bhejna.
// Data do raste se aa sakta hai:
//   A) jsonDocument(message, ctx, doc)  -> document.js se, Telegram file aayi
//      (file ke bytes download karke server ko)
//   B) sendJson(data, ctx)              -> koi bhi dusri file se, seedha JSON
//      (jaise lib/commands/story.js; data object, string ya bytes)
// Dono ka aage ka kaam same hai (sendJson). User ko reply nahi, notice nahi.
//
// Server URL env table se, sirf database.js ke getEnv se (RULE 2).
// Env key: CINEBOX_URL. Code mein hard-code nahi.
// Error aaya toh throw; handlers/message.js reportError se Error topic mein bhejta hai.
// ============================================================


// ============================================================
// 1. IMPORTS
// ============================================================
import { api, fetch } from 'sdk';
import { getEnv } from '../../database.js';


// ============================================================
// 2. SEND  (dono raste yahin milte hain)
// ------------------------------------------------------------
// data: object / string / bytes (Uint8Array)
// ============================================================
export async function sendJson(data, ctx) {
  // Step 1: server ka URL env se, aakhir ka "/" hata ke /render jodo
  const base = await getEnv('CINEBOX_URL');
  if (!base) throw new Error('env missing: CINEBOX_URL');
  const url = base.replace(/\/+$/, '') + '/render';

  // Step 2: object ho toh JSON text banao, baaki jaise hain waise
  const isRaw = typeof data === 'string' || data instanceof Uint8Array;
  const body = isRaw ? data : JSON.stringify(data);

  // Step 3: POST
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
  });

  // Step 4: server ne mana kiya toh error
  if (!res.ok) {
    throw new Error('CineBox server ' + res.status + ' ' + res.statusText);
  }
}


// ============================================================
// 3. DOCUMENT  (raasta A: document.js yahan bhejta hai)
// ------------------------------------------------------------
// Handler ko milta hai: (message, ctx, doc)
//   doc = { name, mime, size, ext }
// ============================================================
export async function jsonDocument(message, ctx, doc) {
  const bytes = await api.getFileContent(message.document.file_id);
  await sendJson(bytes, ctx);
}
