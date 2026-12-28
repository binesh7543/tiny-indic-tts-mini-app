// tgcloud/endpoints/acl_h.js
// ============================================================
// 0. INTRO
// ------------------------------------------------------------
// ACL page (acl.html) ka endpoint. Naam: acl_h
// Page isse aise bulata hai:
//   Telegram.WebApp.Serverless.call('acl_h', { action: 'check' }, cb)
//   Telegram.WebApp.Serverless.call('acl_h', { action: 'save', targetId, level }, cb)
//
// Actions (neeche section 2 ki table me):
//   check -> page khulte hi: { allowed, level }
//            allowed false ho toh page dusre page par redirect kare
//   save  -> level likhna: { saved, targetId, level }
//            fail hua toh EndpointError (page ko err.message + err.parameters.code milta hai)
//   delete -> BAAD ME (table me ek line + ek function)
//
// Kaun hai (ID) wo SIRF ctx.initData.user.id se aata hai.
// Platform use verify kar deta hai. Page se aayi koi ID is kaam ke liye nahi li jati.
//
// Check/likhna sirf lib/user_db_handler.js se (develop.md RULE 2, RULE 4).
// Error aaye toh reporter.reportError, jisme likha hota hai:
//   KIDHAR: endpoints/acl_h + kaunsa action + kaunsa user
//   KYON:   error ka poora text (stack)
// ctx hamesha aage pass hota hai.
//
// Bure input par (user ya action nahi mila) throw nahi karte, { ok:false, code }
// wapas dete hain, taaki deploy ke "Error diagnostics" run me yeh file fail na ho.
// ============================================================
import { EndpointError } from 'sdk';
import { readAccess, saveAccess } from '../lib/user_db_handler.js';
import { reportError } from '../lib/reporter.js';

const NEED_VIEW = 40; // acl page dekhne ke liye kam se kam level (acldb.js jaisa)

// saveAccess ke reason -> page ko dikhane wala message
const SAVE_MESSAGES = {
  no_access: 'Access nahi hai',
  bad_id: 'ID galat hai (sirf digits)',
  bad_level: 'Level 0 se 100 ke beech ka number chahiye',
  db_error: 'Save nahi hua, dobara try karo',
};


// ============================================================
// 1. ACTION FUNCTIONS (har ek ko milta hai: input, ctx, userId)
// ============================================================

// Page khulte hi: yeh user page dekh sakta hai ya nahi.
async function checkAction(input, ctx, userId) {
  const access = await readAccess(ctx, userId, NEED_VIEW);
  return { allowed: access.allowed, level: access.level };
}

// Level save karna. Likhne wala = userId (initData se), target = input.targetId.
async function saveAction(input, ctx, userId) {
  const res = await saveAccess(ctx, userId, input.targetId, input.level);
  if (!res.ok) {
    throw new EndpointError(SAVE_MESSAGES[res.reason] || 'Save nahi hua', { code: res.reason });
  }
  return { saved: true, targetId: res.targetId, level: res.level };
}


// ============================================================
// 2. RULES TABLE: action -> function
// ------------------------------------------------------------
// Naya action = upar ek function + yahan ek line.
// Section 3 (runner) LOCKED hai, kabhi nahi badalna.
// ============================================================
const ACTIONS = {
  check: checkAction,
  save: saveAction,
  // delete: deleteAction,   // baad me
};


// ============================================================
// 3. RUNNER (LOCKED)
// ============================================================
export default async function (input, ctx) {
  // Kaun hai: sirf platform ke verify kiye initData se
  const userId = ctx?.initData?.user?.id;
  if (!userId) return { ok: false, code: 'no_user' };

  // Action table me hona chahiye (prototype wale naam, jaise "constructor", nahi chalenge)
  const action = input?.action;
  if (typeof action !== 'string' || !Object.prototype.hasOwnProperty.call(ACTIONS, action)) {
    return { ok: false, code: 'bad_action' };
  }

  try {
    return await ACTIONS[action](input, ctx, userId);
  } catch (err) {
    if (err instanceof EndpointError) throw err; // jaan-boojh kar refuse kiya, aage jane do
    // Error topic me: kidhar (file + action + user) aur kyon (err ka text)
    await reportError(`endpoints/acl_h | action=${action} | user=${userId}`, err, ctx);
    throw new EndpointError('Kuch gadbad hui', { code: 'internal' });
  }
}
