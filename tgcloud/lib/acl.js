// tgcloud/lib/acl.js
// ============================================================
// 0. INTRO
// ------------------------------------------------------------
// ACL file. Yeh database se user ka level nikaalti hai.
// Level (1/2/3 digit), Chat ID, aur current UTC time ko
// jod kar ek secure string banati hai aur return karti hai.
// Yeh khud koi message nahi bhejti, sirf data provide karti hai.
// ============================================================
import { getLevel } from './database.js';

// ============================================================
// 1. ACL EXPORT
// ============================================================
export async function generateAclUnit(chatId) {
  // 1. Database se level lo
  let level = await getLevel(chatId);

  // Agar level null hai (user DB mein nahi hai), toh 0 maan lo
  if (level === null || level === undefined) {
    level = 0;
  }

  // 2. Level ko 3-digit string banayo (jaise 5 -> "005", 40 -> "040", 100 -> "100")
  const paddedLevel = String(level).padStart(3, '0');

  // 3. Chat ID string mein lo
  const idString = String(chatId);

  // 4. Current UTC timestamp seconds mein lo
  const utcTime = Math.floor(Date.now() / 1000);

  // 5. Sabko jod kar string banao (040 + 987654321 + 1700000000)
  const unitString = `${paddedLevel}${idString}${utcTime}`;

  // 6. Return kar do
  return unitString;
}
