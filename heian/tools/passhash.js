// 結縁の合言葉のハッシュを作る： node heian/tools/passhash.js 合言葉
// 出てきた8桁を index.html の KANJIN_HASH に書く（合言葉そのものはリポジトリに書かない）
const t = String(process.argv.slice(2).join(" ")).normalize("NFKC").trim().toLowerCase();
if (!t) { console.log("使い方: node heian/tools/passhash.js 合言葉"); process.exit(1); }
let h = 0x811c9dc5;
for (const ch of t) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
console.log(h.toString(16).padStart(8, "0"));
