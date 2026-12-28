# Deploy Error Diagnostics Update

**Project:** Large Technology Model Bot (`@Largetechnologymodel_bot`) **File changed:** `.github/workflows/deploy.yml` **Status:** Tested aur kaam kar raha hai (GitHub Actions)

---

## 1. Problem kya thi

`tgcloud push` me code galat hone par sirf ye aata tha:

```text
Error: Compilation failed
```

File, line aur column nahi milti thi. Ek saath kai files badalne par pata nahi chalta tha ki galti kis file me hai.

---

## 2. Kya update hua

`deploy.yml` me ek naya step jura: **"Error diagnostics (run handlers and endpoints)"**.

Ye step `Check deployment status` ke baad aur `Deploy complete project` se pehle chalta hai. Baaki steps same hain.

Ye step:

- `tgcloud/handlers/*.js` aur `tgcloud/endpoints/*.js` ke har module pe `@tgcloud/cli run <module>` chalata hai.
- Kisi bhi `✗` ya non-zero exit pe fail hota hai.
- Fail hone par `push` nahi chalta, to galat code deploy nahi hota.
- Error me line aur column mile to GitHub annotation me file, line, col dikhata hai.

Script me `set +e` bhi hai, kyunki GitHub ka `shell: bash` `-e` ke saath chalta hai. Iske bina script error aate hi ruk jati thi aur output print nahi hota tha.

---

## 3. Isko use kaise karein

1. Code GitHub me update karo (`tgcloud/handlers/`, `tgcloud/endpoints/`, `tgcloud/lib/`).
2. Commit message me `[deploy]` likho. Bina `[deploy]` ke workflow nahi chalega (manual run `workflow_dispatch` se bhi ho sakta hai).
3. GitHub me **Actions** tab kholo aur latest run dekho.
4. "Error diagnostics" step dekho:
   - **Green:** `Error diagnostics passed. No errors found.` aaya, to aage `push` chalega.
   - **Red:** log me `✗ Module error: ... [file:line:col]` dikhega aur `Deploy stopped before push.` aayega.

### Error kaise padhein

```text
✗ Module error: SyntaxError: Unexpected token ';' [handlers/message:5:16]
```

| Hissa | Matlab |
| --- | --- |
| `SyntaxError: Unexpected token ';'` | galti ka type |
| `handlers/message` | file (`tgcloud/handlers/message.js`) |
| `5` | line number |
| `16` | column number |

---

## 4. Test result (verified)

| Test | Result |
| --- | --- |
| Handler me galat syntax (`const text = ;`) | `handlers/message:5:16` pakda gaya, deploy ruka |
| Termux me handler `run` | exact file, line, column mili |
| Termux me lib me galat syntax, handler import kare | error me lib ki file aur line aayi (`lib/diag_lib:2:13`) |
| Sahi echo handler | `run` ne error nahi diya, step green, deploy hua |
| Valid handler pe `run` | koi message nahi gaya (`message.chat` khali hone se `return` ho gaya) |

---

## 5. Naming aur limits

- Module naam me **hyphen nahi**, sirf underscore (`MODULE_NAME_INVALID`).
- Handler ka naam `message` hi chalta hai. Custom handler naam `run` me invalid mila.
- `lib/` files pe `run` seedha nahi chalta. Lib ka error tabhi pakda jata hai jab koi handler ya endpoint usko import kare. Jo lib kahin import nahi hoti, uska syntax error is check me nahi aayega.
- `push --debug` bhi sirf generic `COMPILE_FAILED` deta hai, isliye `run` wala step zaroori hai.
- `run` valid endpoint ko execute bhi karta hai. Endpoint me `sendMessage` ya DB insert ho to CI me chal sakta hai. Agar kisi endpoint ka runtime error deploy rokne lage, to rule ko sirf `Module error` tak seemit karna padega.

---

## 6. Security

- `TGCLOUD_TOKEN` sirf GitHub Secrets me rahega, code me kabhi nahi.
- `tgcloud` CLI token aur Telegram Bot API token alag credentials hain.

---

## 7. Abhi pending

- External server se Telegram message bhejne ka workflow aur authentication check.
- Combined Handler + Endpoint + Lib test.
- Status step ki warning: bot ka deployed Mini App project se manage nahi hota. Manage karna ho to `tgcloud.jsonc` me `"static"` block jodo, nahi to `"static": false`.
