// tgcloud/lib/database.js
// ============================================================
// DATABASE KA KAAM (sirf yahan)
// ------------------------------------------------------------
// Baaki koi file seedha db nahi chalayegi, sab yahin se.
// Yeh file kisi ko message nahi bhejti, sirf data padhti/likhti hai.
// Har db call async hai, isliye hamesha await.
//
// LAYER 0 (purana — jaisa tha waisa):
//   getUser(chatId)           -> user row ya null
//   saveUser(chatId, name)    -> naya user banao, ya sirf naam update
//   getEnv(key)               -> value ya null
//   setEnv(key, value)        -> value rakho, pehle se ho toh update
//   getLevel(chatId)          -> level (number) ya null
//   setLevel(chatId, level)   -> level rakho, pehle se ho toh update
//
// LAYER 1 (naya — poori list):
//   getAllUsers()             -> [{ chatId, fullName }]
//   getAllEnv()               -> ['KEY1', 'KEY2', ...]  (sirf naam, value NAHI)
//   getAllLevels()            -> [{ chatId, level }]
//
// LAYER 2 (naya — save/delete notice reporter ko):
//   setEnv / setLevel         -> save hone par reportChange(..., 'save')
//   deleteEnv(key)            -> delete + reportChange(..., 'delete')
//   deleteLevel(chatId)       -> delete + reportChange(..., 'delete')
//   (users table ki save par koi report nahi — jaisa tha waisa)
// ============================================================
import { db } from 'sdk';
import { eq } from 'sdk/db';
import { users, env, acl } from '../schema.js';
import { reportChange } from './reporter.js';


// ============================================================
// 1. USERS
// ============================================================

// User dhoondho. Na mile toh null.
export async function getUser(chatId) {
  const row = await db.select().from(users).where(eq(users.chatId, chatId)).get();
  return row || null;
}

// Naya user: poori entry (created_at database khud lagata hai).
// Pehle se hai: sirf fullName update, created_at ko haath nahi lagta.
// (User table par koi reporter notice nahi — jaisa tha waisa.)
export async function saveUser(chatId, fullName) {
  await db.insert(users)
    .values({ chatId, fullName })
    .onConflictDoUpdate({ target: users.chatId, set: { fullName } })
    .run();
}

// Poori users list. Har row: { chatId, fullName }.
export async function getAllUsers() {
  const rows = await db.select().from(users).all();
  return rows.map(r => ({ chatId: r.chatId, fullName: r.fullName }));
}


// ============================================================
// 2. ENV
// ============================================================

// env se value lo. Na mile toh null.
export async function getEnv(key) {
  const row = await db.select().from(env).where(eq(env.key, key)).get();
  return row ? row.value : null;
}

// Poori env list — SIRF NAAM (value kabhi return nahi hoti).
// Return: ['API_KEY', 'BOT_TOKEN', ...]
export async function getAllEnv() {
  const rows = await db.select().from(env).all();
  return rows.map(r => r.key);
}

// env mein value rakho. Pehle se hai toh value aur updatedAt badlega.
// Save hone par "ok" topic me notice jata hai (sirf naam, value nahi).
export async function setEnv(key, value) {
  await db.insert(env)
    .values({ key, value })
    .onConflictDoUpdate({ target: env.key, set: { value, updatedAt: new Date() } })
    .run();
  await reportChange('env', key, 'save');
}

// env se delete. Pehle check karta hai (na ho toh false, koi notice nahi).
// Delete hone par "ok" topic me notice jata hai.
export async function deleteEnv(key) {
  const existing = await getEnv(key);
  if (existing === null) return false;
  await db.delete(env).where(eq(env.key, key)).run();
  await reportChange('env', key, 'delete');
  return true;
}


// ============================================================
// 3. ACL
// ============================================================

// User ka level lo. Row na ho toh null.
export async function getLevel(chatId) {
  const row = await db.select().from(acl).where(eq(acl.chatId, chatId)).get();
  return row ? row.level : null;
}

// Poori acl list. Har row: { chatId, level }.
export async function getAllLevels() {
  const rows = await db.select().from(acl).all();
  return rows.map(r => ({ chatId: r.chatId, level: r.level }));
}

// Level rakho. Pehle se hai toh level aur updatedAt badlega.
// Save hone par "ok" topic me notice jata hai.
export async function setLevel(chatId, level) {
  await db.insert(acl)
    .values({ chatId, level })
    .onConflictDoUpdate({ target: acl.chatId, set: { level, updatedAt: new Date() } })
    .run();
  await reportChange('acl', chatId, 'save');
}

// acl se delete. Pehle check karta hai (na ho toh false, koi notice nahi).
// Delete hone par "ok" topic me notice jata hai.
export async function deleteLevel(chatId) {
  const existing = await getLevel(chatId);
  if (existing === null) return false;
  await db.delete(acl).where(eq(acl.chatId, chatId)).run();
  await reportChange('acl', chatId, 'delete');
  return true;
}
