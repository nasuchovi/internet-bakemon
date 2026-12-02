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
   - 家を継ぐ：跡取りの受け渡し・同じ版と次の版での続き・孫の代・家の綴り（docs/ie.md）
   - 子の結婚と孫・孫が家を継ぐ受け渡し（鎌倉から・江戸へ）・家系図の描画・家業とほかの職への道（docs/ie.md 8〜10）
   - 遊びの手触り：賭けどころ・くぐり抜けたもの・時代の出来事の絞り込み・めあて・次の時代まで・段の積もり・初回の守り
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

// ---------------- 家を継ぐ（docs/ie.md） ----------------
// 子のいる一生から跡取りを選び、受け渡しデータを作って、同じ版と次の版で続きを生きる。
// 例外が出ないこと、年齢・年・身分・代がつじつまの合うこと、家の綴りに代々が残ること、孫の代へもつながることを確かめる
const MEM = {};
global.localStorage = { getItem: (k) => (k in MEM ? MEM[k] : null), setItem: (k, v) => { MEM[k] = String(v); }, removeItem: (k) => { delete MEM[k]; } };
const Ie = require(path.join(__dirname, "..", "..", "common", "ie.js"));
const ENG = { heian: "../../heian/engine.js", kamakura: "../../kamakura/engine.js", muromachi: "../../muromachi/engine.js", edo: "../../edo/engine.js" };
const engOf = (id) => id === H.ERA_ID ? H : require(path.join(__dirname, ENG[id]));
const IE_LATE = { heian: [1150, 1170], kamakura: [1290, 1320], muromachi: [1520, 1550] }[H.ERA_ID];
const ieStat = { lives: 0, here: 0, moved: 0, gen3: 0, none: 0, to: {}, grand: 0 };
function ieRec(r, house, gen) { return { house: house.id, hn: house.name, gen, era: r.era, name: r.name, sex: r.sex, by: r.birthYear, dy: r.deathYear, ky: r.kyonen, label: r.finalLabel, cause: r.cause, ep: r.epithet, kids: r.kidsTree || [] }; }
const aliveKin = (s) => s.children.some(k => k.alive && k.y <= s.year) || s.children.some(k => (k.kids || []).some(g => g.alive && g.y <= s.year));
let pickK = null; // 跡取りの選び方（孫を選ばせる試験で差しかえる）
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
  if (aliveKin(s) !== c.length > 0 && E === H) bad("跡取りの候補", "生きている子・孫と候補の数が合わない", ctx);
  for (const x of c.filter(x => x.grand)) { checkText(x.via && x.via.name, "孫の候補の間の子", ctx); checkText(x.rel, "孫の候補の続柄", ctx); }
  if (!c.length) { ieStat.none++; return null; }
  const r = E.summary(s);
  const k = pickK ? pickK(c) || c[Math.floor(Math.random() * c.length)] : c[Math.floor(Math.random() * c.length)];
  const h = E.makeHandoff(s, k.i, Ie);
  if (!h || h.v !== 1) { bad("受け渡し", "受け渡しデータが作れない", ctx); return null; }
  if (h.year !== s.year || h.from !== E.ERA_ID || h.to !== k.to || h.heir.age !== k.age || h.heir.birthYear !== s.year - k.age) bad("受け渡し", JSON.stringify({ y: h.year, from: h.from, to: h.to, age: h.heir.age }), ctx);
  const step = h.heir.via ? 2 : 1;
  if (!!k.grand !== !!h.heir.via && E === H) bad("孫の受け渡し", "孫を選んだのに間の子（via）がない", ctx);
  if (h.house.gen !== (s.house ? s.house.gen : 1) + step || (s.house && h.house.id !== s.house.id)) bad("家の代", h.house.gen + "（" + (h.heir.via ? "孫" : "子") + "）", ctx);
  for (const t of [h.heir.nameText, h.parent.name, h.parent.cause, h.parent.epithet, h.house.name, h.heir.statusLabel]) checkText(t, "受け渡しの文", ctx);
  if (h.heir.via) { checkText(h.heir.via.name, "間の子の名", ctx); checkText(h.heir.rule, "孫の相続の文", ctx); if (!(h.heir.via.by <= h.heir.birthYear - 13)) bad("孫の受け渡し", "間の子の生まれ年がおかしい（" + h.heir.via.by + "/" + h.heir.birthYear + "）", ctx); }
  if (!isFinite(h.heir.wealth)) bad("受け渡しの財", String(h.heir.wealth), ctx);
  if (!s.house) Ie.addLineage(ieRec(r, h.house, 1));
  // 誰が継いだか（家系図の印）と、孫が継いだときの間の子の代（played:false）
  Ie.setHeir(h.house.id, h.house.gen - step, h.heir.via ? { ci: h.heir.via.ci, gi: h.heir.via.gi } : { ci: +k.i });
  if (h.heir.via) { const v = (E.ieViaRec || H.ieViaRec)(h); if (v) Ie.addLineage(v); else bad("孫の受け渡し", "間の子の記録が作れない", ctx); ieStat.grand++; }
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
  const relP = h.heir.via ? (h.parent.sex === "f" ? "祖母" : "祖父") : (h.parent.sex === "f" ? "母" : "父");
  if (!z.kin.some(k => k.rel === "父") || !z.kin.some(k => k.rel === "母") || (B === H && (!z.kin.find(k => k.rel === relP) || z.kin.find(k => k.rel === relP).alive))) bad("跡取りの親族", relP + "：" + z.kin.map(k => k.rel).join(","), ctx);
  if (B === H && h.heir.via && (!z.ie.via || !/祖父|祖母|孫/.test(z.logs[0].t + z.ie.rule))) bad("孫の家督", "家督の文に孫として継いだことが出ない：" + z.logs[0].t.slice(0, 60), ctx);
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
    if (h3) { if (h3.house.gen !== h.house.gen + (h3.heir.via ? 2 : 1) || h3.house.id !== h.house.id) bad("家の代", "次の代の数が合わない", g.ctx); if (ieLive(h3, g.ctx)) ieStat.gen3++; }
  }
}
// 家の綴り：代々が順にそろっていること
const hs = Ie.houses();
if (!hs.length) bad("家の綴り", "記録がない");
for (const x of hs.slice(0, 50)) {
  const l = Ie.houseLineage(x.id);
  l.forEach((r, k) => { if (r.gen !== k + 1) bad("家の綴り", x.id + "：第" + r.gen + "代の並び（" + l.map(q => q.gen + (q.played === false ? "x" : "") + q.era[0]).join(",") + "）"); for (const f of (r.played === false ? ["name", "label", "hn"] : ["name", "label", "cause", "ep", "hn"])) checkText(r[f], "家の綴りの" + f); if (!Array.isArray(r.kids || [])) bad("家の綴り", "子の一覧が配列でない"); });
}
if (ieStat.lives < 60) bad("家を継ぐ", "跡取りの一生が少なすぎる（" + ieStat.lives + "）");
if (H.ERA_ID !== "muromachi" && ieStat.moved < 10) bad("家を継ぐ", "次の時代へ移った跡取りが少なすぎる（" + ieStat.moved + "）");
if (H.ERA_ID === "muromachi" && Object.keys(ieStat.to).some(t => t !== "muromachi" && t !== "edo")) bad("家を継ぐ", "室町から江戸以外の版へ移った");
if (ieStat.gen3 < 5) bad("家を継ぐ", "孫の代まで続いた家が少なすぎる（" + ieStat.gen3 + "）");

// ---------------- 子の結婚と孫（docs/ie.md 8） ----------------
if (H.ERA_ID === "muromachi") {
  const gs = { lives: 0, married: 0, kids: 0, grand: 0, gdead: 0, withGrand: 0, logs: 0 };
  for (let i = 0; i < 1500; i++) {
    const st = BIRTHS[i % BIRTHS.length], s = H.autoLife({ status: st });
    const ctx = { st: "孫:" + st, year: s.birthYear };
    gs.lives++;
    if (s.children.some(c => (c.kids || []).length)) gs.withGrand++;
    for (const c of s.children) {
      gs.kids++;
      if (c.married) { gs.married++; checkText(c.spouse, "子の連れ合いの名", ctx); if (s.year - c.y < 13 && c.alive) bad("子の結婚", "数え" + (s.year - c.y + 1) + "で結婚している", ctx); }
      for (const g of c.kids || []) {
        gs.grand++;
        if (!g.alive) { gs.gdead++; if (!(g.dieAge >= 0)) bad("孫の記録", "亡くなった孫に dieAge がない", ctx); }
        if (!(g.y - c.y >= 13)) bad("孫の記録", "親の数え" + (g.y - c.y + 1) + "で生まれた孫", ctx);
        if (!c.married) bad("孫の記録", "結婚していない子に孫がいる", ctx);
        if (!["m", "f"].includes(g.sex) || !g.nm) bad("孫の記録", "性別か名の記録がない", ctx);
        checkText(H.childName(g, g.alive ? s.year : g.y + g.dieAge), "孫の名", ctx);
      }
    }
    gs.logs += s.logs.filter(l => /孫が生まれ|嫁いでいきました|嫁を迎えました|婿を迎えました/.test(l.t)).length;
    const r = H.summary(s);
    if (!Array.isArray(r.kidsTree) || r.kidsTree.length !== s.children.length) bad("家系図の記録", "子の一覧が合わない", ctx);
    for (const k of r.kidsTree || []) { checkText(k.name, "家系図の子の名", ctx); if (!Array.isArray(k.kids)) bad("家系図の記録", "孫の一覧がない", ctx); for (const g of k.kids) checkText(g.name, "家系図の孫の名", ctx); }
  }
  if (gs.married < gs.kids * 0.15) bad("子の結婚", "結婚した子が少なすぎる（" + gs.married + "/" + gs.kids + "）");
  if (gs.withGrand < gs.lives * 0.05) bad("孫", "孫のいる一生が少なすぎる（" + gs.withGrand + "/" + gs.lives + "）");
  if (gs.logs < 50) bad("孫", "子の結婚や孫の誕生の記録が少なすぎる（" + gs.logs + "）");
  console.log("子の結婚と孫：子 " + gs.kids + " 人のうち結婚 " + gs.married + "・孫 " + gs.grand + " 人（亡くなった孫 " + gs.gdead + "）・孫のいる一生 " + gs.withGrand + "/" + gs.lives + "・記録 " + gs.logs + " 件");

  // ---------------- 孫が家を継ぐ（同じ版・鎌倉から・江戸へ） ----------------
  const gst = { same: 0, fromK: 0, toEdo: 0, des: 0 };
  pickK = (c) => c.find(x => x.grand);
  for (let i = 0; i < 4000 && (gst.same < 40 || gst.toEdo < 8); i++) {
    const st = BIRTHS[i % BIRTHS.length];
    const late = i % 3 === 0;
    const s = H.autoLife(late ? { status: st, year: 1545 + Math.floor(Math.random() * 6) } : { status: st });
    if (!H.heirCandidates(s, Ie).some(x => x.grand)) continue;
    const ctx = { st: "孫が継ぐ:" + st, year: s.birthYear };
    let h; try { h = ieHandoff(H, s, ctx); } catch (e) { bad("例外", "孫の受け渡し：" + e.message + " " + (e.stack || "").split("\n")[1], ctx); continue; }
    if (!h || !h.heir.via) continue;
    if (h.heir.designated) gst.des++;
    const g = ieLive(h, ctx);
    if (!g) continue;
    if (h.to === "edo") gst.toEdo++; else gst.same++;
  }
  // 鎌倉の世から、孫が室町の世へ
  const K = engOf("kamakura");
  for (let i = 0; i < 3000 && gst.fromK < 12; i++) {
    const s = K.autoLife({ status: K.BIRTH_KEYS[i % K.BIRTH_KEYS.length], year: 1290 + Math.floor(Math.random() * 30) });
    if (Ie.destOf(s.year, "kamakura").id !== "muromachi") continue;
    const c = K.heirCandidates(s, Ie);
    let k = c.find(x => x.via || x.gi != null), h = null;
    if (k) h = K.makeHandoff(s, k.i, Ie);
    else if (c.length) { // 鎌倉版に孫の候補がなければ、子の受け渡しを孫の形に直して試す
      h = K.makeHandoff(s, c[0].i, Ie);
      if (h) { h.house.gen += 1; h.heir.via = { name: "亡き父", sex: "m", alive: false, by: h.heir.birthYear - 22, dy: h.year - 1, ci: 0, gi: 0 }; }
    }
    if (!h || h.to !== "muromachi" || !h.heir.via) continue;
    const ctx = { st: "鎌倉から孫:" + h.heir.status, year: h.heir.birthYear };
    const g = ieLive(h, ctx);
    if (g) { gst.fromK++; if (!g.s.kin.some(x => x.rel === (h.parent.sex === "f" ? "祖母" : "祖父"))) bad("鎌倉から孫", "祖父母の記録がない", ctx); }
  }
  pickK = null;
  if (gst.same < 20) bad("孫が継ぐ", "孫が継いだ一生が少なすぎる（" + gst.same + "）");
  if (gst.toEdo < 3) bad("孫が継ぐ", "江戸の世へ移った孫が少なすぎる（" + gst.toEdo + "）");
  if (gst.fromK < 5) bad("孫が継ぐ", "鎌倉の世から来た孫が少なすぎる（" + gst.fromK + "）");
  console.log("孫が継ぐ：同じ版 " + gst.same + "・江戸へ " + gst.toEdo + "・鎌倉から " + gst.fromK + "（嫡孫として跡取り " + gst.des + "）");

  // ---------------- 家系図の描画（common/kakeizu.js）。小さな擬似 DOM で描いて、名と印が出ることを確かめる ----------------
  const Kz = require(path.join(__dirname, "..", "..", "common", "kakeizu.js"));
  function fakeEl(tag, doc) {
    const e = { tagName: tag, children: [], className: "", _t: "", ownerDocument: doc, appendChild(c) { this.children.push(c); return c; }, append(c) { this.children.push(c); } };
    Object.defineProperty(e, "textContent", { get() { return this._t + this.children.map(c => c.textContent).join(""); }, set(v) { this._t = String(v); this.children = []; } });
    Object.defineProperty(e, "innerHTML", { set() { this._t = ""; this.children = []; }, get() { return ""; } });
    return e;
  }
  const doc = { head: null, getElementById: () => null, createElement: (t) => fakeEl(t, doc), createTextNode: (t) => ({ textContent: String(t) }) };
  doc.head = fakeEl("head", doc);
  const viaHouse = Ie.houses().map(x => Ie.houseLineage(x.id)).find(l => l.some(r => r.played === false) && l.some(r => r.heir));
  if (!viaHouse) bad("家系図", "孫が継いだ家の記録がない");
  else {
    const box = fakeEl("div", doc);
    try { Kz.render(box, viaHouse); } catch (e) { bad("家系図", "描けない：" + e.message); }
    const t = box.textContent;
    if (!/継がなかった代/.test(t) || !/跡取り/.test(t)) bad("家系図", "継がなかった代・跡取りの印が出ない：" + t.slice(0, 80));
    for (const r of viaHouse) if (!t.includes(r.name)) bad("家系図", "名が出ない：" + r.name);
    if (/undefined|NaN/.test(t)) bad("家系図", "文に undefined が混ざる：" + t.slice(0, 80));
  }

  // ---------------- 家業と、ほかの職への道（docs/ie.md 10） ----------------
  // 一人前（元服・成人）の分岐を身分×性別ごとに集め、家業のほかの道が2つ以上あること、道がその生まれに合うことを確かめる
  const FAMILY = /^(このまま村で暮らす|浦に残り|家の馬を引き|家の(土倉|職|商い|芸)|油座の神人として|日銭を稼ぐ|座に残り|河原の家の仕事|遊女屋の家に残る|主人の家で働き続ける|家に残り|田を耕しながら|家を継ぐ者として朝廷|親王宣下|家と家を結ぶ縁談|皇女のまま|京の屋敷で、幕府の作法)/;
  const COMING = /^(人生の分岐点|人生の分岐点 ― 武家の子|元服|元服 ― 皇子の道|成人)$/;
  const FIT = [
    [/足軽/, (b, x, y) => y >= 1467 && x === "m"],
    [/奉公衆/, (b, x, y) => y >= 1380 && y <= 1492 && x === "m" && ["kokujin", "shugo"].includes(b)],
    [/熊野比丘尼/, (b, x, y) => y >= 1480 && x === "f"],
    [/猿楽の座に入る|庭づくりの親方|時衆に入り|曲舞の一座/, (b, x) => b === "geino" && x === "m"],
    [/草履や細工物|門口で、物を売り/, (b, x) => b === "geino" && x === "f"],
    [/土倉・酒屋に奉公|^座に入る$|職人に弟子入り/, (b, x) => b === "machishu" && x === "m"],
    [/機織や染め|市に立って/, (b, x) => b === "machishu" && x === "f"],
    [/販女|大原女/, (b, x) => ["hyakusho", "gyomin", "bashaku"].includes(b) && x === "f"],
    [/馬借/, (b, x) => ["hyakusho", "machishu"].includes(b) && x === "m"],
    [/若党/, (b, x) => x === "m" && !["kuge", "kouzoku", "genin", "geino"].includes(b)],
    [/欠落/, (b) => b === "hyakusho"],
    [/田を分けてもらう|主人のもとから逃げる|足軽の群れに加わる/, (b) => b === "genin"],
    [/侍女/, (b, x) => b === "kokujin" && x === "f"],
    [/婿を迎えて/, (b, x) => ["kokujin", "shugo"].includes(b) && x === "f"],
    [/学侶|門跡/, (b, x) => x === "m" && ["kuge", "kouzoku", "kokujin", "shugo"].includes(b)],
    [/京へ出て奉公/, (b) => ["hyakusho", "gyomin", "bashaku"].includes(b)]
  ];
  const aud = {};
  for (const st of BIRTHS) for (const sx of ["m", "f"]) {
    const key = st + ":" + sx, A = aud[key] = { n: 0, min: 99, labels: {} };
    for (let t = 0; t < 400 && A.n < 40; t++) {
      const s = H.newLife({ status: st, sex: sx });
      const ctx = { st: "一人前:" + key, year: s.birthYear };
      let guard = 0, got = false;
      try {
        while (s.alive && guard++ < 3000) {
          const r = H.advance(s);
          if (r.choice) {
            const c = r.choice;
            if (!got && COMING.test(c.title) && s.age >= 12 && s.age <= 15 && s.st === st) {
              got = true; A.n++;
              const non = c.options.filter(o => !FAMILY.test(o.label));
              A.min = Math.min(A.min, non.length);
              for (const o of c.options) {
                A.labels[o.label] = (A.labels[o.label] || 0) + 1;
                for (const [re, ok] of FIT) if (!FAMILY.test(o.label) && re.test(o.label) && !ok(st, sx, s.year)) bad("道が生まれに合わない", key + "（" + s.year + "年）：" + o.label, ctx);
                if (o.career && !o.src && !/出家|尼寺|欠落|逃げる/.test(o.label)) bad("道の出典", key + "：" + o.label, ctx);
              }
              const k = Math.floor(Math.random() * c.options.length);
              H.choose(s, k);
              // 選んだあとも、身分・段・過ごし方がつじつまの合うこと
              if (!H.STATUS[s.st]) bad("道を選んだあとの身分", s.st, ctx);
              try { H.riseInfo(s); checkText(H.curLabel(s), "道を選んだあとの肩書き", ctx); } catch (e) { bad("例外", "道を選んだあと：" + e.message, ctx); }
              continue;
            }
            const ok = c.options.map((o, i) => o.disabled ? -1 : i).filter(i => i >= 0);
            H.choose(s, ok[Math.floor(Math.random() * ok.length)]);
          }
          if (s.alive && s.age >= 16 && got && s.age <= 17 && !H.planOptions(s).length && s.st !== "genin") bad("道を選んだあとの過ごし方", s.st + "に過ごし方がない", ctx);
          if (got && s.age > 18) break;
        }
      } catch (e) { bad("例外", "一人前の道：" + e.message + " " + (e.stack || "").split("\n")[1], ctx); }
    }
    if (A.n >= 5 && A.min < 2) bad("一人前の道", key + "：家業のほかの道が " + A.min + " つしかないことがある");
    if (A.n < 5 && !["kouzoku"].includes(st)) bad("一人前の道", key + "：一人前の分岐が出ない（" + A.n + "）");
  }
  global.CAREER_AUDIT = aud;
  console.log("一人前の道：" + Object.entries(aud).map(([k, a]) => k + " 家業のほか最少" + (a.min === 99 ? "-" : a.min) + "（" + Object.keys(a.labels).length + "種）").join("　"));

  // 一生の途中の転機と、家督のあとの選択が出ること
  let mid = 0, ieAsk = 0, ieTried = 0, ieMoved = 0;
  for (let i = 0; i < 1500; i++) { const s = H.autoLife({ status: BIRTHS[i % BIRTHS.length] }); if (s.logs.some(l => l.k === "choice") && s.flags.careerMid) mid++; }
  for (let i = 0; i < 2000 && ieTried < 60; i++) {
    const s = H.autoLife({ status: BIRTHS[i % (BIRTHS.length - 1)] });
    const c = H.heirCandidates(s, Ie).filter(x => !x.grand && x.age >= 18 && x.to === "muromachi");
    if (!c.length) continue;
    const h = H.makeHandoff(s, c[0].i, Ie);
    const z = H.newLife({ heir: h }), house = z.house.id, st0 = z.st;
    ieTried++;
    for (let g = 0; g < 10 && z.alive; g++) {
      const r = H.advance(z);
      if (!r.choice) continue;
      if (/^家督のあと ― 家業と/.test(r.choice.title)) { ieAsk++; H.choose(z, 1); const r2 = H.advance(z); if (r2.choice && /どの道に進むか/.test(r2.choice.title)) { const j = r2.choice.options.findIndex(o => !o.disabled); H.choose(z, j < 0 ? 0 : j); if (z.st !== st0 || z.flags.careerMid || z.flags.careerNg) ieMoved++; } break; }
      H.choose(z, 0);
    }
    if (z.house.id !== house) bad("家督のあと", "家が変わった");
  }
  if (mid < 15) bad("転機", "一生の途中で職を変えた人が少なすぎる（" + mid + "）");
  if (ieAsk < ieTried * 0.6) bad("家督のあと", "家業とほかの道の選択が出ない（" + ieAsk + "/" + ieTried + "）");
  if (ieMoved < ieAsk * 0.5) bad("家督のあと", "別の道に進めない（" + ieMoved + "/" + ieAsk + "）");
  console.log("職を変える：一生の途中で変えた " + mid + "/1500・家督のあとの選択 " + ieAsk + "/" + ieTried + "（別の道へ " + ieMoved + "）");
}
const BAL_STAT = [];

// ---- 釣り合いの調整（財の吸い込み口・職を変える出費と危うさ・礼銭と失脚・時代の出来事の絞り込み） ----
{
  const B = H._bal;
  const grown = (st, sex, age, extra) => { const s = H.newLife({ status: st, sex: sex || "m" }); s.noAlbum = true; s.age = age; s.year = s.birthYear + age; s.flags.coming = 1; s.flags.genpuku = 1; Object.assign(s, extra || {}); return s; };
  const clone = (s) => { const c = JSON.parse(JSON.stringify(s)); c.queue = []; c.yearLogs = []; c.pendingLogs = []; c.plan = s.plan; return c; };
  // 1) 職を変える出費と危うさ：説明に出費が書かれ、一生の途中は一人前より重く、足りなければ選べない（庶民は借りて進める）
  let shown = 0, noCost = 0;
  for (const [st, sex] of [["hyakusho", "m"], ["machishu", "m"], ["geino", "m"], ["kokujin", "m"], ["kuge", "m"], ["shugo", "m"], ["gyomin", "f"]]) {
    for (const ctx of ["coming", "mid", "heir"]) {
      const s = grown(st, sex, ctx === "coming" ? 15 : 30);
      if (st === "kuge") { s.flags.genpuku = 1; s.rank = 9; s.year = Math.max(s.year, 1470); }
      for (const p of H.careerPaths(s, ctx)) {
        const k = B.careerRisk(s, p.id, ctx), R0 = B.CAREER_RISK[p.id];
        if (!R0) { if (!["jijo", "muko"].includes(p.id)) noCost++; continue; }
        shown++;
        if (k.cost > 0 && !/財 /.test(k.tag)) bad("職を変える出費", p.id + "：説明に財が書かれていない");
        if (k.fail > 0 && !/しくじる/.test(k.tag)) bad("職を変える出費", p.id + "：説明にしくじりが書かれていない");
        if (ctx === "mid" && (R0.cost || 0) > 0) { const kc = B.careerRisk(s, p.id, "coming"); if (!(k.cost > kc.cost)) bad("職を変える出費", p.id + "：一生の途中が一人前より重くない（" + k.cost + "／" + kc.cost + "）"); }
      }
    }
  }
  if (noCost) bad("職を変える出費", "出費も危うさもない道が " + noCost + " ある（家業・年季奉公・嫁入り婿取り・侍女の奉公のほか）");
  // 出費が引かれ、しくじる割合がおおよそ設定どおり。武家・公家は財が足りなければ選べない
  {
    const s = grown("machishu", "m", 30); s.wealth = 50; s.region = "kyo";
    const p = H.careerPaths(s, "mid").find(x => x.id === "za");
    if (p) {
      let ng = 0, spent = 0; const n = 600;
      for (let i = 0; i < n; i++) { const c = clone(s); const o = B.careerOpts(c, 99, "mid").find(x => x.career === "za"); const w0 = c.wealth; o.apply(c); spent += w0 - c.wealth; if (c.flags.careerNg) ng++; }
      const want = B.careerRisk(s, "za", "mid").fail;
      if (Math.abs(ng / n - want) > 0.07) bad("職を変える出費", "座に入るしくじりの割合が設定と合わない（" + (ng / n).toFixed(2) + "／" + want.toFixed(2) + "）");
      if (!(spent > 0)) bad("職を変える出費", "座に入っても財が減らない");
    }
    const k = grown("kokujin", "m", 30); k.flags.lord = 1; k.year = 1420; k.wealth = 0;
    const o = B.careerOpts(k, 99, "heir").find(x => x.cost > 0);
    if (o && !o.disabled) bad("職を変える出費", "財が足りないのに選べる：" + o.label);
    const h = grown("hyakusho", "m", 15); h.wealth = 0;
    const oh = B.careerOpts(h, 99, "coming").find(x => x.career === "kyo");
    if (oh && (oh.disabled || !/借りる/.test(oh.desc))) bad("職を変える出費", "庶民が借りて京へ出られない：" + oh.desc);
  }
  // 2) 財の吸い込み口：境を超えた分だけ、超えるほど重く。境の下は減らない
  {
    const s = grown("kuge", "m", 35); s.loans = 0;
    const T = B.mieT(s), sc = H.STATUS.kuge.sc, d = (rel) => { const c = clone(s); c.wealth = rel * sc; B.mieYear(c); return (rel * sc - c.wealth) / sc; };
    if (d(T - 1) !== 0) bad("財の吸い込み口", "境の下でも減る");
    const d1 = d(T + 5), d2 = d(T + 30);
    if (!(d1 > 0 && d2 / 30 > d1 / 5)) bad("財の吸い込み口", "超えた分に対して累進になっていない（" + d1.toFixed(2) + "／" + d2.toFixed(2) + "）");
    const lossP = (rel) => { let n = 0; for (let i = 0; i < 3000; i++) { const c = clone(s); c.wealth = rel * sc; c.flags.lossY = -99; B.lossYear(c); if (c.wealth < rel * sc * 0.75) n++; } return n / 3000; };
    const lo = lossP(T - 2), mid = lossP(T + 6), hi = lossP(T + 40);
    if (lo !== 0 || !(hi > mid && mid > 0)) bad("財の吸い込み口", "財に比例する損の起きやすさが財と釣り合わない（" + [lo, mid, hi].map(x => x.toFixed(3)).join("／") + "）");
  }
  // 3) 時代の出来事が年と身分で絞られている
  {
    const doso = (y, region) => { const s = grown("machishu", "m", 40); s.tier = H.tierById("machishu", "doso", y); s.region = region; s.year = y; s.wealth = 100; return s; };
    const isBuichi = (s) => { const b = B.balanceBranch(s); return !!(b && b.evId === "buichi"); };
    if (!isBuichi(doso(1454, "kyo"))) bad("時代の出来事", "1454年の京の土倉に分一銭の分岐が出ない");
    if (isBuichi(doso(1455, "kyo"))) bad("時代の出来事", "徳政の年でないのに分一銭の分岐が出る");
    if (isBuichi(doso(1454, "kyushu"))) bad("時代の出来事", "九州の土倉に京の分一銭の分岐が出る");
    const hy = grown("hyakusho", "m", 40); hy.year = 1454; hy.region = "kinai"; hy.loans = 0; hy.wealth = 5;
    if (isBuichi(hy)) bad("時代の出来事", "銭を貸していない百姓に分一銭の分岐が出る");
    { const b = (() => { const s = doso(1454, "kyo"); return B.balanceBranch(s); })(); if (b && !b.options.some(o => /分一銭/.test(o.label))) bad("時代の出来事", "1454年の分岐に分一銭の選択肢がない"); }
    { const s = doso(1457, "kyo"), b = B.balanceBranch(s); if (b && b.options.some(o => /分一銭/.test(o.label))) bad("時代の出来事", "1457年に（確かめていない）分一銭の徳政令が出る"); }
    // 御成：在京の守護家の当主だけ。押領：出仕する公家だけ
    let onari = 0, onariBad = 0, oryo = 0, oryoBad = 0;
    for (let i = 0; i < 400; i++) {
      const g = grown("shugo", "m", 35); g.tier = H.tierById("shugo", "shugo", 1420); g.flags.katoku = 1; g.region = "kyo"; g.year = 1420; const b = B.balanceBranch(g); if (b && b.evId === "onari") onari++;
      const g2 = grown("shugo", "m", 35); g2.tier = H.tierById("shugo", "shugo", 1500); g2.flags.katoku = 1; g2.region = "kyo"; g2.year = 1500; const b2 = B.balanceBranch(g2); if (b2 && b2.evId === "onari") onariBad++;
      const k = grown("kuge", "m", 35); k.rank = 10; k.year = 1450; const b3 = B.balanceBranch(k); if (b3 && b3.evId === "oryo") oryo++;
      const m = grown("machishu", "m", 35); m.year = 1450; const b4 = B.balanceBranch(m); if (b4 && (b4.evId === "oryo" || b4.evId === "onari")) oryoBad++;
    }
    if (!onari || onariBad) bad("時代の出来事", "将軍の御成の絞り込み（1420年 " + onari + "・1500年 " + onariBad + "）");
    if (!oryo || oryoBad) bad("時代の出来事", "押領の絞り込み（公家 " + oryo + "・町衆 " + oryoBad + "）");
    // 有徳銭：1400〜1560年の、富裕な庶民と国人だけ
    const utoku = (st, y, rel) => { let n = 0; for (let i = 0; i < 400; i++) { const s = grown(st, "m", 40); s.year = y; s.loans = 0; s.wealth = rel * H.STATUS[st].sc; B.utokuYear(s); if (s.yearLogs.some(l => /有徳銭/.test(l.t))) n++; } return n; };
    if (!utoku("machishu", 1470, 40)) bad("時代の出来事", "長禄〜文明の富裕な町衆に有徳銭が来ない");
    if (utoku("machishu", 1380, 40) || utoku("machishu", 1470, 3) || utoku("kuge", 1470, 40)) bad("時代の出来事", "有徳銭が年・身分・富裕の度合いで絞られていない");
  }
  // 4) 失脚：段が高いほど起きやすい。足利義教の世はとくに危うい
  {
    const fallP = (kg, y) => { let n = 0; for (let i = 0; i < 4000; i++) { const s = grown("kuge", "m", 40); s.rank = 14; s.flags.kg = kg; s.year = y; B.fallYear(s); if (s.flags.falls) n++; } return n / 4000; };
    const p1 = fallP(1, 1480), p4 = fallP(4, 1480), pY = fallP(1, 1435);
    if (!(p4 > p1 && p1 > 0)) bad("失脚", "段が高いほど失脚しやすくなっていない（" + p1.toFixed(3) + "／" + p4.toFixed(3) + "）");
    if (!(pY > p1 * 1.5)) bad("失脚", "足利義教の世が危うくない（" + pY.toFixed(3) + "／" + p1.toFixed(3) + "）");
    const s = grown("kuge", "m", 40); s.rank = 14; s.flags.kg = 3; s.year = 1435; let fell = null;
    for (let i = 0; i < 400 && !fell; i++) { const c = clone(s); B.fallYear(c); if (c.flags.falls) fell = c; }
    if (!fell || fell.flags.kg !== 2 || !fell.yearLogs.some(l => l.k === "bad" && l.src)) bad("失脚", "失脚しても段が下がらないか、記録と出典がない");
  }
  // 5) 礼銭：段に届いたとき、礼銭が要り、足りなければ見送るしかない
  {
    const s = grown("kuge", "m", 35); s.rank = 9; s.year = 1450; s.flags.kg = 0; s.rp = 100; s.flags.rpOff = 0; s.wealth = 0;
    const i = H.riseInfo(s), b = B.chRiseRp(s, i);
    if (!b || !b.options.some(o => o.k === "rise" && o.disabled && /礼銭/.test(o.desc)) || !b.options.some(o => !o.disabled)) bad("礼銭", "財のない公家の昇殿で、礼銭が足りないことが示されない");
  }
  // 6) 昇進の難しさと、狙った者が報われること（でたらめに選ぶ人と、出世の過ごし方と取り立てを選び続ける人）
  {
    const play = (st, sex, amb, n) => {
      let adults = 0, any = 0, top = 0;
      for (let i = 0; i < n; i++) {
        const s = H.newLife({ status: st, sex }); s.noAlbum = true; let g = 0, my = 0;
        while (s.alive && g++ < 2000) {
          if (s.age >= 15 && s.flags._ap !== s.age) {
            s.flags._ap = s.age; const o = H.planOptions(s);
            if (amb) { const ri = H.riseInfo(s); const p = (ri && ri.boost && o.find(x => ri.boost.includes(x.id))) || o.find(x => ["b_tegara", "b_hikan", "n_work", "sg_kyo", "sd_ryo"].includes(x.id)); if (p && (!s.plan || s.plan.id !== p.id)) H.setPlan(s, p.id); }
            else if (H.isMilestone(s.age) && o.length) H.setPlan(s, o[Math.floor(Math.random() * o.length)].id);
          }
          const r = H.advance(s);
          if (r.choice) {
            const opts = r.choice.options, ok = opts.map((o, j) => o.disabled ? -1 : j).filter(j => j >= 0);
            let j = ok[Math.floor(Math.random() * ok.length)];
            if (amb) { const rj = ok.find(k => opts[k].k === "rise"); if (rj !== undefined) j = rj; else if (/^小競り合い/.test(r.choice.title) && ok.includes(0)) j = 0; else if (/元服|分岐点 ― 武家の子/.test(r.choice.title)) { const t = ok.find(k => /家を継ぐ|家に残り|京の屋敷/.test(opts[k].label)); if (t !== undefined) j = t; } }
            H.choose(s, j);
          }
          if (r.logs) my += r.logs.filter(l => l.k === "rise").length;
        }
        if (s.age >= 15) { adults++; if (my) any++; }
      }
      return any / Math.max(1, adults);
    };
    for (const [st, sex] of [["kuge", "m"], ["shugo", "m"], ["kokujin", "m"]]) {
      const r0 = play(st, sex, false, 400), r1 = play(st, sex, true, 400); // 150人ずつでは揺れで逆転することがあった
      if (r0 > 0.8) bad("昇進", st + "：でたらめに選んでも " + Math.round(r0 * 100) + "% が上がる（簡単すぎる）");
      if (!(r1 > r0 + 0.05)) bad("昇進", st + "：出世を狙っても、でたらめと変わらない（" + Math.round(r1 * 100) + "%／" + Math.round(r0 * 100) + "%）");
      BAL_STAT.push(st + " でたらめ" + Math.round(r0 * 100) + "%・狙う" + Math.round(r1 * 100) + "%");
    }
  }
}
// ---- 遊びの手触り：賭けどころ・くぐり抜けたもの・時代の出来事の絞り込み・めあて・次の時代・段の積もり・初回の守り ----
const FEEL_STAT = [];
{
  const F = H._feel;
  const grown = (st, sex, age, extra) => { const s = H.newLife({ status: st, sex: sex || "m" }); s.noAlbum = true; s.age = age; s.year = s.birthYear + age; s.flags.coming = 1; s.flags.genpuku = 1; Object.assign(s, extra || {}); return s; };
  // 1) 賭けどころ：一生のうちに出て、賭けるものと起こりうることが書かれ、後日談が返ってくる
  {
    const ids = new Set(); let lives = 0, kake = 0, cb = 0, noBet = 0, adultC = [], ev = {}, evAll = 0, titles = {};
    for (let i = 0; i < 1500; i++) {
      const s = H.newLife({ sex: i % 2 ? "f" : "m" }); s.noAlbum = true; let g = 0, nA = 0;
      while (s.alive && g++ < 2000) {
        if (s.age >= 15 && H.isMilestone(s.age) && s.flags._ap !== s.age) { s.flags._ap = s.age; const o = H.planOptions(s); if (o.length) H.setPlan(s, o[Math.floor(Math.random() * o.length)].id); }
        const r = H.advance(s);
        if (r.choice) {
          const c = r.choice; if (s.age >= 15) nA++; const tt = (c.title || "").slice(0, 14); titles[tt] = (titles[tt] || 0) + 1;
          if (c.kind === "kake") { kake++; ids.add(c.evId); if (!c.title || /^節目/.test(c.title) || !c.options.some(o => /^賭け：/.test(o.desc || ""))) noBet++; if (c.src !== undefined && !(typeof c.src === "string" && c.src.trim())) bad("賭けどころ", c.title + "：出典が空"); }
          if (c.kind === "event") { evAll++; ev[c.evId] = (ev[c.evId] || 0) + 1; }
          const ok = c.options.map((o, j) => o.disabled ? -1 : j).filter(j => j >= 0); H.choose(s, ok[Math.floor(Math.random() * ok.length)]);
        }
        for (const l of r.logs || []) if (/年前|去年/.test(l.t) && /遣明船|跡目争い|寺に預け|頼母子|熊野詣|置文|国人一揆|蔵を|大唐米|寺内町|地下請|請け負った/.test(l.t)) cb++;
      }
      if (s.age >= 30) { lives++; adultC.push(nA / Math.max(1, s.age - 14)); }
    }
    adultC.sort((a, b) => a - b); const med = adultC[Math.floor(adultC.length / 2)];
    if (ids.size < 12) bad("賭けどころ", "出てくる賭けの種類が少ない（" + ids.size + "種／" + F.KAKE.length + "）");
    if (noBet) bad("賭けどころ", "賭けるものと起こりうることが書かれていない賭けがある（" + noBet + "）");
    if (!(cb > 50)) bad("賭けどころ", "後日談がほとんど返ってこない（" + cb + "）");
    if (!(med >= 0.58 && med <= 0.85)) bad("賭けどころ", "大人になってからの選択の数が想定の外（1年あたり " + med.toFixed(2) + "）");
    // 汎用の話（迷い犬・旅の僧・法会のあとの宴など）は、出来事の中で少数に
    // （調整前は出来事の選択のうち 54% がこれらで、よく出る選択の上位8つに迷い犬・旅の僧・病床の祈祷が入っていた）
    const gen = ["inu", "tabiso", "sake", "kitsune", "kitou", "kanbyo", "kuchiyose"].reduce((a, k) => a + (ev[k] || 0), 0);
    if (!(gen / Math.max(1, evAll) < 0.35)) bad("時代の出来事", "汎用の話の割合が高い（" + Math.round(gen / evAll * 100) + "%）");
    const top8 = Object.entries(titles).sort((a, b) => b[1] - a[1]).slice(0, 8).map(x => x[0]);
    if (top8.filter(t => ["迷い犬", "旅の僧", "法会のあとの宴", "病床の祈祷", "罠の狐", "隣の病人"].includes(t)).length > 1) bad("時代の出来事", "よく出る選択の上位8つに汎用の話が並ぶ（" + top8.join("・") + "）");
    FEEL_STAT.push("賭け " + ids.size + "種・" + kake + "回・後日談 " + cb + "・成人後の選択 1年あたり " + med.toFixed(2) + "・汎用の話 " + Math.round(gen / Math.max(1, evAll) * 100) + "%");
    // 賭けの一つずつ：条件を満たす人で組み立てられ、どの選択肢も例外なく選べる
    const kid = (s, age, sex) => s.children.push({ y: s.year - age, sex, alive: true, nm: H.makeName(s.st, sex, s.year - age, s.region, {}) });
    const FIX = {
      k_chigo: () => { const s = grown("hyakusho", "m", 30); s.region = "kinai"; kid(s, 8, "m"); return s; },
      k_kura: () => { const s = grown("machishu", "m", 40); s.wealth = 12 * H.STATUS.machishu.sc; s.flags.badY = s.year - 1; return s; },
      k_atome: () => { const s = grown("kokujin", "m", 30); s.year = 1480; s.region = "saigoku"; return s; },
      k_yake: () => { const s = grown("machishu", "m", 30); s.region = "kyo"; s.flags.burnY = s.year - 1; return s; },
      k_tano: () => { const s = grown("hyakusho", "f", 30); s.region = "kinai"; return s; },
      k_myo: () => { const s = grown("hyakusho", "m", 35); s.year = 1450; s.region = "kinai"; s.wealth = 6 * H.STATUS.hyakusho.sc; return s; },
      k_kenmin: () => { const s = H.newLife({ status: "machishu", sex: "m", year: 1420, tier: H.tierById("machishu", "doso", 1420) }); s.noAlbum = true; s.age = 35; s.year = 1455; s.region = "kyo"; s.flags.coming = 1; s.wealth = 15 * H.STATUS.machishu.sc; return s; },
      k_geko: () => { const s = grown("kuge", "m", 35); s.year = 1480; s.region = "kyo"; s.rank = 9; return s; },
      k_shugo: () => { const s = H.newLife({ status: "shugo", sex: "m", year: 1440, tier: H.tierById("shugo", "shugo", 1440) }); s.noAlbum = true; s.age = 30; s.year = 1470; s.region = "kyo"; s.flags.coming = 1; s.flags.genpuku = 1; s.flags.katoku = 1; return s; },
      k_daito: () => { const s = grown("hyakusho", "m", 30); s.region = "saigoku"; return s; },
      k_kanjin: () => { const s = grown("hyakusho", "m", 40); s.st = "so"; s.flags.sect = "jodo"; return s; },
      k_jige: () => { const s = grown("hyakusho", "m", 30); s.year = 1450; s.region = "kinai"; return s; },
      k_jinai: () => { const s = grown("hyakusho", "m", 30); s.year = 1490; s.region = "kinai"; return s; },
      k_kumano: () => { const s = grown("gyomin", "f", 40); s.hp = 60; return s; },
      k_kunikki: () => { const s = grown("kokujin", "m", 30); s.year = 1450; s.region = "togoku"; return s; },
      k_yuzuri: () => { const s = grown("kokujin", "m", 50); s.region = "togoku"; kid(s, 20, "m"); kid(s, 16, "f"); return s; },
      k_yojin: () => { const s = grown("machishu", "m", 40); s.year = 1450; s.region = "kyo"; s.wealth = 12 * H.STATUS.machishu.sc; return s; }
    };
    for (const k of F.KAKE) {
      if (!FIX[k.id]) { bad("賭けどころ", k.id + "：点検の用意がない"); continue; }
      const s = FIX[k.id](), ctx = { st: s.birthStatus, year: s.year };
      let ok = false; try { ok = k.when(s); } catch (e) { bad("賭けどころ", k.id + "：条件で例外 " + e.message); }
      if (!ok) { bad("賭けどころ", k.id + "：条件を満たす人が作れない"); continue; }
      const base = JSON.stringify(s), b = k.build(s);
      checkChoice(Object.assign({ kind: "kake" }, b), ctx);
      b.options.forEach((o, j) => { const c = JSON.parse(base); c.queue = [Object.assign({ kind: "kake", evId: k.id }, k.build(c))]; c.yearLogs = []; c.pendingLogs = []; try { const L = H.choose(c, j); if (!L || !L.length) bad("賭けどころ", k.id + "：選んでも何も書かれない（" + o.label + "）"); else L.forEach(t => checkText(t, "賭けの結果（" + k.id + "）", ctx)); if (!c.mem || !c.mem[k.id]) bad("賭けどころ", k.id + "：選んだことが後日談のために覚えられない"); } catch (e) { bad("賭けどころ", k.id + "：選ぶと例外 " + e.message); } });
    }
  }
  // 2) くぐり抜けたもの：翌年まで生きていれば記録して一行。何年も続くものは終わりの年まで。火事と戦は回数
  {
    const s = grown("hyakusho", "m", 30); s.region = "kinai"; s.year = 1461; s.yearLogs = []; s.ytags = new Set(["famine"]);
    F.survTrack(s); s.yearLogs = []; s.year++; F.survNews(s);
    if (!(s.surv || []).some(x => x.n === "寛正の飢饉") || !s.yearLogs.some(l => l.k === "good" && /寛正の飢饉を、生き延びました/.test(l.t))) bad("くぐり抜けたもの", "寛正の飢饉を越えても記録されないか、翌年の一行が出ない");
    const k = grown("machishu", "m", 30); k.region = "kyo"; k.yearLogs = []; k.ytags = new Set(["war"]);
    k.year = 1470; F.survTrack(k); F.survNews(k);
    if ((k.surv || []).some(x => x.n === "応仁の乱")) bad("くぐり抜けたもの", "応仁の乱が終わる前に記録される");
    k.year = 1477; F.survTrack(k); k.year = 1478; F.survNews(k);
    if (!(k.surv || []).some(x => x.n === "応仁の乱")) bad("くぐり抜けたもの", "応仁の乱を越えても記録されない");
    F.burned(k); F.survTrack(k); F.survNews(k); k.year++; F.burned(k); F.survTrack(k); F.survNews(k);
    const fire = (k.surv || []).find(x => x.n === "火事");
    if (!fire || fire.c !== 2) bad("くぐり抜けたもの", "火事が回数で数えられない");
    const d = grown("hyakusho", "f", 30); d.region = "kinai"; d.year = 1461; d.yearLogs = []; d.ytags = new Set(["famine"]); F.survTrack(d); d.alive = false;
    if ((d.surv || []).length) bad("くぐり抜けたもの", "その年に死んだ人にも記録される");
    // 一生を通して：記録が summary に出て、名前が空にならない
    let withS = 0;
    for (let i = 0; i < 600; i++) { const s2 = H.autoLife({ year: 1420 + (i % 140) }); const r = H.summary(s2); if (r.survList.length) withS++; for (const x of r.survList) if (!x.n || /undefined|null/.test(x.n) || !(x.y >= 1336)) bad("くぐり抜けたもの", "名前か年がおかしい：" + JSON.stringify(x)); }
    if (withS < 120) bad("くぐり抜けたもの", "記録の残る一生が少ない（" + withS + "/600）");
    FEEL_STAT.push("くぐり抜けたものの残る一生 " + withS + "/600");
  }
  // 3) 時代の出来事が、生まれ・土地・年で絞られている
  {
    const when = (id, s) => { const ids = F.SMALL_IDS(); if (!ids.includes(id)) { bad("時代の出来事", id + " がない"); return false; } return null; };
    for (const id of ["seki_kuni", "tocha", "dosotori", "tsutsumi", "rengashi", "etoki", "shidosen", "shikai", "goso", "ofumi", "rokusai"]) when(id);
    for (const id of Object.keys(F.GENERIC_W)) if (!(F.smallW(id) < 1)) bad("時代の出来事", id + " の重みが下がっていない");
    const SM = (id) => H._feel.SMALL_IDS().includes(id);
    const ev = (st, extra) => { const s = grown(st, "m", 30, extra); return s; };
    const elig = (id, s) => { const e = H._feel; return e ? null : null; };
    // 条件は、出来事の when で確かめる（_feel から SMALL は直接見えないので、prepareYear を何度も回して出るかどうかで見る）
    const appears = (id, s, n) => { for (let i = 0; i < (n || 600); i++) { const c = JSON.parse(JSON.stringify(s)); c.queue = []; c.yearLogs = []; c.pendingLogs = []; c.plan = s.plan; c.flags.careerAskA = c.age; H._bal.prepareYear(c); if (c.queue.some(q => q && q.evId === id)) return true; } return false; };
    const t1 = ev("kokujin", {}); t1.year = 1520; t1.region = "saigoku";
    if (appears("tocha", t1, 400)) bad("時代の出来事", "闘茶が1520年にも出る（全盛は南北朝〜室町初期）");
    const t2 = ev("machishu", {}); t2.region = "kyo"; t2.year = 1440;
    if (appears("seki_kuni", t2, 400)) bad("時代の出来事", "川の関が京の中で出る");
    const t3 = ev("kokujin", {}); t3.year = 1440; t3.region = "togoku";
    if (appears("rengashi", t3, 400)) bad("時代の出来事", "旅の連歌師が応仁の乱の前に出る");
    const t4 = ev("hyakusho", {}); t4.region = "kinai"; t4.year = 1490;
    if (!appears("tsutsumi", t4, 800) && !appears("rokusai", t4, 800)) bad("時代の出来事", "村の寄合・六斎市が百姓に出ない");
  }
  // 4) めあて：綴りの記録から判定。4〜8個
  {
    const G = H.ERA_GOALS;
    if (!(G.length >= 4 && G.length <= 8)) bad("めあて", "時代のめあての数が " + G.length);
    const none = H.eraGoals([]);
    if (none.some(g => g.done)) bad("めあて", "綴りが空なのに済んだめあてがある");
    const all = H.eraGoals([{ surv: ["応仁の乱", "寛正の飢饉", "正長の土一揆"], kw: 3, top: true, gk: 2, ky: 61 }]);
    if (all.some(g => !g.done)) bad("めあて", "条件を満たしても済まないめあて：" + all.filter(g => !g.done).map(g => g.id).join("・"));
    const s = H.autoLife({ status: "kuge" }), r = H.summary(s);
    for (const k of ["surv", "survList", "kakeWin", "top"]) if (r[k] === undefined) bad("めあて", "summary に " + k + " がない");
    if (typeof Ie.houseGoals !== "function" || !Ie.houseGoals().length) bad("めあて", "家のめあて（Ie.houseGoals）が使えない");
  }
  // 5) 次の時代まで：室町の次は江戸
  {
    const n = Ie.nextEra(1500, H.ERA_ID);
    if (!n || n.id !== "edo" || n.left !== 103) bad("次の時代まで", "室町の次の時代と年数がおかしい：" + JSON.stringify(n));
    const html = require("fs").readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
    if (!/id="hNext"/.test(html) || !/IeL\.nextEra\(year, ERA\)/.test(html)) bad("次の時代まで", "一生の画面に次の時代までの表示がない");
    if (!/id="kSurv"/.test(html) || !/eraGoals\(b\)/.test(html) || !/hRiseReq/.test(html)) bad("画面", "過去帳のくぐり抜けたもの・図鑑のめあて・段の要るもののどれかが画面にない");
  }
  // 6) 段の積もり：数の条件は数を、数でない条件は要るものを短く
  {
    const w = grown("kokujin", "f", 16); const i = H.riseInfo(w);
    if (!i || i.need || !H.riseReq(w, i)) bad("段の積もり", "数でない条件（武家の娘の縁談）に要るものが出ない");
    const k = grown("kokujin", "m", 25); const j = H.riseInfo(k);
    if (!j || !j.need || H.riseReq(k, j)) bad("段の積もり", "数の条件なのに要るものの文が出る、または積もりが数でない");
    for (const st of H.BIRTH_KEYS) for (const sex of ["m", "f"]) { const s = grown(st, sex, 30); const ri = H.riseInfo(s); if (ri && ri.next && !ri.need && !H.riseReq(s, ri)) bad("段の積もり", st + sex + "：次の段があるのに、積もりも要るものも出ない"); if (ri) { const t = ri.need ? ri.metric + " " + Math.round(ri.cur) + "／" + ri.need : H.riseReq(s, ri); if (t && t.length > 22) bad("段の積もり", "表示が長すぎる：" + t); } }
  }
  // 7) 初回の守り：指定があれば数え15まで死なない。指定がなければ今までどおり
  {
    let early = 0, early0 = 0, guardedMsg = 0; const n = 1500;
    for (let i = 0; i < n; i++) { const s = H.autoLife({ guardChild: true }); if (s.age < 14) early++; if (s.logs.some(l => l.t === H.GUARD_NOTE)) guardedMsg++; }
    for (let i = 0; i < n; i++) { const s = H.autoLife({}); if (s.age < 14) early0++; if (s.guardChild || s.logs.some(l => l.t === H.GUARD_NOTE)) bad("初回の守り", "指定がないのに守られる"); }
    if (early) bad("初回の守り", "守りがあるのに数え15より前に死ぬ（" + early + "人）");
    if (guardedMsg !== n) bad("初回の守り", "最初の記録に守りの一行が出ない");
    if (!(early0 / n > 0.3)) bad("初回の守り", "守りのない一生の、幼いうちの死が減っている（" + (early0 / n * 100).toFixed(0) + "%）");
    const g = H.autoLife({ guardChild: true, status: "hyakusho" });
    if (g.age >= 20 && !g.alive && g.age < 14) bad("初回の守り", "おかしな死");
    FEEL_STAT.push("初回の守り：数え15前の死 守りあり " + early + "／守りなし " + Math.round(early0 / n * 100) + "%");
  }
}
console.log("手触り：" + FEEL_STAT.join("　"));
console.log("釣り合い：一度でも上がった割合 " + BAL_STAT.join("　"));
console.log("家を継ぐ：跡取りの一生 " + ieStat.lives + " 回（同じ版 " + ieStat.here + "・次の版 " + ieStat.moved + "・孫の代 " + ieStat.gen3 + "・家が絶えた " + ieStat.none + "）行き先 " + JSON.stringify(ieStat.to) + "　家の綴り " + Ie.loadLineage().length + " 件（" + ((Date.now() - t1) / 1000).toFixed(1) + "秒）");

console.log("人生 " + (BIRTHS.length * N_EACH + N_RANDOM) + " 回（" + ((Date.now() - t0) / 1000).toFixed(1) + "秒）　平均寿命 " + mean.toFixed(1) + "歳　5歳未満 " + (under5 * 100).toFixed(0) + "%　恵まれた生まれ +70:" + (up * 100).toFixed(1) + "% 0:" + (base * 100).toFixed(1) + "% -60:" + (down * 100).toFixed(1) + "%");
if (problems.length) {
  console.log("問題 " + problems.length + " 件");
  for (const p of problems) console.log("・[" + p.kind + "] " + p.msg + (p.ctx ? "　（" + p.ctx.st + "、" + p.ctx.year + "年生まれ）" : ""));
  process.exit(1);
}
console.log("問題なし");
