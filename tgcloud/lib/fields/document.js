// tgcloud/lib/fields/document.js
// ============================================================
// 0. INTRO
// ------------------------------------------------------------
// message.document aaya toh handlers/message.js yeh file chalata hai.
// Kaam: dekhna kaunsa document aaya (json, zip ...) aur uski apni
// handler file chalana. Jiska handler abhi nahi bana, woh reporter
// ke zariye "New type" topic mein "document: <type>" naam se jaata hai.
//
// Naya document type add karna (jaise "json"):
//   1) Section 1 mein ek import line
//   2) Section 2 mein ek rule line
// Section 3 (runner) kabhi nahi badalna.
//
// Abhi chalu: koi specific type nahi (sab "New type" topic mein report hote hain)
// ============================================================


// ============================================================
// 1. IMPORTS  (import tabhi jodo jab file ban chuki ho)
// ============================================================
import { reportNewType } from '../reporter.js';
import { jsonDocument } from './document/json.js';  // <- aage aise add karenge
// import { zipDocument } from './document/zip.js';


// ============================================================
// 2. RULES  (document type  ->  kaunsa handler chalega)
// ------------------------------------------------------------
// Key = file extension (chhote akshar, bina dot ke).
// Handler ko milta hai: (message, ctx, doc)
//   doc = { name, mime, size, ext }
// ============================================================
const rules = {
   json: jsonDocument,
  // zip: zipDocument,
};



// ============================================================
// 3. RUNNER  (LOCKED - ise mat badalna)
// ------------------------------------------------------------
// Step 1: message.document se name, mime, size, ext nikalo.
// Step 2: ext ka handler rules mein ho toh chalao.
// Step 3: handler na ho toh "document: <ext>" naam se New type report.
// Error handling message.js mein hai (field ke andar try/catch).
// ============================================================

function getExt(name) {
  const i = (name || '').lastIndexOf('.');
  return i > -1 ? name.slice(i + 1).toLowerCase() : '';
}

export async function documentField(message, ctx) {
  // Step 1
  const d = message.document;
  const doc = {
    name: d.file_name || '',
    mime: d.mime_type || '',
    size: d.file_size || 0,
    ext: getExt(d.file_name),
  };

  // Step 2
  const handler = rules[doc.ext];
  if (handler) {
    await handler(message, ctx, doc);
    return;
  }

  // Step 3
  await reportNewType('document: ' + (doc.ext || doc.mime || 'unknown'), message);
}
