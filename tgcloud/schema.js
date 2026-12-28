// tgcloud/schema.js
// ============================================================
// DATABASE TABLES (sirf yahan likhi jati hain)
// ------------------------------------------------------------
// Is file ko push karne se database nahi badalta.
// Database badalne ke liye alag se: npx tgcloud migrate
//
// Table ya column hatana ho toh yahan se delete mat karo,
// .deprecated('wajah') lagao, phir migrate mein confirm karo.
// Foreign key (.references) allowed nahi hai.
// ============================================================
import { table, integer, text, sql } from 'sdk/db';


// ------------------------------------------------------------
// users: jo bhi bot ko /start karta hai
// chat_id    : Telegram chat ID (ek user = ek row)
// full_name  : first name + last name (badal sakta hai)
// created_at : pehli entry ki date (kabhi nahi badalti)
// ------------------------------------------------------------
export const users = table('users', {
  chatId: integer('chat_id').primaryKey(),
  fullName: text('full_name'),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .default(sql`(unixepoch())`),
});


// ------------------------------------------------------------
// env: settings (jaise ADMIN_ID, API_SECRET)
// key        : setting ka naam
// value      : setting ki value
// updated_at : kab badli
// ------------------------------------------------------------
export const env = table('env', {
  key: text('key').primaryKey(),
  value: text('value'),
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .default(sql`(unixepoch())`),
});

// ------------------------------------------------------------
// acl: kis user ko kitna access (level) mila hai
// chat_id    : Telegram chat ID (ek user = ek row)
// level      : access ka number (bada = zyada access)
//              blocked 0, user 10, manager 20, admin 30, owner 40
//              (naam <-> number ka mapping alag file mein hoga)
// updated_at : level kab badla
// Table mein row nahi hai toh user level maana jayega (10).
// ------------------------------------------------------------
export const acl = table('acl', {
  chatId: integer('chat_id').primaryKey(),
  level: integer('level').notNull().default(10),
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .default(sql`(unixepoch())`),
});

