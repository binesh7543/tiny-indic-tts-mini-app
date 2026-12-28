// tgcloud/lib/commands/default.js
// ------------------------------------------------------------
// Default: jis command ka function table mein nahi hai, woh yahan aata hai.
// Milta hai: (message, ctx, info)   info = { command, args }
// ------------------------------------------------------------
import { sendTo } from '../reporter.js';

export async function defaultCommand(message, ctx, info) {
  await sendTo(
    message.chat.id,
    'Yeh command abhi available nahi hai',
    {},
    { area: 'default', ctx }
  );
}

