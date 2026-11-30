/* =========================================================
   1000万分の1 ― 室町版 自動点検（node muromachi/tests/check.js）
   全身分で数千の人生を自動で流し、次を確かめる。
   - 例外が出ないこと
   - 記録の文に undefined / NaN / 置換ミス（\1）などが混ざらないこと
   - 出典欄が空や undefined になっていないこと
   - 選択肢の見出し・説明がそろっていること
   - 振り返りが「誕生」で始まり「最期」で終わり、題と本文が食い違っていないこと
   - 平均寿命・5歳未満の死亡割合が想定の範囲にあること
   - 六道輪廻の持ち越し（宿世の傾き）が効いていること
   問題があれば一覧を出して終了コード1で終わる。
========================================================= */
"use strict";
const path = require("path");
const H = require(path.join(__dirname, "..", "engine.js"));

const N_EACH = +(process.argv[2] || 300);   // 身分ごとの人生の数
const N_RANDOM = +(process.argv[3] || 3000); // 生まれも確率どおりの人生の数
const problems = [];
const seen = new Set();
function bad(kind, msg, ctx) {
  const key = kind + "|" + msg;
  if (seen.has(key)) return;
  seen.add(key);
  problems.push({ kind, msg, ctx });
}
const BAD_TEXT = /undefined|NaN|\\1|\[object|null(?![a-z])|function \(|=>/;

function checkText(t, where, ctx) {
  if (typeof t !== "string" || !t.trim()) { bad("空の文", where, ctx); return; }
  if (BAD_TEXT.test(t)) bad("文の混入", where + "：" + t.slice(0, 80), ctx);
}
function checkLog(l, ctx) {
  checkText(l.t, "記録", ctx);
  if (l.src !== undefined && l.src !== null) {
    if (typeof l.src !== "string" || !l.src.trim() || /undefined|NaN/.test(l.src)) bad("出典欄", JSON.stringify(l.src) + "（" + String(l.t).slice(0, 40) + "）", ctx);
  }
}
function checkChoice(c, ctx) {
  checkText(c.title, "選択の題", ctx);
  checkText(c.lead, "選択の前置き（" + c.title + "）", ctx);
  if (!c.options || !c.options.length) bad("選択肢なし", c.title, ctx);
  for (const o of c.options || []) {
    checkText(o.label, "選択肢の見出し（" + c.title + "）", ctx);
    if (o.desc !== undefined) checkText(o.desc, "選択肢の説明（" + c.title + "）", ctx);
  }
  if (c.src !== undefined && (typeof c.src !== "string" || !c.src.trim())) bad("出典欄", "選択「" + c.title + "」の出典が空", ctx);
}
const ALBUM_RULE = {
  "子との別れ": /子「[^」]*」が.*亡くな|子に先立たれました/,
  "連れ合いとの別れ": /(夫|妻|連れ合い).*(亡くな|死|先立)/,
  "親との別れ": /(父|母).*が.*亡くな|親を見送りました/,
  "はじめての子": /人目の子（/,
  "結婚": /夫婦|所帯|嫁|結婚|請け出|連れ合いができ/,
  "最期": /死去/
};
function checkAlbum(r, ctx) {
  const a = r.album || [];
  if (!a.length) { bad("振り返り", "場面がない", ctx); return; }
  if (a[0].title !== "誕生") bad("振り返り", "最初が誕生でない：" + a[0].title, ctx);
  if (!a[a.length - 1].last) bad("振り返り", "最後が最期でない：" + a[a.length - 1].title, ctx);
  for (const e of a) {
    checkText(e.title, "振り返りの題", ctx);
    checkText(e.text, "振り返りの本文（" + e.title + "）", ctx);
    const rule = ALBUM_RULE[e.title];
    if (rule && !rule.test(e.text)) bad("振り返りの食い違い", e.title + "：" + e.text.slice(0, 60), ctx);
    if (!e.snap || !e.snap.st) bad("振り返り", "情景の記録がない：" + e.title, ctx);
  }
}

function live(opt) {
  const s = H.newLife(opt);
  const ctx = { st: s.birthStatus, year: s.birthYear };
  let guard = 0;
  try {
    while (s.alive && guard++ < 3000) {
      if (H.isMilestone(s.age) && s.flags._chk !== s.age) {
        s.flags._chk = s.age;
        const o = H.planOptions(s);
        for (const p of o) { checkText(p.label, "過ごし方の見出し", ctx); checkText(p.short, "過ごし方の略称（" + p.id + "）", ctx); }
        if (o.length) H.setPlan(s, o[Math.floor(Math.random() * o.length)].id);
        const so = H.spendOptions(s);
        for (const x of so) { checkText(x.label, "財の使い道の見出し", ctx); checkText(x.desc, "財の使い道の説明（" + x.label + "）", ctx); }
        const ok2 = so.filter(x => !x.disabled);
        if (ok2.length && Math.random() < 0.7) { const lg = H.spend(s, ok2[Math.floor(Math.random() * ok2.length)].label); if (lg) for (const l of lg) checkLog(l, ctx); }
      }
      if (Math.random() < 0.05) { const y = H.yojoInfo(s); if (y && y.can) H.yojo(s); }
      const r = H.advance(s);
      if (r.choice) {
        checkChoice(r.choice, ctx);
        const ok = r.choice.options.map((o, i) => o.disabled ? -1 : i).filter(i => i >= 0);
        if (!ok.length) { bad("選べない選択", r.choice.title, ctx); break; }
        H.choose(s, ok[Math.floor(Math.random() * ok.length)]);
      }
      const rk = H.riskOf(s);
      if (!(rk.p >= 0) || rk.p > 1.5) bad("危うさの値", String(rk.p), ctx);
    }
  } catch (e) {
    bad("例外", e.message + " " + (e.stack || "").split("\n")[1], ctx);
    return null;
  }
  if (s.alive) bad("終わらない人生", "3000手で終わらず（数え" + (s.age + 1) + "）", ctx);
  for (const l of s.logs) checkLog(l, ctx);
  for (const k of ["hp", "sai", "en", "toku"]) if (!(s[k] >= 0 && s[k] <= 100)) bad("能力値", k + "=" + s[k], ctx);
  if (!isFinite(s.wealth)) bad("財", String(s.wealth), ctx);
  const r = H.summary(s);
  for (const k of ["name", "epithet", "cause", "finalLabel", "birthLabel"]) checkText(r[k], "過去帳の" + k, ctx);
  if (!["gokuraku", "rinne", "jigoku"].includes(r.ojo.k)) bad("往生判定", r.ojo.k, ctx);
  checkAlbum(r, ctx);
  return s;
}

const t0 = Date.now();
const BIRTHS = ["hyakusho", "gyomin", "machishu", "bashaku", "kokujin", "genin", "geino", "shugo", "kuge", "kouzoku"];
for (const st of BIRTHS) for (let i = 0; i < N_EACH; i++) live({ status: st });
const ages = [];
for (let i = 0; i < N_RANDOM; i++) { const s = live({}); if (s) ages.push(s.age); }

// 統計の範囲
const mean = ages.reduce((a, b) => a + b, 0) / ages.length;
const under5 = ages.filter(a => a < 5).length / ages.length;
if (ages.length >= 1000) {
  // 室町版：年齢別の死亡率は平安版と同じだが、飢饉（応永・寛正・天文）と戦乱の上乗せがあるため、平均は25歳前後になる
  if (mean < 23 || mean > 30) bad("平均寿命", mean.toFixed(1) + "歳（想定23〜30）");
  if (under5 < 0.27 || under5 > 0.42) bad("5歳未満の死亡", (under5 * 100).toFixed(0) + "%（想定27〜42%）");
}
// 六道輪廻の持ち越し
const share = (sh) => { let g = 0; for (let i = 0; i < 20000; i++) { const st = H.newLife({ shuku: sh }).birthStatus; if (st === "kokujin" || st === "shugo" || st === "kuge") g++; } return g / 20000; };
const up = share(70), base = share(0), down = share(-60);
if (!(up > base && base > down)) bad("宿世の傾き", "恵まれた生まれの割合 +70:" + up + " 0:" + base + " -60:" + down);
for (const k of ["gokuraku", "rinne", "jigoku"]) {
  const nk = H.nextKarma(k, 50);
  if (!(isFinite(nk.shuku) && isFinite(nk.kudoku))) bad("持ち越し", k);
}

console.log("人生 " + (BIRTHS.length * N_EACH + N_RANDOM) + " 回（" + ((Date.now() - t0) / 1000).toFixed(1) + "秒）　平均寿命 " + mean.toFixed(1) + "歳　5歳未満 " + (under5 * 100).toFixed(0) + "%　恵まれた生まれ +70:" + (up * 100).toFixed(1) + "% 0:" + (base * 100).toFixed(1) + "% -60:" + (down * 100).toFixed(1) + "%");
if (problems.length) {
  console.log("問題 " + problems.length + " 件");
  for (const p of problems) console.log("・[" + p.kind + "] " + p.msg + (p.ctx ? "　（" + p.ctx.st + "、" + p.ctx.year + "年生まれ）" : ""));
  process.exit(1);
}
console.log("問題なし");
