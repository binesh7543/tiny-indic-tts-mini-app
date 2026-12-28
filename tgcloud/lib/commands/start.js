// tgcloud/lib/commands/start.js
// ------------------------------------------------------------
// Command: /start
// Milta hai: (message, ctx, info)   info = { command, args }
//
// Pehli baar: user database mein save (chat_id, full_name, created_at).
// Dobara    : sirf naam badla ho toh full_name update.
//             created_at kabhi nahi badalta.
// Aakhir mein hamesha defaultCommand chalta hai (message ki list wahan).
// ------------------------------------------------------------
import { defaultCommand } from './default.js';
import { getUser, saveUser } from '../database.js';

export async function startCommand(message, ctx, info) {
  const chatId = message.chat.id;
  const from = message.from || {};
  const fullName = [from.first_name, from.last_name].filter(Boolean).join(' ');

  const user = await getUser(chatId);

  // Naya user ho ya naam badla ho, tabhi save
  if (!user || user.fullName !== fullName) {
    await saveUser(chatId, fullName);
  }

  await defaultCommand(message, ctx, info);
}
