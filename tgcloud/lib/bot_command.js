// tgcloud/lib/bot_command.js
// ============================================================
// 0. INTRO
// ------------------------------------------------------------
// handlers/message.js is file ko tab chalata hai jab message mein
// "bot_command" entity ho. Kaam: command ka naam nikalna aur us
// command ki file chalana. Table mein nahi hai toh default file.
//
// Naya command add karna (jaise "run"):
//   1) lib/commands/run.js banao (export runCommand)
//   2) Section 1 mein ek import line
//   3) Section 2 mein ek line:  run: runCommand,
//   Section 3 (runner) kabhi nahi badalna.
//
// Abhi: (/start, /hi, /envdb) (baaki sab -> default)
// ============================================================


// ============================================================
// 1. IMPORTS  (import tabhi jodo jab file ban chuki ho)
// ============================================================
import { startCommand } from './commands/start.js';
import { hiCommand } from './commands/hi.js';
import { defaultCommand } from './commands/default.js';
import { reportError, reportNewType } from './reporter.js';
import { envdbCommand } from './commands/envdb.js';
import { acldbCommand } from './commands/acldb.js';
import { topicCommand } from './commands/topic.js';
import { storyCommand } from './commands/story.js';
import { ttsCommand } from './commands/tts.js';


// ============================================================
// 2. COMMANDS  (command naam, lowercase  ->  kaunsa function)
// ============================================================
const commands = {
  start: startCommand,
  hi: hiCommand,
  envdb: envdbCommand,
  acldb: acldbCommand,
  topic_: topicCommand,
  story: storyCommand,
    tts: ttsCommand,
  
  
  // run: runCommand,
};


// ============================================================
// 3. RUNNER  (LOCKED - ise mat badalna)
// ------------------------------------------------------------
// Step 1: sirf wahi command lo jo message ke shuru (offset 0) mein ho.
// Step 2: naam nikalo: "/Start@LTM_bot abc" -> command "start", args "abc"
// Step 3: table mein hai toh woh function, nahi toh defaultCommand.
//         Function apne try/catch mein chalta hai.
// Step 4: table mein nahi tha toh reporter ko bhi batao (New type topic).
//         Yeh default se alag try/catch mein hai, ek fail ho toh dusra chale.
//
// Har command function ko milta hai: (message, ctx, info)
//   info = { command, args }
// ============================================================
export async function handleBotCommand(message, ctx, entities) {
  const text = message.text || message.caption || '';
  const unknown = [];

  for (let i = 0; i < entities.length; i++) {
    const entity = entities[i];

    // Step 1: command ka naam ("/Start@LTM_bot" -> "start")
    const raw = text.slice(entity.offset + 1, entity.offset + entity.length);
    const command = raw.split('@')[0].toLowerCase();

    // Step 2: args = is command ke baad se agli command (ya message ke end) tak
    const next = entities[i + 1];
    const argsEnd = next ? next.offset : text.length;
    const args = text.slice(entity.offset + entity.length, argsEnd).trim();
    const info = { command, args };

    // Step 3: table mein hai toh woh function, nahi toh default
    const known = Object.prototype.hasOwnProperty.call(commands, command);
    const handler = known ? commands[command] : defaultCommand;
    const area = known ? command : 'default';
    if (!known) unknown.push(command);

    try {
      await handler(message, ctx, info);
    } catch (err) {
      console.error('[bot_command] handler failed:', area, err);
      await reportError('bot_command → ' + area, err, ctx);
    }
  }

  // Step 4: unknown commands ki ek hi report
  if (unknown.length > 0) {
    await reportNewType('command: ' + unknown.join(', '), message);
  }
}
