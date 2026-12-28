// tgcloud/endpoints/env_h.js
// ============================================================
// 0. INTRO
// ------------------------------------------------------------
// ENV page (env.html) ka endpoint. Naam: env_h
// Actions:
//   check -> page khulte hi level check (>= 40)
//   read  -> env key ki value nikaalna
//   save  -> env key-value database mein save karna
//
// Level check ke liye lib/acl.js se string (level+ID+UTC) generate hoti hai.
// Database ka kaam sirf lib/database.js se.
// ============================================================
import { EndpointError } from 'sdk';
import { getEnv, setEnv } from '../lib/database.js';
import { generateAclUnit } from '../lib/acl.js';
import { reportError } from '../lib/reporter.js';

// Level check function (Same logic as requested)
async function isLevelAllowed(userId) {
  // ACL se number string laao (e.g. "0409876543211700000000")
  const aclString = await generateAclUnit(userId);
  
  // Pehle 3 digit nikaalo
  const levelStr = aclString.substring(0, 3);
  const levelNum = parseInt(levelStr, 10);
  
  // 40 ya usse zyada hona chahiye
  return levelNum >= 40;
}

// ============================================================
// 1. ACTION FUNCTIONS
// ============================================================

// Page khulte hi: yeh user page dekh sakta hai ya nahi.
async function checkAction(input, ctx, userId) {
  const allowed = await isLevelAllowed(userId);
  return { allowed };
}

// Data dekhne ke liye (Read)
async function readAction(input, ctx, userId) {
  const allowed = await isLevelAllowed(userId);
  if (!allowed) {
    throw new EndpointError('Access nahi hai', { code: 'no_access' });
  }

  const key = input.key;
  if (!key) {
    throw new EndpointError('Key daalna zaroori hai', { code: 'bad_input' });
  }

  const value = await getEnv(key);
  return { key, value }; // value null ho sakti hai agar nahi mili
}

// Data save karne ke liye (Save)
async function saveAction(input, ctx, userId) {
  const allowed = await isLevelAllowed(userId);
  if (!allowed) {
    throw new EndpointError('Access nahi hai (Level < 40)', { code: 'no_access' });
  }

  const key = input.key;
  const value = input.value;

  if (!key || value === undefined) {
    throw new EndpointError('Key aur Value dono chahiye', { code: 'bad_input' });
  }

  await setEnv(key, value);
  return { saved: true, key, value };
}


// ============================================================
// 2. RULES TABLE: action -> function
// ============================================================
const ACTIONS = {
  check: checkAction,
  read: readAction,
  save: saveAction,
};


// ============================================================
// 3. RUNNER (LOCKED)
// ============================================================
export default async function (input, ctx) {
  const userId = ctx?.initData?.user?.id;
  if (!userId) return { ok: false, code: 'no_user' };

  const action = input?.action;
  if (typeof action !== 'string' || !Object.prototype.hasOwnProperty.call(ACTIONS, action)) {
    return { ok: false, code: 'bad_action' };
  }

  try {
    return await ACTIONS[action](input, ctx, userId);
  } catch (err) {
    if (err instanceof EndpointError) throw err;
    await reportError(`endpoints/env_h | action=${action} | user=${userId}`, err, ctx);
    throw new EndpointError('Kuch gadbad hui', { code: 'internal' });
  }
}
