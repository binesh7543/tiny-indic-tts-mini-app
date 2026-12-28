// tgcloud/handlers/message.js
// ============================================================
// 0. INTRO
// ------------------------------------------------------------
// Telegram Serverless har naye message par yeh file chalata hai.
// Kaam: message ke andar kya-kya aaya hai dekhna aur har cheez ki
// apni file chalana. Jo cheez code mein nahi hai, woh reporter ke
// zariye "New type" topic mein chali jaati hai.
//
// Do tarah ki cheezein:
//   A) ENTITIES (message.entities): bot_command, hashtag, mention, url ...
//      -> Section 2 table (type -> handler)
//   B) FIELDS (message ke seedhe fields): text, photo, location ...
//      -> Section 2B table (check -> handler)
//
// Naya entity type add karna (jaise "url"):
//   1) Section 1 mein ek import line
//   2) Section 2 mein ek rule line
// Naya field add karna (jaise "photo"):
//   1) Section 1 mein ek import line
//   2) Section 2B mein ek entry
// Section 3 (runner) kabhi nahi badalna.
//
// Abhi chalu: bot_command (entity), text (field), document (field)
// ============================================================


// ============================================================
// 1. IMPORTS  (import tabhi jodo jab file ban chuki ho)
// ============================================================
import { handleBotCommand } from '../lib/bot_command.js';
import { textField } from '../lib/fields/text.js';
import { documentField } from '../lib/fields/document.js';
import { reportError, reportNewType } from '../lib/reporter.js';


// ============================================================
// 2. RULES  (entity type  ->  kaunsa handler chalega)
// ------------------------------------------------------------
// Order yahi rahega jo yahan likha hai (message ka order nahi).
// Handler ko milta hai: (message, ctx, entities)
// ============================================================
const rules = {
  bot_command: handleBotCommand,
  // hashtag: handleHashtag,    <- aage aise add karenge
  // mention: handleMention,
  // url: handleUrl,
};


// ============================================================
// 2B. FIELDS  (message ke seedhe fields -> handler)
// ------------------------------------------------------------
// check(message) true ho toh run(message, ctx) chalta hai.
// Order yahi rahega jo yahan likha hai.
// ============================================================
const fields = [
  {
    // normal text: text ho aur koi bot_command na ho
    name: 'text',
    check: (message) =>
      message.text && !(message.entities || []).some((e) => e.type === 'bot_command'),
    run: textField,
  },
  {
    name: 'document',
    check: (message) => Boolean(message.document),
    run: documentField,
  },
  // { name: 'photo', check: (message) => message.photo, run: photoField },
  // { name: 'location', check: (message) => message.location, run: locationField },
];


// ============================================================
// 3. RUNNER  (LOCKED - ise mat badalna)
// ------------------------------------------------------------
// Step 1:  entities lo (text ke liye entities, photo/video caption
//          ke liye caption_entities). Na ho toh khali list.
// Step 2:  type ke hisaab se group karo.
// Step 3:  rules table ke order mein har entity handler ko ek ek karke
//          chalao. Har handler ka apna try/catch hai.
// Step 3B: fields table ke order mein har field handler chalao.
//          Yahan bhi apna try/catch hai.
// Step 4:  kuch handle nahi hua, ya unknown entity type mila ->
//          New type topic mein report (unknown type ya content key ke naam se).
// ============================================================

// Message ka content key (text, photo...) nikalne ke liye, common keys hata ke
const META_KEYS = [
  'message_id', 'from', 'chat', 'date',
  'message_thread_id', 'is_topic_message', 'reply_to_message',
  'entities', 'caption_entities',
];

function contentKeys(message) {
  const keys = Object.keys(message).filter((k) => !META_KEYS.includes(k));
  return keys.join(', ') || 'unknown';
}

export default async function (message, ctx) {
  // Step 1
  const entities = message.entities || message.caption_entities || [];

  // Step 2
  const grouped = {};
  for (const entity of entities) {
    if (!grouped[entity.type]) grouped[entity.type] = [];
    grouped[entity.type].push(entity);
  }

  // Step 3
  let handled = false;
  for (const type of Object.keys(rules)) {
    const list = grouped[type];
    if (!list) continue;
    handled = true;

    try {
      await rules[type](message, ctx, list);
    } catch (err) {
      console.error('[message] handler failed for type:', type, err);
      await reportError('handlers/message → ' + type, err, ctx);
    }
  }

  // Step 3B
  for (const field of fields) {
    if (!field.check(message)) continue;
    handled = true;

    try {
      await field.run(message, ctx);
    } catch (err) {
      console.error('[message] field failed:', field.name, err);
      await reportError('handlers/message → field ' + field.name, err, ctx);
    }
  }

  // Step 4
  const unknown = Object.keys(grouped).filter((type) => !rules[type]);
  if (!handled || unknown.length > 0) {
    const label = unknown.length > 0 ? unknown.join(', ') : contentKeys(message);
    await reportNewType(label, message);
  }
}
