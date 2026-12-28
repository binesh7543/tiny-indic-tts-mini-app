# Large Technology Model Bot — System Architecture

> Yeh document repository ke current `main` branch ke code ke mutabik hai.  
> Telegram Bot ka runtime Telegram Serverless par hai; deployment GitHub Actions se hota hai.

## 1. System overview

Is project ke do main runtime flows hain:

1. **Telegram bot flow:** Telegram messages ko handler aur command/field modules process karte hain.
2. **Mini App flow:** `public/` ke HTML pages Telegram Serverless endpoints ko call karte hain; endpoints access check karke database se kaam karte hain.

GitHub Actions workflow `tgcloud/` code aur Mini App ko Telegram Serverless par deploy karta hai.

## 2. High-level connection diagram

```mermaid
flowchart TD
    User[Telegram user] --> Telegram[Telegram Bot / WebApp]
    Telegram --> Handler[tgcloud/handlers/message.js]

    Handler -->|bot_command entity| BotCommand[tgcloud/lib/bot_command.js]
    Handler -->|normal text field| TextField[tgcloud/lib/fields/text.js]

    BotCommand --> Commands[tgcloud/lib/commands/*.js]
    Commands --> Reporter[tgcloud/lib/reporter.js]
    Commands --> DB[tgcloud/lib/database.js]
    Commands --> ACLHelper[tgcloud/lib/acl.js]
    Commands --> AccessLayer[tgcloud/lib/user_db_handler.js]
    Commands --> AppURL[tgcloud/lib/app_url.js]

    TextField --> Pollinations[Pollinations Text API]
    TextField --> DB
    TextField --> Reporter

    User -->|Mini App opens| Pages[public/*.html]
    Pages -->|Serverless.call: env_h| EnvEndpoint[tgcloud/endpoints/env_h.js]
    Pages -->|Serverless.call: acl_h| ACLEndpoint[tgcloud/endpoints/acl_h.js]

    EnvEndpoint --> ACLHelper
    EnvEndpoint --> DB
    EnvEndpoint --> Reporter

    ACLEndpoint --> AccessLayer
    AccessLayer --> DB
    AccessLayer --> Reporter

    DB --> Schema[tgcloud/schema.js]
    DB --> TelegramAPI[Telegram API via SDK]
    Reporter --> TelegramAPI
    AppURL --> TelegramAPI

    GitHub[GitHub repository] --> Actions[.github/workflows/deploy.yml]
    Actions -->|tgcloud CLI push| Serverless[Telegram Serverless]
    Serverless --> Telegram
```

## 3. Repository file map

```text
.github/
  workflows/
    deploy.yml                # GitHub Actions: checks, diagnostics, deployment

public/
  index.html                  # Mini App home page
  env.html                    # Environment key read/save UI; calls env_h
  acl.html                    # ACL management UI; calls acl_h

tgcloud/
  handlers/
    message.js                # Telegram message dispatcher

  endpoints/
    env_h.js                  # Mini App ENV actions: check, read, save
    acl_h.js                  # Mini App ACL actions: check, save

  lib/
    bot_command.js            # Command name -> command function routing
    app_url.js                # Mini App URL lookup and page URL creation
    acl.js                    # Reads ACL level and creates level/user/time string
    database.js               # Central database operations
    env.js                    # getSecret helper for internal ENV reads
    reporter.js               # Central Telegram messages and admin reports
    user_db_handler.js        # ACL read/write permission checks and saves

    commands/
      start.js                # /start: user record update, then default response
      hi.js                   # /hi response
      envdb.js                # /envdb: opens ENV page for permitted users
      acldb.js                # /acldb: checks access and opens ACL page
      default.js              # Unknown command response

    fields/
      text.js                 # Normal text -> Pollinations API -> Telegram reply

  schema.js                   # SQLite table definitions: users, env, acl

README.md                     # Project notes; some sections may describe older code
Development Rule.md           # Development and layer rules
#develop.md                   # Additional development rules
deploy_error_diagnostics_update.m
                              # Notes about deployment diagnostics
```

## 4. Telegram message flow

### Commands

1. Telegram Serverless message update ko `tgcloud/handlers/message.js` deta hai.
2. `message.js` `bot_command` entity milne par `tgcloud/lib/bot_command.js` ko call karta hai.
3. `bot_command.js` command ko `commands` mapping se route karta hai:
   - `/start` → `commands/start.js`
   - `/hi` → `commands/hi.js`
   - `/envdb` → `commands/envdb.js`
   - `/acldb` → `commands/acldb.js`
   - unknown command → `commands/default.js`
4. Command response bhejne ke liye `reporter.js` ka `sendTo()` use hota hai.
5. `/start` user record ke liye `database.js` ke `getUser()` / `saveUser()` functions use karta hai.

### Normal text

1. `message.js` normal text ko `tgcloud/lib/fields/text.js` tak bhejta hai.
2. `text.js` `POLLINATIONS_TEXT_URL` ENV value database se padhta hai; value na mile toh default Pollinations URL use hota hai.
3. Text Pollinations API ko bheja jata hai.
4. Response Telegram user ko `reporter.js` ke `sendTo()` se bheja jata hai.

## 5. Mini App request flow

### ENV page

```text
/acldb or /envdb
  -> command checks/chooses page
  -> public/env.html
  -> Telegram.WebApp.Serverless.call("env_h", action)
  -> tgcloud/endpoints/env_h.js
  -> access-level check via tgcloud/lib/acl.js
  -> tgcloud/lib/database.js
  -> tgcloud/schema.js: env table
```

`env_h.js` supports:

- `check`: current user ka access check
- `read`: ENV key ki value read
- `save`: ENV key/value save

ENV access ke liye endpoint level `40` ya zyada maangta hai. User identity endpoint `ctx.initData.user.id` se leta hai.

### ACL page

```text
/acldb
  -> commands/acldb.js access check
  -> public/acl.html
  -> Telegram.WebApp.Serverless.call("acl_h", action)
  -> tgcloud/endpoints/acl_h.js
  -> tgcloud/lib/user_db_handler.js
  -> tgcloud/lib/database.js
  -> tgcloud/schema.js: acl table
```

`acl_h.js` supports:

- `check`: ACL page dekhne ke liye access check
- `save`: kisi target ID ka access level save

ACL page dekhne ke liye level `40` chahiye. ACL level change karne ke liye `user_db_handler.js` mein `WRITE_NEED = 100` set hai.

## 6. Database and shared services

### Database

`tgcloud/lib/database.js` database operations ka central module hai. Yeh `tgcloud/schema.js` se table definitions import karta hai:

| Table | Use |
|---|---|
| `users` | Telegram user ID, name aur creation time |
| `env` | Key/value configuration |
| `acl` | User/chat access level |

### ACL helpers

- `tgcloud/lib/acl.js` database se level read karke level, ID aur UTC time ko jodkar string banata hai. `env_h.js`, `envdb.js` is string ke pehle teen characters se level check karte hain.
- `tgcloud/lib/user_db_handler.js` `readAccess()`, `writeAccess()` aur `saveAccess()` ke zariye ACL decisions aur ACL writes handle karta hai. `acl_h.js` aur `acldb.js` is layer ka use karte hain.

### Reporter

`tgcloud/lib/reporter.js` Telegram message/report bhejne ka shared module hai:

- `sendTo()` user ya group ko message bhejta hai.
- `reportError()` admin error topic mein error bhejta hai.
- `reportNewType()` unknown message type ki report bhejta hai.
- `reportChange()` ENV/ACL data change hone ka notice bhejta hai.

### Mini App URL

`tgcloud/lib/app_url.js` `getAppUrl()` aur `getPageUrl()` deta hai. Yeh Telegram menu button se URL lene ki koshish karta hai aur zaroorat par fallback URL use karta hai.

## 7. Deployment flow

```text
Commit to main with [deploy] in commit message
             OR
Manual workflow_dispatch
             |
             v
.github/workflows/deploy.yml
  -> checkout repository
  -> setup Node.js
  -> create tgcloud.jsonc for public/
  -> check public/index.html
  -> verify TGCLOUD_TOKEN secret
  -> tgcloud fetch and status
  -> JavaScript syntax check (warning-only)
  -> run handler and endpoint diagnostics
  -> tgcloud push
  -> write GitHub Actions summary
```

`TGCLOUD_TOKEN` GitHub Actions secret hona chahiye. Workflow mein optional Telegram deployment notifications ke liye `TELEGRAM_BOT_TOKEN` aur `TELEGRAM_CHAT_ID` secrets bhi use kiye ja sakte hain.

## 8. Security boundaries

- Mini App ke frontend ko authorization ka final decision nahi lena chahiye; sensitive operations ka check backend endpoint par hota hai.
- Endpoints Telegram Serverless context ke `ctx.initData.user.id` se user identity lete hain.
- ENV values ko logs/reports mein expose nahi karna chahiye.
- Deployment credentials repository code mein nahi, GitHub Secrets mein hone chahiye.

## 9. Current-code notes

- README mein `tgcloud/endpoints/hello.js` aur `tgcloud/lib/greeting.js` ka example diya gaya hai, lekin current repository listing mein yeh files nahi hain. README ka woh hissa current implementation se match nahi karta.
- `public/acl.html` ka delete action filhaal row ko page ke DOM se hatata hai; `acl_h.js` mein delete backend action abhi commented/future work hai. Isliye UI se delete hone ka matlab database se delete hona nahi hai.
- Root listing mein `package.json` nahi dikha. Deployment workflow `tgcloud.jsonc` ko har run mein generate karta hai.
- `public/index.html` ka navigation `settings.html` link karta hai, lekin current `public/` listing mein `settings.html` nahi dikhta.