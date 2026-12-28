// tgcloud/lib/commands/hi.js
// ------------------------------------------------------------
// Command: /hi
// Milta hai: (message, ctx, info)   info = { command, args }
// ------------------------------------------------------------
import { sendTo } from '../reporter.js';

export async function hiCommand(message, ctx, info) {
  await sendTo(message.chat.id, 'Hello', {}, { area: 'hi', ctx });
}
