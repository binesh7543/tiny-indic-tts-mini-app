# use system.md — Secret kaise use karna hai

## RULE 1: Secret ki value — sirf `lib/env.js` se
Bot ki koi bhi file ko secret chahiye toh sirf `getSecret(key, ctx)` se mange, seedha `getEnv` nahi.
- Sirf padhna hai, likhna nahi. Na mile toh `null`.
- Value kabhi user ko, error message mein ya reporter ke report mein nahi jayegi.
- Yahan ACL check nahi, kyunki yeh bot ka andar ka kaam hai.

## RULE 1 kaise use hoga
1. File ke upar import: `import { getSecret } from './env.js';`
2. Secret mango: `const secret = await getSecret('SECRET_NAAM', ctx);`
3. Na mile toh sambhalo: `if (!secret) { return; }`
