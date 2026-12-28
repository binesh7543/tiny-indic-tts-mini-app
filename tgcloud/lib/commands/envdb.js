// tgcloud/lib/commands/envdb.js
// ============================================================
// 0. INTRO
// ------------------------------------------------------------
// /envdb command. Jo bhi chalayega, usi ko jawab jayega.
// ACL se string lega, pehle 3 digit (level) check karega.
// Agar >= 040 hai toh env.html, warna index.html bhejega.
//
// Message sirf reporter.js se (develop.md RULE 1).
// Database ka kaam sirf database.js se (develop.md RULE 2).
// URL sirf app_url.js se (develop.md RULE 5).
// ============================================================
import { sendTo } from '../reporter.js';
import { defaultCommand } from './default.js';
import { getPageUrl } from '../app_url.js';
import { generateAclUnit } from '../acl.js'; // Naya import

// ============================================================
// 1. COMMAND
// ============================================================
export async function envdbCommand(message, ctx, info) {
  // Sirf private chat (user se seedha baat) mein chalega.
  if (message.chat.type !== 'private') {
    await defaultCommand(message, ctx, info);
    return;
  }

  // 1. ACL se unit string generate karwao
  const unitString = await generateAclUnit(message.from.id);

  // 2. Pehle 3 characters nikaalo (Level)
  const levelStr = unitString.substring(0, 3);
  const levelNum = parseInt(levelStr, 10);

  // 3. Decide karo kaunsa page khulega
  let pageToOpen = 'index.html'; // Default page

  if (levelNum >= 40) {
    pageToOpen = 'env.html'; // Agar level 40 ya usse zyada hai
  }

  // 4. App URL get karo
  const url = await getPageUrl(pageToOpen);

  // 5. Button ke saath message bhejo
  await sendTo(
    message.chat.id,
    `Mini App kholne ke liye button dabao:`,
    {
      reply_markup: {
        inline_keyboard: [[
          { text: '📱 Mini App kholo', web_app: { url } }
        ]]
      }
    },
    { area: 'envdb', ctx }
  );
}
