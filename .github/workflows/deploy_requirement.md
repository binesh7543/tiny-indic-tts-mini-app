# deploy.yml - Requirement aur Use kaise karein
## Ye file kya karti hai
GitHub Actions se Telegram Serverless project (code + Mini App) deploy karti hai.
## 1. Kahan rakhni hai
`.github/workflows/deploy.yml`
## 2. Repo me ye hona chahiye
- `tgcloud/` folder (code; `handlers/`, `endpoints/`)
- `public/index.html` (zaroori, warna deploy fail)
- `tgcloud.jsonc` banane ki zaroorat nahi; workflow har run me khud likhta hai (purani file overwrite hogi)
## 3. GitHub Secrets
Settings > Secrets and variables > Actions > New repository secret
| Naam | Zaroori? | Kya hai |
|---|---|---|
| TGCLOUD_TOKEN | Haan | Serverless CLI token (bot owner se lo) |
| TELEGRAM_BOT_TOKEN | Nahi | BotFather wala bot token |
| TELEGRAM_CHAT_ID | Nahi | Numeric chat ID |
Aakhri dono me se ek bhi na ho to Telegram message skip hota hai.
Token kabhi code ya commit me mat likho.
## 4. Chalane ka tareeka
- `main` branch par push karo, commit message me `[deploy]` likho. Example: `fix reply text [deploy]`
- Ya: Actions tab > Telegram Serverless Deploy > Run workflow
`[deploy]` ke bina push par deploy nahi hota.
## 5. Run me kya hota hai
1. Checkout, Node 24 setup
2. `tgcloud.jsonc` banta hai, `public/index.html` check
3. Token check, `fetch`, `status`
4. Syntax check (sirf warning)
5. Har handler aur endpoint ko CLI se `run` karta hai; error aaya to deploy ruk jata hai
6. `push` (deploy)
7. Summary table aur Telegram message
Dhyan: step 5 me code sach me chalta hai, isliye handler/endpoint me aisa kaam na ho jo bina input ke data badal de.
## 6. Result kahan dekhein
Actions > run > Summary. Har step Pass/Fail, error details, version (`v0.<run number>`) aur time.
## 7. Aam errors
| Error | Kya karein |
|---|---|
| Missing TGCLOUD_TOKEN | Secret add karo |
| public/index.html nahi mili | File repo root ke `public/` me rakho |
| Error diagnostics failed | Summary me file aur line dekh kar theek karo |
## 8. Settings
- CLI version: `@tgcloud/cli@0.2.0` (badalna ho to sirf `CLI:` line)
- Timeout: 10 minute
- Ek time par ek hi deploy chalta hai
