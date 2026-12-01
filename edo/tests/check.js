/* =========================================================
   3000万分の1 ― 江戸版 自動点検（node edo/tests/check.js）
   全身分で数千の人生を自動で流し、次を確かめる。
   - 例外が出ないこと
   - 記録の文に undefined / NaN / 置換ミス（\1）などが混ざらないこと
   - 出典欄が空や undefined になっていないこと
   - 選択肢の見出し・説明がそろっていること
   - 振り返りが「誕生」で始まり「最期」で終わり、題と本文が食い違っていないこと
   - 平均寿命・5歳未満の死亡割合が想定の範囲にあること
   - 六道輪廻の持ち越し（宿世の傾き）が効いていること
   - 家を継ぐ：跡取りの受け渡し・同じ版と次の版での続き・孫の代・家の綴り（docs/ie.md）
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
function checkAlbum(r, ctx, E) {
  const a = r.album || [];
  if (!a.length) { bad("振り返り", "場面がない", ctx); return; }
  if (a[0].title !== (r.ie ? "家を継ぐ" : "誕生")) bad("振り返り", "最初が" + (r.ie ? "家を継ぐ" : "誕生") + "でない：" + a[0].title, ctx);
  if (!a[a.length - 1].last) bad("振り返り", "最後が最期でない：" + a[a.length - 1].title, ctx);
  for (const e of a) {
    checkText(e.title, "振り返りの題", ctx);
    checkText(e.text, "振り返りの本文（" + e.title + "）", ctx);
    const rule = !E || E === H ? ALBUM_RULE[e.title] : null; // 振り返りの文の決まりは版ごとに違う
    if (rule && !rule.test(e.text)) bad("振り返りの食い違い", e.title + "：" + e.text.slice(0, 60), ctx);
    if (!e.snap || !e.snap.st) bad("振り返り", "情景の記録がない：" + e.title, ctx);
  }
}

function live(opt, E, ctx0) {
  E = E || H;
  const s = opt._pre || E.newLife(opt);
  const ctx = ctx0 || { st: s.birthStatus, year: s.birthYear };
  let guard = 0;
  try {
    while (s.alive && guard++ < 3000) {
      if (E.isMilestone(s.age) && s.flags._chk !== s.age) {
        s.flags._chk = s.age;
        const o = E.planOptions(s);
        for (const p of o) { checkText(p.label, "過ごし方の見出し", ctx); checkText(p.short, "過ごし方の略称（" + p.id + "）", ctx); }
        if (o.length) E.setPlan(s, o[Math.floor(Math.random() * o.length)].id);
        const so = E.spendOptions(s);
        for (const x of so) { checkText(x.label, "財の使い道の見出し", ctx); checkText(x.desc, "財の使い道の説明（" + x.label + "）", ctx); }
        const ok2 = so.filter(x => !x.disabled);
        if (ok2.length && Math.random() < 0.7) { const lg = E.spend(s, ok2[Math.floor(Math.random() * ok2.length)].label); if (lg) for (const l of lg) checkLog(l, ctx); }
      }
      if (Math.random() < 0.05) { const y = E.yojoInfo(s); if (y && y.can) E.yojo(s); }
      const r = E.advance(s);
      if (r.choice) {
        checkChoice(r.choice, ctx);
        const ok = r.choice.options.map((o, i) => o.disabled ? -1 : i).filter(i => i >= 0);
        if (!ok.length) { bad("選べない選択", r.choice.title, ctx); break; }
        E.choose(s, ok[Math.floor(Math.random() * ok.length)]);
      }
      const rk = E.riskOf(s);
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
  const r = E.summary(s);
  for (const k of ["name", "epithet", "cause", "finalLabel", "birthLabel"]) checkText(r[k], "過去帳の" + k, ctx);
  if (!["gokuraku", "rinne", "jigoku"].includes(r.ojo.k)) bad("往生判定", r.ojo.k, ctx);
  checkAlbum(r, ctx, E);
  return s;
}

const t0 = Date.now();
const BIRTHS = H.BIRTH_KEYS.slice();
for (const st of BIRTHS) for (let i = 0; i < N_EACH; i++) live({ status: st });
const ages = [];
for (let i = 0; i < N_RANDOM; i++) { const s = live({}); if (s) ages.push(s.age); }

// 統計の範囲
const mean = ages.reduce((a, b) => a + b, 0) / ages.length;
const under5 = ages.filter(a => a < 5).length / ages.length;
if (ages.length >= 1000) {
  // 江戸版：宗門改帳による村の生命表（乳児死亡率200‰、出生時平均余命36〜37年）に、飢饉・疫病と町（江戸・上方）の死にやすさが乗る
  if (mean < 28 || mean > 38) bad("平均寿命", mean.toFixed(1) + "歳（想定28〜38）");
  if (under5 < 0.26 || under5 > 0.40) bad("5歳未満の死亡", (under5 * 100).toFixed(0) + "%（想定26〜40%）");
}
// 六道輪廻の持ち越し
const share = (sh) => { let g = 0; for (let i = 0; i < 20000; i++) { const st = H.newLife({ shuku: sh }).birthStatus; if (st === "bushi" || st === "kuge" || st === "shinshoku") g++; } return g / 20000; };
const up = share(70), base = share(0), down = share(-60);
if (!(up > base && base > down)) bad("宿世の傾き", "恵まれた生まれの割合 +70:" + up + " 0:" + base + " -60:" + down);
for (const k of ["gokuraku", "rinne", "jigoku"]) {
  const nk = H.nextKarma(k, 50);
  if (!(isFinite(nk.shuku) && isFinite(nk.kudoku))) bad("持ち越し", k);
}

// ---------------- 家を継ぐ（docs/ie.md） ----------------
// 子のいる一生から跡取りを選び、受け渡しデータを作って、同じ版と次の版で続きを生きる。
// 例外が出ないこと、年齢・年・身分・代がつじつまの合うこと、家の綴りに代々が残ること、孫の代へもつながることを確かめる
const MEM = {};
global.localStorage = { getItem: (k) => (k in MEM ? MEM[k] : null), setItem: (k, v) => { MEM[k] = String(v); }, removeItem: (k) => { delete MEM[k]; } };
const Ie = require(path.join(__dirname, "..", "..", "common", "ie.js"));
const ENG = { heian: "../../heian/engine.js", kamakura: "../../kamakura/engine.js", muromachi: "../../muromachi/engine.js", edo: "../../edo/engine.js" };
const engOf = (id) => id === H.ERA_ID ? H : require(path.join(__dirname, ENG[id]));
const IE_LATE = { heian: [1150, 1170], kamakura: [1290, 1320], muromachi: [1520, 1550], edo: [1800, 1840] }[H.ERA_ID];
const ieStat = { lives: 0, here: 0, moved: 0, gen3: 0, none: 0, to: {} };
function ieRec(r, house, gen) { return { house: house.id, hn: house.name, gen, era: r.era, name: r.name, sex: r.sex, by: r.birthYear, dy: r.deathYear, ky: r.kyonen, label: r.finalLabel, cause: r.cause, ep: r.epithet }; }
function ieHandoff(E, s, ctx) {
  const c = E.heirCandidates(s, Ie);
  for (const x of c) {
    checkText(x.name, "跡取りの名", ctx);
    if (!(x.age >= 0 && x.kazoe === x.age + 1)) bad("跡取りの年齢", x.name + " " + x.age, ctx);
    if (!Ie.eraById(x.to) || Ie.ERAS.findIndex(e => e.id === x.to) < Ie.ERAS.findIndex(e => e.id === E.ERA_ID)) bad("跡取りの行き先", x.to, ctx);
    if (x.to !== Ie.destOf(s.year, E.ERA_ID).id) bad("跡取りの行き先", x.to + "（" + s.year + "年）", ctx);
    if (!isFinite(x.wealth)) bad("跡取りの財", String(x.wealth), ctx);
  }
  if (c.filter(x => x.heir).length > 1) bad("跡取りが二人", c.map(x => x.name).join("・"), ctx);
  if (s.children.some(k => k.alive && k.y <= s.year) !== c.length > 0) bad("跡取りの候補", "生きている子と候補の数が合わない", ctx);
  if (!c.length) { ieStat.none++; return null; }
  const r = E.summary(s);
  const k = c[Math.floor(Math.random() * c.length)];
  const h = E.makeHandoff(s, k.i, Ie);
  if (!h || h.v !== 1) { bad("受け渡し", "受け渡しデータが作れない", ctx); return null; }
  if (h.year !== s.year || h.from !== E.ERA_ID || h.to !== k.to || h.heir.age !== k.age || h.heir.birthYear !== s.year - k.age) bad("受け渡し", JSON.stringify({ y: h.year, from: h.from, to: h.to, age: h.heir.age }), ctx);
  if (h.house.gen !== (s.house ? s.house.gen + 1 : 2) || (s.house && h.house.id !== s.house.id)) bad("家の代", h.house.gen + "", ctx);
  for (const t of [h.heir.nameText, h.parent.name, h.parent.cause, h.parent.epithet, h.house.name, h.heir.statusLabel]) checkText(t, "受け渡しの文", ctx);
  if (!isFinite(h.heir.wealth)) bad("受け渡しの財", String(h.heir.wealth), ctx);
  if (!s.house) Ie.addLineage(ieRec(r, h.house, 1));
  if (!Ie.saveHandoff(h)) bad("受け渡しの保存", "保存できない", ctx);
  const h2 = Ie.loadHandoff(); Ie.clearHandoff();
  if (!h2 || Ie.loadHandoff()) bad("受け渡しの保存", "読み込み・消去ができない", ctx);
  return h2;
}
function ieLive(h, ctx0) {
  const B = engOf(h.to);
  let z;
  try { z = B.newLife({ heir: h }); } catch (e) { bad("例外", "跡取りの一生を作れない：" + e.message + " " + (e.stack || "").split("\n")[1], ctx0); return null; }
  const ctx = { st: h.to + ":" + z.st + "（第" + h.house.gen + "代・" + h.from + "の" + h.heir.status + "から）", year: z.birthYear };
  if (z.age !== h.heir.age || z.year !== h.year || z.birthYear !== h.year - h.heir.age) bad("跡取りの年", "数え" + (z.age + 1) + "・" + z.year + "年", ctx);
  if (!B.STATUS[z.st] || !B.STATUS[z.birthStatus] || !B.STATUS[z.birthStatus].birth) bad("跡取りの身分", z.st + "/" + z.birthStatus, ctx);
  if (!B.REGION[z.region]) bad("跡取りの住まい", String(z.region), ctx);
  if (!z.ie || z.ie.gen !== h.house.gen || !z.house || z.house.id !== h.house.id) bad("跡取りの家", JSON.stringify(z.ie && z.ie.gen), ctx);
  if (!z.kin.some(k => k.rel === "父") || !z.kin.some(k => k.rel === "母") || z.kin.find(k => k.rel === (h.parent.sex === "f" ? "母" : "父")).alive) bad("跡取りの親族", z.kin.map(k => k.rel).join(","), ctx);
  for (const t of [z.logs[0].t, z.ie.rite, z.ie.joke, B.myName(z), B.curLabel(z)].concat(z.ie.got)) checkText(t, "家督の文", ctx);
  if (z.age >= 20 && ["genpuku", "coming"].every(f => !z.flags[f]) && !["genin", "kugutsu", "kyomin", "machishu", "geino", "hinin", "fushu", "furo", "kouzoku", "kugyo", "kizoku", "kanjin", "kuge"].includes(z.st)) bad("済んだ節目", z.st + " 数え" + (z.age + 1), ctx);
  if (h.to === h.from) ieStat.here++; else ieStat.moved++;
  ieStat.to[h.to] = (ieStat.to[h.to] || 0) + 1;
  const s = live({ heir: h, _pre: z }, B, ctx);
  if (!s) return null;
  if (s.ie && s.ie.age0 !== h.heir.age) bad("跡取りの年", "始まりの年齢が変わった", ctx);
  const r = B.summary(s);
  if (!r.ie || r.ie.gen !== h.house.gen) bad("過去帳の代", JSON.stringify(r.ie), ctx);
  Ie.addLineage(ieRec(r, s.house, s.ie.gen));
  ieStat.lives++;
  return { s, B, ctx };
}
const t1 = Date.now();
for (let i = 0; i < 1500 && ieStat.lives < 160; i++) {
  const st = BIRTHS[i % BIRTHS.length];
  const opt = { status: st };
  if (i % 2) opt.year = IE_LATE[0] + Math.floor(Math.random() * (IE_LATE[1] - IE_LATE[0]));
  const s = H.autoLife(opt);
  const ctx = { st: "家を継ぐ:" + st, year: s.birthYear };
  let h;
  try { h = ieHandoff(H, s, ctx); } catch (e) { bad("例外", "受け渡し：" + e.message + " " + (e.stack || "").split("\n")[1], ctx); continue; }
  if (!h) continue;
  const g = ieLive(h, ctx);
  // 孫の代へ
  if (g && g.s.children.length) {
    let h3;
    try { h3 = ieHandoff(g.B, g.s, g.ctx); } catch (e) { bad("例外", "孫への受け渡し：" + e.message + " " + (e.stack || "").split("\n")[1], g.ctx); continue; }
    if (h3) { if (h3.house.gen !== 3 || h3.house.id !== h.house.id) bad("家の代", "孫の代が3代目にならない", g.ctx); if (ieLive(h3, g.ctx)) ieStat.gen3++; }
  }
}
// 家の綴り：代々が順にそろっていること
const hs = Ie.houses();
if (!hs.length) bad("家の綴り", "記録がない");
for (const x of hs.slice(0, 50)) {
  const l = Ie.houseLineage(x.id);
  l.forEach((r, k) => { if (r.gen !== k + 1) bad("家の綴り", x.id + "：第" + r.gen + "代の並び"); for (const f of ["name", "label", "cause", "ep", "hn"]) checkText(r[f], "家の綴りの" + f); });
}
if (ieStat.lives < 60) bad("家を継ぐ", "跡取りの一生が少なすぎる（" + ieStat.lives + "）");
if (ieStat.moved) bad("家を継ぐ", "江戸の次の版はないのに、ほかの版へ移った");
// 室町の世から江戸の世へ：室町版の一生から受け渡しデータを作り（江戸版はまだ公開前なので、行き先と年を江戸に置きかえて）、江戸版で続きを生きる
const M = require(path.join(__dirname, ENG.muromachi));
const muroStat = { lives: 0, st: {} };
for (let i = 0; i < 600 && muroStat.lives < 80; i++) {
  const st = M.BIRTH_KEYS[i % M.BIRTH_KEYS.length];
  const s = M.autoLife({ status: st, year: 1530 + Math.floor(Math.random() * 21) });
  const c = M.heirCandidates(s, Ie);
  if (!c.length) continue;
  const k = c[Math.floor(Math.random() * c.length)];
  const h = M.makeHandoff(s, k.i, Ie);
  if (!h) { bad("室町からの受け渡し", "受け渡しデータが作れない", { st: "muromachi:" + st, year: s.birthYear }); continue; }
  if (h.year < 1603) { const y = 1603 + Math.floor(Math.random() * 20); h.heir.birthYear += y - h.year; h.year = y; }
  h.to = "edo";
  const g = ieLive(h, { st: "室町→江戸:" + st, year: h.heir.birthYear });
  if (g) { muroStat.lives++; muroStat.st[g.s.birthStatus] = (muroStat.st[g.s.birthStatus] || 0) + 1; }
}
if (muroStat.lives < 40) bad("室町からの跡取り", "江戸で続きを生きた跡取りが少なすぎる（" + muroStat.lives + "）");
console.log("室町→江戸の跡取り " + muroStat.lives + " 人（江戸での生まれ " + JSON.stringify(muroStat.st) + "）");
if (ieStat.gen3 < 5) bad("家を継ぐ", "孫の代まで続いた家が少なすぎる（" + ieStat.gen3 + "）");
console.log("家を継ぐ：跡取りの一生 " + ieStat.lives + " 回（同じ版 " + ieStat.here + "・次の版 " + ieStat.moved + "・孫の代 " + ieStat.gen3 + "・家が絶えた " + ieStat.none + "）行き先 " + JSON.stringify(ieStat.to) + "　家の綴り " + Ie.loadLineage().length + " 件（" + ((Date.now() - t1) / 1000).toFixed(1) + "秒）");

console.log("人生 " + (BIRTHS.length * N_EACH + N_RANDOM) + " 回（" + ((Date.now() - t0) / 1000).toFixed(1) + "秒）　平均寿命 " + mean.toFixed(1) + "歳　5歳未満 " + (under5 * 100).toFixed(0) + "%　恵まれた生まれ +70:" + (up * 100).toFixed(1) + "% 0:" + (base * 100).toFixed(1) + "% -60:" + (down * 100).toFixed(1) + "%");
if (problems.length) {
  console.log("問題 " + problems.length + " 件");
  for (const p of problems) console.log("・[" + p.kind + "] " + p.msg + (p.ctx ? "　（" + p.ctx.st + "、" + p.ctx.year + "年生まれ）" : ""));
  process.exit(1);
}
console.log("問題なし");
