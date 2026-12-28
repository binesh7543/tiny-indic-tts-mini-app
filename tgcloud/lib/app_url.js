// tgcloud/lib/app_url.js
// ============================================================
// 0. INTRO
// ------------------------------------------------------------
// Mini App (HTML pages) ka address deti hai. URL kisi file mein
// hard-code nahi hota, bot ke menu button se aata hai.
//
// getAppUrl()          -> Mini App ka base URL (hamesha '/' par khatam)
// getPageUrl(page)     -> base + page, jaise getPageUrl('settings.html')
//
// Kaise milta hai: api.getChatMenuButton() bot ka menu button batata
// hai. Button type 'web_app' ho toh uska url hi Mini App ka address hai.
// Menu button web_app nahi hai (ya call fail hua) toh neeche
// FALLBACK_URL use hota hai. Badalna ho toh sirf wo ek line.
//
// Yeh file kisi ko message nahi bhejti aur db nahi chhuti.
// Kabhi throw nahi karti, fail hua toh console.error + fallback.
// ============================================================
import { api } from 'sdk';

// ============================================================
// 1. SETTINGS
// ------------------------------------------------------------
// Menu button se URL na mile tabhi yeh use hoga.
// ============================================================
const FALLBACK_URL = 'https://app8765436930.tgcloud.ai/acl';


// ============================================================
// 2. BASE URL
// ============================================================
export async function getAppUrl() {
  try {
    const menu = await api.getChatMenuButton({});
    const url = menu && menu.type === 'web_app' && menu.web_app
      ? menu.web_app.url
      : null;
    if (url) return url.replace(/\/?$/, '/');
    console.error('[app_url] menu button web_app nahi hai, fallback URL use hua');
  } catch (err) {
    console.error('[app_url] getChatMenuButton failed, fallback URL use hua:', err);
  }
  return FALLBACK_URL;
}


// ============================================================
// 3. PAGE URL
// ============================================================
// page: 'settings.html' jaisa naam (shuru mein '/' ho toh bhi chalega)
export async function getPageUrl(page) {
  const base = await getAppUrl();
  return base + String(page).replace(/^\/+/, '');
}
