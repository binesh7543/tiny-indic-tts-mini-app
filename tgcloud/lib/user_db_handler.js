// tgcloud/lib/user_db_handler.js
// ============================================================
// USER ACCESS (ACL) KA KAAM  --  ASLI CHECK CHALU
// ------------------------------------------------------------
// Layer: database.js (sabse neeche)  ->  user_db_handler.js  ->  jo file isse bulaye
// Yeh file db seedha nahi chhuti, sirf database.js ke functions bulati hai (RULE 2).
// Yeh file kisi ko message nahi bhejti. Error aaye toh reporter.reportError.
//
// Bulane wali file ko dena hai:
//   ctx    -> hamesha aage pass (error report ko area + update_id chahiye)
//   chatId -> jis user ka access dekhna hai (message.from.id ya initData user id)
//   need   -> bulane wali file ko kam se kam kitna level chahiye (number)
//
// readAccess(ctx, chatId, need)                  -> { allowed, level, chatId }
// writeAccess(ctx, chatId, need)                 -> { allowed, level, chatId }
// saveAccess(ctx, chatId, targetId, level)       -> { ok, targetId, level } ya { ok:false, reason }
//
// Level kaise nikalta hai:
//   acl table me row hai  -> wahi level
//   row nahi hai          -> DEFAULT_LEVEL (10, "user")
//   allowed = level >= need
// ============================================================
import { getLevel, setLevel } from './database.js';
import { reportError } from './reporter.js';

// Row nahi mili (acl table me nahi hai) toh yeh level maana jayega = "user"
const DEFAULT_LEVEL = 10;

// TEMP MODE band hai = ASLI CHECK CHALU.
// Agar kabhi lockout ho jaye (apni ID acl me nahi / galat level), toh yahan true karke
// push karo: sabko TEMP_LEVEL mil jayega. Pehli entry theek karke wapas false kar do.
const TEMP_MODE = false;
const TEMP_LEVEL = 50;


// ============================================================
// 1. READ ACCESS
// ------------------------------------------------------------
// Level nikalta hai aur batata hai ki need ke barabar ya upar hai ya nahi.
// Kuch bhi gadbad (ID nahi mili, db error) -> allowed: false (safe side).
// Kabhi throw nahi karta, hamesha ek object wapas deta hai.
// ============================================================
export async function readAccess(ctx, chatId, need) {
  // ID hi nahi hai toh check ho hi nahi sakta -> access nahi
  if (chatId === undefined || chatId === null || chatId === '') {
    return { allowed: false, level: null, chatId: chatId ?? null };
  }

  if (TEMP_MODE) return { allowed: true, level: TEMP_LEVEL, chatId };

  try {
    const found = await getLevel(chatId);                 // number ya null
    const level = found === null ? DEFAULT_LEVEL : found; // null = default user
    return { allowed: level >= need, level, chatId };
  } catch (err) {
    await reportError(`user_db_handler.readAccess | user=${chatId}`, err, ctx);
    return { allowed: false, level: null, chatId };
  }
}


// ============================================================
// 2. WRITE ACCESS
// ------------------------------------------------------------
// Likhne se pehle ka check. Abhi readAccess jaisa hi level check hai,
// par alag function hai taaki baad me likhne ke rules alag ho sakein.
// Kabhi throw nahi karta.
// ============================================================
export async function writeAccess(ctx, chatId, need) {
  if (chatId === undefined || chatId === null || chatId === '') {
    return { allowed: false, level: null, chatId: chatId ?? null };
  }

  if (TEMP_MODE) return { allowed: true, level: TEMP_LEVEL, chatId };

  try {
    const found = await getLevel(chatId);                 // number ya null
    const level = found === null ? DEFAULT_LEVEL : found; // null = default user
    return { allowed: level >= need, level, chatId };
  } catch (err) {
    await reportError(`user_db_handler.writeAccess | user=${chatId}`, err, ctx);
    return { allowed: false, level: null, chatId };
  }
}


// ============================================================
// 3. SAVE ACCESS (level likhna)
// ------------------------------------------------------------
// chatId   -> jo likh raha hai (initData user id), uska write check hoga
// targetId -> jiska level likhna hai (user ID, sirf digits)
// level    -> 0 se 100 ka poora number
// Wapas: { ok: true, targetId, level }  ya  { ok: false, reason }
// reason: 'no_access' | 'bad_id' | 'bad_level' | 'db_error'
// Kabhi throw nahi karta.
// ============================================================
const WRITE_NEED = 100; // acl likhne ke liye level 100 chahiye

export async function saveAccess(ctx, chatId, targetId, level) {
  // 1. Pehle write ka check
  const access = await writeAccess(ctx, chatId, WRITE_NEED);
  if (!access.allowed) return { ok: false, reason: 'no_access' };

  // 2. Jaanch: ID sirf digits (max 13), level 0-100 ka poora number
  const idText = String(targetId ?? '').trim();
  const lvl = Number(level);
  if (!/^\d{1,13}$/.test(idText)) return { ok: false, reason: 'bad_id' };
  if (!Number.isInteger(lvl) || lvl < 0 || lvl > 100) return { ok: false, reason: 'bad_level' };

  // 3. Likho (database.js se)
  try {
    const id = Number(idText); // message se ID number aati hai, wahi type rakha
    await setLevel(id, lvl);
    return { ok: true, targetId: id, level: lvl };
  } catch (err) {
    await reportError(`user_db_handler.saveAccess | user=${chatId} | target=${idText}`, err, ctx);
    return { ok: false, reason: 'db_error' };
  }
}
