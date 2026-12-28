# develop.md — LTM Bot (tgcloud) ke development rules

Koi bhi code likhte ya badalte waqt ye rules todne nahi hain.
Naya rule add karna ho to neeche ek naya section jodo (ek-ek karke).

---

## RULE 0: Kaam karne ka tareeka
- Jo code pehle se bana hai, wahi upgrade hoga. Bina bole kuch delete nahi hoga.
- Pehle problem define karo, phir code.
- Ek time pe ek hi file.
- Working code ko break nahi karna.

---

## RULE 1: Message bhejna — sirf `lib/reporter.js` se
Koi bhi file seedha `api.sendMessage` nahi chalayegi. Sab kuch reporter se jayega.

| Kaam | Function |
|------|----------|
| Normal user ko (ya kisi ko bhi) message | `sendTo(chat_id, text, options, meta)` |
| Error report (Error topic) | `reportError(source, err, ctx)` |
| Naya / unknown type report (New type topic) | `reportNewType(type, message)` |

- `sendTo` kabhi throw nahi karta, fail hua toh `null` return.
- Reporter kabhi crash nahi karega.
- Admin group ko bhejte waqt fail ho toh error report nahi hota (loop se bachne ke liye).

---

## RULE 2: Database — sirf `lib/database.js` se
Koi bhi file seedha db nahi chalayegi (technically ja sakti hai, lekin hamare rule mein nahi jana hai).
Sab kaam in functions se hoga, aur har call `async` hai, isliye hamesha `await`.

- `getUser(chatId)` -> user row ya `null`
- `saveUser(chatId, fullName)` -> naya user, ya sirf naam update
- `getEnv(key)` -> value ya `null`
- `setEnv(key, value)` -> value rakho, pehle se ho toh update
- `getLevel(chatId)` -> level (number) ya `null`
- `setLevel(chatId, level)` -> level rakho, pehle se ho toh update

---

## RULE 3: Naya command jodna
1. `lib/commands/<naam>.js` banao, usme `<naam>Command(message, ctx, info)` export karo.
2. `lib/bot_command.js` ke Section 1 mein ek import line.
3. `lib/bot_command.js` ke Section 2 mein ek line: `<naam>: <naam>Command,`
4. Section 3 (runner) LOCKED hai, kabhi nahi badalna.

`info = { command, args }`

---
## RULE 4: Kaun kisko call karta hai (connection)
- Command file -> user ko jawab: `reporter.sendTo`
- Command file -> data chahiye: `database.js`
- Koi bhi file -> error aaye: `reporter.reportError`
- Table mein na mila command / type: `reporter.reportNewType`
- `reporter.js` aur `database.js` aapas mein ek doosre ko kaam nahi dete, ye dono sabse neeche ki layer hain. (Update 16/11/2026: problem ye thi ki data save hone par kuch bhi pata nahi chalta tha, isliye ab `database.js` save/delete hone par `reporter.reportChange` ko call karta hai — bas itna hi exception hai.)
---

## RULE 5: Mini App ka URL — sirf `lib/app_url.js` se
Koi bhi file Mini App ka URL khud nahi likhegi. URL chahiye toh `app_url.js` se mangna.

- `getAppUrl()` -> base address (default page)
- `getPageUrl('naam.html')` -> base + page ka naam
- URL bot ke menu button se aata hai. Na mile toh `FALLBACK_URL`, wo sirf `app_url.js` mein.
- Jo function file mein bulao, wahi upar import line mein hona chahiye.
- Page ki HTML file Mini App mein pehle se honi chahiye, warna 404.

---

## RULE 6: Deploy sirf GitHub se
Termux (`tgcloud` CLI) se `push` kabhi nahi. Wahan ka folder purana snapshot hai, push karne par cloud ka asli code overwrite hoga. Termux sirf dekhne ke liye: `status`, `diff`, `webhook`.

## RULE 7: ACL Checking — System Design, Env & Sensitive Operations ke liye Compulsory

Har general file, standard message handle, ya normal command ke liye ACL check zaroori nahi hai. Lekin jab bhi kisi **system-level sensitive data ya configuration** (jaise `env` table ka data, core system settings, ya admin/privilege assignments) ko read, write, ya update kiya jayega, toh us backend **handle** ya **endpoint** ke liye ACL checking **compulsory** hai. (Yahan handle aur endpoint dono backend processing locations hain — handle message-side operations ke liye aur endpoint HTML/Mini App page connection ke liye).

- **Kaise check karein:** `lib/acl.js` ke `generateAclUnit(chatId)` ko call karo. Jo string aayegi (jaise `"040987654321..."`), uska pehla **3 digit** (level) nikaalo.
- **Rule:** Agar wo level `>= 40` hai, tabhi us user ko data read, write ya save karne ki permission hogi.
- **Kahan check karein:** Ye check hamesha **Backend (Handle / Endpoint)** mein hoga, HTML/Frontend mein nahi. Frontend sirf Telegram ki ID bhejega, decision backend lega.
- **Fail hone par:** Agar level 40 se kam hai, toh Handle/Endpoint turant request reject kar dega aur koi data return nahi karega.
- 
