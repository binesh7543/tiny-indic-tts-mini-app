// tgcloud/lib/commands/story.js   (v2 - pichli story.js ki jagah)
// ============================================================
// 0. INTRO
// ------------------------------------------------------------
// /Story <story> command.
//   - /Story ke baad story likhi hai  -> story ki lines Shotbox server ke
//     POST /plan par bhejo, server ka output (JSON) seedha json.js ke
//     sendJson ko do.
//   - Story nahi likhi (sirf /Story)  -> chhota guidance message user ko.
// User ko aur koi reply nahi. Error aaye toh throw (bot_command.js ka
// try/catch reportError se Error topic mein bhejta hai).
//
// ------------------------------------------------------------
// bot_command.js mein ye 2 cheezein jodni hain (RULE 3):
//   Section 1 (import):  import { storyCommand } from './commands/story.js';
//   Section 2 (rules):   story: storyCommand,
// Env table mein (database.js getEnv):  SHOTBOX_URL = https://shotbox-studio.onrender.com/
// ------------------------------------------------------------
// Shotbox API (POST /plan) body:
//   { fps: 15|20|25, seconds: 1..60, story: [line, line, ...], mock: false }
//   Story: 1 se 30 lines, har line max 200 characters.
//   Har line ko kam se kam 6 frames chahiye (lines * 6 <= fps * seconds).
// ============================================================


// ============================================================
// 1. IMPORTS
// ============================================================
import { fetch } from 'sdk';
import { sendTo } from '../reporter.js';
import { getEnv } from '../database.js';
import { sendJson } from '../fields/document/json.js';


// ============================================================
// 2. SETTINGS  (yahin se badlo, neeche kuch nahi)
// ============================================================
const ENV_KEY = 'SHOTBOX_URL';   // env table ki key
const PATH = '/plan';            // server ka endpoint
const FPS = 15;                  // 15, 20 ya 25
const SECONDS_PER_LINE = 1;      // har line ke liye kitne second (total 1..60 mein clamp hota hai)

const GUIDE =
  '/Story ke baad apni story likho, har line nayi line mein.\n\n' +
  'Jaise:\n' +
  '/Story\n' +
  'gaon ke paas ek talab tha.\n' +
  'subah pakshi paani peene aate the.';


// ============================================================
// 3. COMMAND
// ------------------------------------------------------------
// Handler ko milta hai: (message, ctx, info)   info = { command, args }
// ============================================================
export async function storyCommand(message, ctx, info) {
  // Step 1: message.text se command wala pehla shabd hata do, baaki story
  const text = (message.text || '').replace(/^\/\S+\s*/, '').trim();

  // Step 2: story nahi hai toh guidance, server ko kuch nahi
  if (!text) {
    await sendTo(message.chat.id, GUIDE);
    return;
  }

  // Step 3: har nayi line = ek story line (khali lines hata do)
  const story = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const seconds = Math.min(60, Math.max(1, story.length * SECONDS_PER_LINE));

  // Step 4: server URL env se
  const base = await getEnv(ENV_KEY);
  if (!base) throw new Error('env missing: ' + ENV_KEY);
  const url = base.replace(/\/+$/, '') + PATH;

  // Step 5: sirf story (+ fps/seconds jo server maangta hai) bhejo
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fps: FPS, seconds, story, mock: false }),
  });
  if (!res.ok) {
    throw new Error('Shotbox server ' + res.status + ' ' + res.statusText);
  }

  // Step 6: server ka output json.js ko do
  const output = await res.json();
  await sendJson(output, ctx);
}
