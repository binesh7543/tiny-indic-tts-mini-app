<div align="center">

# 🚀 LTM Bot Development Architecture
### *Official Engineering Guidelines & System Rules*

<br>

[![Status](https://img.shields.io/badge/Status-Active%20Production-success?style=for-the-badge&logo=git&logoColor=white)]()
[![Security](https://img.shields.io/badge/Deploy-GitHub%20Only-blue?style=for-the-badge&logo=github&logoColor=white)]()
[![Database](https://img.shields.io/badge/Database-Async%20SQLite-orange?style=for-the-badge&logo=sqlite&logoColor=white)]()

</div>

---

## 📌 Executive Summary
> **Core Philosophy:** Working code ko kabhi break nahi karna hai (`RULE 0`). Naye features hamesha modular layers ke through add honge.

---

## ⚙️ Core Architecture Rules

### 🔹 RULE 0: Kaam Karne Ka Tareeka
* **Upgradation:** Jo code pehle se bana hai, wahi upgrade hoga. Bina bole kuch delete nahi hoga.
* **Approach:** Pehle problem define karo, phir code likho.
* **Scope:** Ek time par sirf ek hi file par kaam hoga.

### 💬 RULE 1: Message Management (`lib/reporter.js`)
Koi bhi file seedha `api.sendMessage` nahi chalayegi. Sab kuch reporter ke through jayega.

| Operation | Function Signature | Purpose |
| :--- | :--- | :--- |
| **User Message** | `sendTo(chat_id, text, options, meta)` | Normal ya broadcast messaging |
| **Error Logging** | `reportError(source, err, ctx)` | Dedicated error tracking topic |
| **Unknown Types** | `reportNewType(type, message)` | Unhandled payloads handling |

> *Note: `sendTo` kabhi throw nahi karta, failure par `null` return karta hai taaki app crash na ho.*

### 🗄️ RULE 2: Database Layer (`lib/database.js`)
Saare database operations asynchronous hain aur sirf designated functions ke through execute honge.

* `getUser(chatId)` $\rightarrow$ Fetches user row or `null`
* `saveUser(chatId, fullName)` $\rightarrow$ Creates new user or updates name
* `getEnv(key)` / `setEnv(key, value)` $\rightarrow$ Environment configuration handler
* `getLevel(chatId)` / `setLevel(chatId, level)` $\rightarrow$ User privilege/level manager

---

## 🔌 Extension & Connectivity Rules

### 🧩 RULE 3: Naya Command Jodna
1. **Create:** `lib/commands/<naam>.js` banao aur `<naam>Command(message, ctx, info)` export karo.
2. **Import:** `lib/bot_command.js` ke Section 1 mein import line add karo.
3. **Register:** Section 2 mein mapping do: `<naam>: <naam>Command,`
4. 🔒 **Lock:** Section 3 (runner) पुरी tarah locked hai, usse kabhi nahi badalna.

### 🌐 RULE 4: Layer Connection Hierarchy
* Command File $\rightarrow$ Response: `reporter.sendTo`
* Command File $\rightarrow$ Data: `lib/database.js`
* Exception Handling $\rightarrow$ `reporter.reportError`
* *Note: `reporter.js` aur `database.js` ek doosre par dependent nahi hain (lowest layers).*

---

## 📱 Mini App & Deployment Protocols

### 📱 RULE 5: Mini App URL Routing (`lib/app_url.js`)
* Koi bhi file khud ka hardcoded Mini App URL nahi banayegi.
* `getAppUrl()` $\rightarrow$ Base address (default page)
* `getPageUrl('naam.html')` $\rightarrow$ Base + specific page route
* *Fallback logic sirf `app_url.js` ke andar handle hoga.*

### 🛡️ RULE 6: Deployment Protocol (GitHub Exclusive)
> ⚠️ **CRITICAL WARNING:** Termux (`tgcloud` CLI) se `push` kabhi nahi karna hai!
* Termux ka folder ek purana snapshot hai. Wahan se push karne par cloud ka live code overwrite ho jayega.
* **Allowed on Termux:** Sirf status check karna (`status`), changes dekhna (`diff`), aur webhook manage karna.

### 🔒 RULE 7: ACL Checking — System Design, Env & Sensitive Operations ke liye Compulsory
Har general file, standard message handle, ya normal command ke liye ACL check zaroori nahi hai. Lekin jab bhi kisi **system-level sensitive data ya configuration** (jaise `env` table ka data, core system settings, ya admin/privilege assignments) ko read, write, ya update kiya jayega, toh us backend **handle** ya **endpoint** ke liye ACL checking **compulsory** hai. (Yahan handle aur endpoint dono backend processing locations hain — handle message-side operations ke liye aur endpoint HTML/Mini App page connection ke liye).

- **Kaise check karein:** `lib/acl.js` ke `generateAclUnit(chatId)` ko call karo. Jo string aayegi (jaise `"040987654321..."`), uska pehla **3 digit** (level) nikaalo.
- **Rule:** Agar wo level `>= 40` hai, tabhi us user ko data read, write ya save karne ki permission hogi.
- **Kahan check karein:** Ye check hamesha **Backend (Handle / Endpoint)** mein hoga, HTML/Frontend mein nahi. Frontend sirf Telegram ki ID bhejega, decision backend lega.
- **Fail hone par:** Agar level 40 se kam hai, toh Handle/Endpoint turant request reject kar dega aur koi data return nahi karega.

---

<div align="center">
  <i>Maintained with ❤️ for LTM Bot Ecosystem</i>
</div>
