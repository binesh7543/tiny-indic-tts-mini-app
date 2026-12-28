// tgcloud/lib/commands/acldb.js
// ============================================================
// 0. INTRO
// ------------------------------------------------------------
// /acldb command. Jo bhi chalayega, usi ko jawab jayega.
// Abhi: envdb.js jaisa hi (testing mode), sirf naam alag.
// Sirf private chat mein chalta hai. Group / channel mein
// chalaye toh default file chalegi.
// ACL ka asli logic baad mein isi file ke andar judega,
// aur envdb se alag kaam karega.
//
// Message sirf reporter.js se (develop.md RULE 1).
// Database ka kaam sirf database.js se (develop.md RULE 2).
//
// Function ko milta hai: (message, ctx, info)
// info = { command, args }
// ============================================================
import { sendTo } from '../reporter.js';
import { defaultCommand } from './default.js';
import { getPageUrl } from '../app_url.js';
import { readAccess } from '../user_db_handler.js';


// ============================================================
// 1. COMMAND
// ============================================================
export async function acldbCommand(message, ctx, info) {
  // Sirf private chat (user se seedha baat) mein chalega.
  // Group / channel mein koi chalaye toh default file chalegi.
  if (message.chat.type !== 'private') {
    await defaultCommand(message, ctx, info);
    return;
  }

  // ACL check: kam se kam level 40 chahiye.
  // User ID = message.from.id, ctx aage pass (develop.md rule).
  const access = await readAccess(ctx, message.from.id, 40);
  if (!access.allowed) {
    await sendTo(message.chat.id, 'Access nahi hai.', {}, { area: 'acldb', ctx });
    return;
  }

  // Default HTML page (Mini App) kholne ka button
  const url = await getPageUrl('acl.html');
  await sendTo(
    message.chat.id,
    'Mini App kholne ke liye button dabao:',
    {
      reply_markup: {
        inline_keyboard: [[
          { text: '📱 Mini App kholo', web_app: { url } }
        ]]
      }
    },
    { area: 'acldb', ctx }
  );
}
