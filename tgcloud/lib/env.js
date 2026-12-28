// tgcloud/lib/env.js
// ============================================================
// ENV PADHNE KA KAAM (sirf yahan)
// ------------------------------------------------------------
// Bot ki koi bhi file ko env ki value chahiye (jaise AI API key)
// toh sirf yahan se maange: getSecret('KEY_NAAM')
//
// - Sirf padhti hai, kuch likhti nahi (likhna /envdb page ka kaam hai)
// - Koi ACL check nahi (yeh bot ka andar ka kaam hai, user ka nahi)
// - Value kabhi user ko ya error report mein nahi jayegi
// - Na mile ya error aaye toh null; maangne wali file sambhalegi
// ============================================================
import { getEnv } from './database.js';
import { reportError } from './reporter.js';

// env se value lo. Na mile ya error aaye toh null.
// ctx optional hai, bas error report mein area/update_id ke liye.
export async function getSecret(key, ctx) {
  try {
    const value = await getEnv(key);
    return value ?? null;
  } catch (err) {
    // Sirf key ka NAAM report hota hai, value nahi.
    await reportError(`env.getSecret(${key})`, err, ctx);
    return null;
  }
}
