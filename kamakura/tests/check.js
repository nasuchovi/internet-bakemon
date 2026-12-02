/* =========================================================
   570万分の1 ― 自動点検（node kamakura/tests/check.js）
   全身分で数千の人生を自動で流し、次を確かめる。
   - 例外が出ないこと
   - 記録の文に undefined / NaN / 置換ミス（\1）などが混ざらないこと
   - 出典欄が空や undefined になっていないこと
   - 選択肢の見出し・説明がそろっていること
   - 振り返りが「誕生」で始まり「最期」で終わり、題と本文が食い違っていないこと
   - 平均寿命・5歳未満の死亡割合が想定の範囲にあること
   - 六道輪廻の持ち越し（宿世の傾き）が効いていること
   - 家を継ぐ：跡取りの受け渡し・同じ版と次の版での続き・孫の代・家の綴り（docs/ie.md）
   - 子の結婚と孫：孫が生まれること、孫を跡取りにした受け渡し（代は＋2、間の子は「継がなかった代」）、平安からの孫の受け渡し
   - 家系図の記録（子と孫の一覧、誰が継いだか）
   - 家業とほかの職への道：どの生まれ×性別にも、一人前の分岐に「家業を継ぐ」とほかの道が2つ以上あること
   - 釣り合い：豊かになったあとの吸い込み口（体面の出費・財に比例する損）、職を変えるときの出費としくじり、
     上がったあとに下がる出来事（解官・勘事・没収など）、時代の出来事が年・地域・身分で絞られていること
   - 手触り：賭けどころ（その場の結果と後日談）、くぐり抜けたものの記録、小さな喜び（財を増やさない）、
     時代の小さな出来事の絞り込み、時代のめあて、段の積もりの表示、初めての一生の守り（指定がなければ確率は今のまま）、
     公家の「一度でも昇進した」割合（55〜65%を目安）と、出世をめざす過ごし方のほうが上がりやすいこと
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
  "親との別れ": /(父|母)「[^」]*」が.*亡くな|親を見送りました/,
  "はじめての子": /人目の子（/,
  "結婚": /夫婦|三日夜餅|所帯|結婚|一緒に|入内|嫁|連れ合いができ/,
  "最期": /により死去/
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

// 時代の出来事が、年・地域・身分で絞られていること（記録の文で見分ける）
const ERA_RULES = [
  [/石築地/, (l, s) => l.year >= 1276 && l.year <= 1332 && s.region === "kyushu", "石築地役は1276〜1332年の九州だけ"],
  [/京都大番役を務めました/, (l, s) => l.year <= 1333 && s.st === "gokenin", "京都大番役は幕府があるうちの御家人だけ"],
  [/異国警固番役で/, (l, s) => l.year >= 1275 && l.year <= 1332 && s.region === "kyushu", "異国警固番役は1275〜1332年の九州だけ"],
  [/^徳政令で/, (l) => l.year === 1297, "永仁の徳政令は1297年"],
  [/（関東御公事）/, (l, s) => l.year <= 1333 && s.st === "gokenin", "関東御公事は幕府があるうちの御家人だけ"],
  [/^悪党が、荘園の倉/, (l) => l.year >= 1260 && l.year <= 1340, "悪党の押し入りは1260〜1340年"],
  [/^勧進の聖が、橋と寺の修理のためにと、富んだ家/, (l) => l.year >= 1270, "有徳人への勧進は1270年から"],
  [/所領の一部を没収されました（地頭職/, (l, s) => s.st === "gokenin", "御家人の所領の没収は御家人だけ"]
];
const balStat = { ev: {}, falls: {}, sink: 0, oryo: 0 };
function eraCheck(r, s, ctx) {
  for (const l of r.logs || []) {
    if (l.fall) balStat.falls[l.fall] = (balStat.falls[l.fall] || 0) + 1;
    if (/（この一年の出費 財 −/.test(l.t)) balStat.sink++;
    for (const [re, ok, why] of ERA_RULES) if (re.test(l.t)) { balStat.ev[why] = (balStat.ev[why] || 0) + 1; if (!ok(l, s)) bad("時代の出来事", why + "：" + l.year + "年・" + s.st + "・" + s.region + "：" + l.t.slice(0, 30), ctx); }
  }
  if (r.choice && r.choice.title === "家領の荘園 ― 地頭の押領") { balStat.oryo++; if (!["kouzoku", "kugyo", "kizoku"].includes(s.st) || s.year < 1200 || s.year > 1336) bad("時代の出来事", "地頭の押領の選択が公家以外か、年の外に出た：" + s.st + " " + s.year, ctx); }
}
// ---------------- 手触り（賭けどころ・くぐり抜けたもの・時代の出来事） ----------------
const feel = { kake: {}, later: 0, kgLine: 0, kgRec: 0, joy: 0, era: {}, ryoto: 0 };
// 時代の小さな出来事と賭け：出てよい年・土地・身分（選択の題で見分け、出た時点の状態で確かめる）
const FEEL_RULES = [
  [/^東大寺の勧進$/, (s) => s.year >= 1185 && s.year <= 1203 && ["kinai", "kyo", "saigoku"].includes(s.region), "東大寺の勧進は1185〜1203年の畿内・京・西国だけ"],
  [/^板碑$/, (s) => ["togoku", "kamakura"].includes(s.region), "板碑は東国・鎌倉だけ"],
  [/^犬追物$/, (s) => ["gokenin", "gozoku", "bushi"].includes(s.st) && s.sex === "m" && s.year >= 1200, "犬追物は1200年以後の武家の男だけ"],
  [/^宋の青磁$/, (s) => ["kyo", "kamakura", "kyushu", "kinai"].includes(s.region), "宋の青磁は京・鎌倉・九州・畿内だけ"],
  [/二つの皇統/, (s) => s.year >= 1272 && s.year <= 1316 && s.region === "kyo" && ["kugyo", "kizoku", "kanjin"].includes(s.st), "二つの皇統の賭けは1272〜1316年の京の公家・官人だけ"],
  [/鎮西へ下る/, (s) => s.year >= 1271 && s.year <= 1284 && s.st === "gokenin", "鎮西へ下る賭けは1271〜1284年の御家人だけ"],
  [/百姓の申状/, (s) => s.st === "nomin" && s.year >= 1220 && s.year <= 1333, "百姓の申状は1220〜1333年の百姓だけ"],
  [/蔵を開くか/, (s) => s.flags.badY === s.year - 1 || [1230, 1231, 1258, 1259].includes(s.year), "蔵を開く賭けは凶作・飢饉の年だけ"],
  [/門前の人々/, (s) => s.st === "so", "門前の人々は僧尼だけ"],
  [/^賭け:焼け跡$/, (s) => s.flags.fireY === s.year - 1, "焼け跡の賭けは家が焼けた翌年だけ"]
];
function feelChoice(c, s, ctx) {
  const tt = (c.kind === "kake" ? "賭け:" : "") + c.title; // 賭けの題は、ほかの出来事の題と見分ける
  for (const [re, ok, why] of FEEL_RULES) if (re.test(tt)) { feel.era[why] = (feel.era[why] || 0) + 1; if (!ok(s)) bad("時代の出来事の絞り込み", why + "：" + s.year + "年・" + s.st + "・" + s.region, ctx); }
  if (c.kind !== "kake") return;
  feel.kake[c.kakeId] = (feel.kake[c.kakeId] || 0) + 1;
  if (!c.src) bad("賭けの選択", "出典がない：" + c.title, ctx);
  if (!c.title || /^節目/.test(c.title)) bad("賭けの選択", "題の形：" + c.title, ctx);
  if (c.options.length < 2) bad("賭けの選択", "選択肢が一つ：" + c.title, ctx);
  // 賭けるもの（財・縁・体・徳など）と、起こりうることを、少なくとも一つの選択肢に書く
  if (!c.options.some(o => /財|縁|体|徳/.test(o.desc || "") && /かも|こと|ことも|見込み|いずれ|返/.test(o.desc || ""))) bad("賭けの選択", "賭けるものと、起こりうることが書かれていない：" + c.title, ctx);
}
function feelLogs(r, s, ctx) {
  for (const l of r.logs || []) {
    if (l.pre === "後日") feel.later++;
    if (l.k === "kg") feel.kgLine++;
    if (l.joy) feel.joy++;
  }
}
function feelSummary(r, s, ctx) {
  const kg = r.kuguri || [];
  feel.kgRec += kg.length;
  const seenT = new Set();
  for (const x of kg) {
    checkText(x.t, "くぐり抜けたもの", ctx);
    if (seenT.has(x.t)) bad("くぐり抜けたもの", "同じものが二度：" + x.t, ctx);
    seenT.add(x.t);
    if (!(x.y >= r.birthYear && x.y < r.deathYear)) bad("くぐり抜けたもの", "死んだ年か生まれる前の出来事：" + x.t + "（" + x.y + "年、" + r.birthYear + "〜" + r.deathYear + "）", ctx);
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
      if (E === H) eraCheck(r, s, ctx);
      if (E === H) feelLogs(r, s, ctx);
      if (r.choice) {
        checkChoice(r.choice, ctx);
        if (E === H) feelChoice(r.choice, s, ctx);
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
  if (E === H) feelSummary(r, s, ctx);
  return s;
}

const t0 = Date.now();
const BIRTHS = ["nomin", "gyomin", "kyomin", "gozoku", "gokenin", "genin", "kanjin", "kizoku", "kugyo", "kouzoku", "hinin", "kugutsu"];
for (const st of BIRTHS) for (let i = 0; i < N_EACH; i++) live({ status: st });
const ages = [];
for (let i = 0; i < N_RANDOM; i++) { const s = live({}); if (s) ages.push(s.age); }

// 統計の範囲
const mean = ages.reduce((a, b) => a + b, 0) / ages.length;
const under5 = ages.filter(a => a < 5).length / ages.length;
if (ages.length >= 1000) {
  if (mean < 22 || mean > 30) bad("平均寿命", mean.toFixed(1) + "歳（想定22〜30。由比ヶ浜南遺跡の推計24.0歳と、平安版の生命表の調整のあいだ）");
  if (under5 < 0.27 || under5 > 0.42) bad("5歳未満の死亡", (under5 * 100).toFixed(0) + "%（想定27〜42%）");
}
// 六道輪廻の持ち越し
const share = (sh) => { let g = 0; for (let i = 0; i < 20000; i++) { const st = H.newLife({ shuku: sh }).birthStatus; if (st === "gozoku" || st === "kanjin" || st === "kizoku") g++; } return g / 20000; };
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
const ieStat = { lives: 0, here: 0, moved: 0, gen3: 0, none: 0, to: {}, mago: 0, magoLive: 0, heian: 0, heirCar: 0, heirCarQ: 0 };
function ieRec(r, house, gen) { return { house: house.id, hn: house.name, gen, era: r.era, name: r.name, sex: r.sex, by: r.birthYear, dy: r.deathYear, ky: r.kyonen, label: r.finalLabel, cause: r.cause, ep: r.epithet, kids: r.lineKids }; }
// 間の子（継がなかった代）の記録。index.html の viaRec と同じ形
function viaRec(h, gen) { const v = h.heir.via; return { house: h.house.id, hn: h.house.name, gen, era: h.from, name: v.name, sex: v.sex, by: v.by, dy: v.alive ? null : v.dy, ky: v.alive ? null : (v.age || 0) + 1, label: v.alive ? "存命。家督は子が継いだ" : "家を継ぐ前に亡くなった", played: false, heir: { ci: v.gi }, kids: [] }; }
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
  if (s.children.filter(k => k.alive && k.y <= s.year).length !== c.filter(x => x.gi == null).length) bad("跡取りの候補", "生きている子と候補の数が合わない", ctx);
  if (E === H && s.children.reduce((a, k) => a + (k.kids || []).filter(g => g.alive && g.y <= s.year).length, 0) !== c.filter(x => x.gi != null).length) bad("跡取りの候補", "生きている孫と候補の数が合わない", ctx);
  if (!c.length) { ieStat.none++; return null; }
  const r = E.summary(s);
  // 孫がいれば半分は孫を選ぶ
  const mg = c.filter(x => x.gi != null);
  const k = mg.length && Math.random() < 0.5 ? mg[Math.floor(Math.random() * mg.length)] : c[Math.floor(Math.random() * c.length)];
  if (E === H) for (const x of mg) { checkText(x.viaText || "", "孫の続柄", ctx); if (!x.via || x.rel !== "孫") bad("孫の候補", JSON.stringify(x).slice(0, 80), ctx); }
  const h = E.makeHandoff(s, k.i, Ie, k.gi);
  if (!h || h.v !== 1) { bad("受け渡し", "受け渡しデータが作れない", ctx); return null; }
  if (h.year !== s.year || h.from !== E.ERA_ID || h.to !== k.to || h.heir.age !== k.age || h.heir.birthYear !== s.year - k.age) bad("受け渡し", JSON.stringify({ y: h.year, from: h.from, to: h.to, age: h.heir.age, gi: k.gi }), ctx);
  const step = k.gi != null ? 2 : 1;
  if (h.house.gen !== (s.house ? s.house.gen : 1) + step || (s.house && h.house.id !== s.house.id)) bad("家の代", h.house.gen + "（" + (k.gi != null ? "孫" : "子") + "）", ctx);
  if (k.gi != null && E === H) {
    ieStat.mago++;
    if (!h.heir.via || !h.heir.via.name || h.heir.via.ci !== k.i) bad("孫の受け渡し", "間の子の記録がない", ctx);
    else checkText(h.heir.via.name, "間の子の名", ctx);
    checkText(h.heir.rule, "孫の相続の文", ctx);
  } else if (k.gi == null && h.heir.via) bad("受け渡し", "子なのに間の子がある", ctx);
  // 家系図の記録：子と孫の一覧（この版のみ）
  if (E === H) {
    if (!Array.isArray(r.lineKids) || r.lineKids.length !== s.children.length) bad("家系図", "子の一覧が合わない", ctx);
    for (const x of r.lineKids || []) { checkText(x.name, "家系図の子の名", ctx); for (const g of x.kids || []) checkText(g.name, "家系図の孫の名", ctx); }
  }
  for (const t of [h.heir.nameText, h.parent.name, h.parent.cause, h.parent.epithet, h.house.name, h.heir.statusLabel]) checkText(t, "受け渡しの文", ctx);
  if (!isFinite(h.heir.wealth)) bad("受け渡しの財", String(h.heir.wealth), ctx);
  if (!s.house) Ie.addLineage(ieRec(r, h.house, 1));
  const pg = s.house ? s.house.gen : 1;
  if (!Ie.setHeir(h.house.id, pg, k.gi != null ? { ci: k.i, gi: k.gi } : { ci: k.i })) bad("家系図", "誰が継いだかを残せない", ctx);
  if (k.gi != null && h.heir.via) Ie.addLineage(viaRec(h, pg + 1));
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
  const viaH = h.heir.via && h.heir.via.name != null;
  const deadRel = viaH ? (h.parent.sex === "f" ? "祖母" : "祖父") : (h.parent.sex === "f" ? "母" : "父");
  if (!z.kin.some(k => k.rel === "父") || !z.kin.some(k => k.rel === "母") || !z.kin.find(k => k.rel === deadRel) || (B === H || !viaH) && z.kin.find(k => k.rel === deadRel).alive) bad("跡取りの親族", z.kin.map(k => k.rel + (k.alive ? "" : "†")).join(",") + (viaH ? "（孫）" : ""), ctx);
  if (B === H && z.age >= 15 && z.st !== "so") { ieStat.heirCar++; const hc = z.queue.find(q => q && q.title && /家督のあと/.test(q.title)); if (hc) { ieStat.heirCarQ++; if (!hc.options.some(o => o.career === "kagyo") || !hc.options.some(o => o.career === "other" && /家は守りつつ/.test(o.label))) bad("家督のあとの道", hc.options.map(o => o.label).join("／"), ctx); } }
  if (viaH && B === H) { ieStat.magoLive++; if (!z.ie.via || !/祖父|祖母/.test(z.logs[0].t) || !/祖父|祖母/.test(z.ie.rite)) bad("孫の家督", "祖父母の跡を継いだことが出ない：" + z.logs[0].t.slice(0, 60), ctx); }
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
    if (h3) { if (h3.house.gen < 3 || h3.house.id !== h.house.id) bad("家の代", "孫の代が3代目以上にならない", g.ctx); if (ieLive(h3, g.ctx)) ieStat.gen3++; }
  }
}
// 平安の世からの孫の受け渡し：平安版が孫の候補を出せばそれを使い、出さなければ子の受け渡しに間の子をつけて試す
const HE = require(path.join(__dirname, ENG.heian));
for (let i = 0; i < 4000 && ieStat.heian < 4; i++) {
  const s = HE.autoLife({ status: ["nomin", "gozoku", "kizoku", "gyomin"][i % 4], year: 1140 + (i % 30) });
  const c = HE.heirCandidates(s, Ie).filter(x => x.to === "kamakura");
  const g = c.filter(x => x.gi != null);
  let h = null;
  try {
    if (g.length) { const k = g[i % g.length]; h = HE.makeHandoff(s, k.i, Ie, k.gi); }
    else if (c.length && i > 2000) { h = HE.makeHandoff(s, c[0].i, Ie); if (h) { h.heir.via = { name: "（試し）間の子", sex: "m", alive: false, birthYear: h.heir.birthYear - 22 }; h.house.gen += 1; } }
  } catch (e) { bad("例外", "平安からの孫の受け渡し：" + e.message, { st: "heian", year: s.birthYear }); continue; }
  if (!h || h.to !== "kamakura" || !h.heir.via) continue;
  h.house.id = "test_" + h.house.id; // 綴りの並びの点検からは外す
  const z = ieLive(h, { st: "平安→鎌倉の孫:" + h.heir.status, year: h.heir.birthYear });
  if (z) ieStat.heian++;
}
if (ieStat.heian < 2) bad("孫の受け渡し", "平安から孫として鎌倉へ移った一生が少なすぎる（" + ieStat.heian + "）");
// 家業とほかの職への道：生まれ×性別ごとに、一人前の分岐（元服・裳着・武家の娘の分岐も）を集める
const CAR = {};
for (const st of BIRTHS) for (const sex of ["m", "f"]) {
  const a = CAR[st + ":" + sex] = { reached: 0, got: 0, minOther: 99, labels: {} };
  for (let i = 0; i < 80; i++) {
    const s = H.newLife({ status: st, sex }); s.noAlbum = true;
    let seen = false, g = 0, left = null;
    while (s.alive && s.age < 17 && g++ < 400) {
      if (left == null && s.st !== st && s.age < 15) left = s.age; // 一人前の前に、元服などで別の道に進んだ
      const r = H.advance(s);
      if (!r.choice) continue;
      const c = r.choice, tagged = c.options.filter(o => o.career);
      if (tagged.length && !seen && /一人前|元服|裳着|武家の娘/.test(c.title)) {
        seen = true; a.got++;
        const oth = tagged.filter(o => o.career === "other");
        a.minOther = Math.min(a.minOther, oth.length);
        if (!tagged.some(o => o.career === "kagyo" && /家業を継ぐ/.test(o.label))) bad("一人前の道", st + ":" + sex + "：「家業を継ぐ」がない（" + c.title + "）");
        oth.forEach(o => { a.labels[o.label] = (a.labels[o.label] || 0) + 1; if (o.src !== undefined) checkText(o.src, "一人前の道の出典"); });
      }
      const ok = c.options.map((o, k) => o.disabled ? -1 : k).filter(k => k >= 0);
      H.choose(s, ok[Math.floor(Math.random() * ok.length)]);
    }
    if (seen || (s.age >= 16 && left == null)) a.reached++;
  }
  if (a.got < a.reached * 0.9) bad("一人前の道", st + ":" + sex + "：一人前の分岐が出ない（" + a.got + "/" + a.reached + "）");
  if (a.got && a.minOther < 2) bad("一人前の道", st + ":" + sex + "：家業のほかの道が2つ未満のことがある");
}
if (ieStat.heirCar && ieStat.heirCarQ < ieStat.heirCar * 0.9) bad("家督のあとの道", "一人前を過ぎた跡取りに選択が出ない（" + ieStat.heirCarQ + "/" + ieStat.heirCar + "）");
// ---------------- 釣り合い（豊かになったあとの重み・職を変える出費・下がる出来事） ----------------
const B = H._bal;
(function () {
  const realR = Math.random;
  try {
    // 体面の出費：人並み以下には掛からず、人並みを超えた分に、財が多いほど重い割合で掛かる
    const s1 = H.newLife({ status: "kugyo", sex: "m" }); s1.age = 30; s1.yearLogs = [];
    const T = B.richT(s1);
    s1.wealth = T * 0.9; B.richUpkeep(s1); if (s1.wealth !== T * 0.9) bad("財の吸い込み口", "人並み以下の財に体面の出費が掛かった");
    s1.wealth = T * 2; const c2 = B.richUpkeep(s1); s1.wealth = T * 4; const c4 = B.richUpkeep(s1);
    if (!(c2 > 0 && c4 / (T * 3) > c2 / T)) bad("財の吸い込み口", "財が多いほど出費の割合が重くならない（" + c2 + " / " + c4 + "）");
    // 財に比例する損：豊かな家ほど起きやすく、損の額も財に比例する
    let nr = 0, np = 0;
    for (let i = 0; i < 4000; i++) {
      const a = H.newLife({ status: "gokenin", sex: "m" }); a.age = 35; a.yearLogs = []; a.wealth = B.richT(a) * 4; const w0 = a.wealth;
      if (B.richLoss(a)) { nr++; if (!(a.wealth < w0 * 0.86)) bad("財の吸い込み口", "財に比例する損が小さすぎる"); }
      const b = H.newLife({ status: "gokenin", sex: "m" }); b.age = 35; b.yearLogs = []; b.wealth = B.richT(b) * 1.2; if (B.richLoss(b)) np++;
    }
    if (!(nr > np * 1.8)) bad("財の吸い込み口", "豊かな家ほど損が起きやすくなっていない（" + nr + " / " + np + "）");
    balStat.lossRich = nr; balStat.lossPoor = np;
    // 職を変える：家業や当たり前の弟子入りは出費なし。ほかの道には出費か危うさが書かれている。一生の途中は一人前より重い
    for (const st of BIRTHS) for (const sex of ["m", "f"]) {
      const x = H.newLife({ status: st, sex }); x.age = 15; x.flags.genpuku = 1;
      for (const md of ["ichi", "mid"]) for (const p of B.careerPaths(x, md)) {
        const rk = B.careerRisk(p.id, md, x);
        const free = !rk || (!rk.cost && !(rk.f > 0) && !rk.irr);
        if (!free && !/（[^）]*(財 |しくじる|後戻り)/.test(p.label)) bad("職を変える出費", st + ":" + sex + "：出費や危うさが見出しに書かれていない：" + p.label);
        if (rk && rk.ichiFree && md === "ichi" && rk.cost) bad("職を変える出費", "当たり前の奉公・弟子入りに出費がある：" + p.label);
      }
    }
    const n0 = H.newLife({ status: "nomin", sex: "m" }); n0.age = 15;
    const rc = B.careerRisk("city", "ichi", n0), rm = B.careerRisk("city", "mid", n0);
    if (!(rm.cost > rc.cost && rm.f > rc.f)) bad("職を変える出費", "一生の途中の転機が一人前より重くない");
    const k0 = H.newLife({ status: "kyomin", sex: "m" }); k0.age = 15;
    const rb = B.careerRisk("banjo", "ichi", k0), rbm = B.careerRisk("banjo", "mid", k0);
    if (rb.cost || !(rbm.cost > 0)) bad("職を変える出費", "弟子入りは一人前なら出費なし、途中なら出費あり、になっていない");
    // 借りて進む：財がなくても選べ、借りが残り、しくじりの見込みが付く
    const s4 = H.newLife({ status: "nomin", sex: "m" }); s4.age = 15; s4.wealth = 0;
    const city = B.careerPaths(s4, "ichi").find(p => p.id === "city");
    if (!city) bad("職を変える出費", "百姓の一人前に町へ出る道がない");
    else {
      if (city.disabled) bad("職を変える出費", "借りて進めるはずの道が選べない");
      const lines = city.apply(s4);
      if (!(s4.wealth < 0)) bad("職を変える出費", "支度の借りが残らない");
      if (!lines.some(t => /借り/.test(t))) bad("職を変える出費", "借りたことが記録に出ない");
      if (!s4.flags.ctry) bad("職を変える出費", "しくじりの見込みが付かない");
      else {
        s4.flags.ctry.p = 1; s4.year = s4.flags.ctry.y; s4.yearLogs = [];
        B.careerTrial(s4);
        if (!s4.yearLogs.some(l => l.fall === "career")) bad("職を変える出費", "しくじりが起きても記録がない");
        else balStat.careerFail = 1;
      }
    }
    // 足りなければ選べない（理由つき）：在京人の宿所の費え
    const s5 = H.newLife({ status: "gokenin", sex: "m", year: 1250 }); s5.age = 15; s5.wealth = 0;
    const zk = B.careerPaths(s5, "ichi").find(p => p.id === "zaikyo");
    if (zk && !(zk.disabled && zk.reason)) bad("職を変える出費", "財が足りないのに在京人の道が選べる");
    // 下がる出来事：位の高い公家ほど、解官・勘事が起きやすい
    let hi = 0, lo = 0;
    for (let i = 0; i < 4000; i++) {
      const a = H.newLife({ status: "kugyo", sex: "m" }); a.age = 40; a.flags.genpuku = 1; a.rank = 16; a.yearLogs = []; const r0 = a.rank;
      B.fallYear(a); const f = a.yearLogs.find(l => l.fall); if (f) { hi++; if (f.fall === "gekan" && a.rank !== r0 - 1) bad("下がる出来事", "解官で位が下がっていない"); }
      const b = H.newLife({ status: "kugyo", sex: "m" }); b.age = 40; b.flags.genpuku = 1; b.rank = 9; b.yearLogs = []; B.fallYear(b); if (b.yearLogs.some(l => l.fall)) lo++;
    }
    if (!(hi > lo * 1.5 && hi > 30)) bad("下がる出来事", "位が高いほど失脚しやすくなっていない（" + hi + " / " + lo + "）");
    // 御家人の守護代・新恩も、ときどき解かれ・召し上げられる
    let gk = 0;
    for (let i = 0; i < 4000; i++) { const a = H.newLife({ status: "gokenin", sex: "m" }); a.age = 40; a.flags.shugodai = 1; a.flags.onsho = 1; a.flags.shoryo = 3; a.yearLogs = []; B.fallYear(a); if (a.yearLogs.some(l => l.fall === "shugodai")) { gk++; if (a.flags.shugodai) bad("下がる出来事", "守護代を解かれたのに守護代のまま"); } }
    if (gk < 10) bad("下がる出来事", "守護代が解かれることがない（" + gk + "）");
    // 叙位の付け届け：家の格と位に応じる
    const kf = H.newLife({ status: "kizoku", sex: "m" }); kf.rank = 5; const f5 = B.kanFee(kf); kf.rank = 12; if (!(B.kanFee(kf) > f5 && f5 > 0)) bad("昇進の費え", "叙位の付け届けが位に応じていない");
  } finally { Math.random = realR; }
})();
// ---------------- 手触りの確かめ ----------------
const F = H._feel, t2 = Date.now();
// 賭けどころ：どの賭けも、それに合う生まれ・年で出ること。後日談が返ってくること
const KAKE_SETUP = {
  tera: { status: "nomin" }, kura: { status: "gozoku", year: 1205 }, atome: { status: "gozoku", sex: "m" }, yakeato: { status: "kyomin" }, tanomoshi: { status: "kyomin" },
  chinzei: { status: "gokenin", sex: "m", year: 1240 }, ryoto: { status: "kizoku", sex: "m", year: 1245 }, moshijo: { status: "nomin", year: 1230 }, kanjinso: null,
  kariage: { status: "kyomin" }, menoto: { status: "gokenin", sex: "f" }, areta: { status: "nomin" }, segyo: null, zenkoji: { status: "nomin" }
};
for (let i = 0; i < 1500; i++) {
  const ids = H.KAKE_IDS.filter(id => KAKE_SETUP[id] && !(feel.kake[id] >= 2));
  if (!ids.length) break;
  live(Object.assign({}, KAKE_SETUP[ids[i % ids.length]]));
}
// 僧の賭け：出家した人で確かめる
for (let i = 0; i < 400 && !(feel.kake.kanjinso && feel.kake.segyo); i++) {
  const s = H.newLife({ status: "nomin", sex: "m", year: 1215 }); s.noAlbum = true; s.st = "so"; s.flags.sect = "ritsu"; s.age = 24; s.year += 24;
  live({ _pre: s }, H, { st: "so", year: s.birthYear });
}
for (const id of H.KAKE_IDS) if (!feel.kake[id]) bad("賭けの選択", "一度も出ない：" + id);
if (feel.later < 30) bad("賭けの選択", "後日談がほとんど返ってこない（" + feel.later + "）");
// 賭けの後日談：選んだ道ごとの結果の関数がそろっていること
for (const k of F.KAKE) {
  if (k.id === "ryoto") continue; // 院政が入れ替わる年に返る（RYOTO_SWAP）
  if (!k.later || !Object.keys(k.later).length) bad("賭けの選択", "後日談がない：" + k.id);
}
// 二つの皇統：入れ替わりの年に、ついた側の浮き沈みが返ってくる
for (const side of ["j", "d"]) {
  const s = H.newLife({ status: "kizoku", sex: "m", year: 1250 }); s.noAlbum = true; s.flags.ryoto = side; s.flags.genpuku = 1; s.year = 1287; s.age = 37; s.yearLogs = [];
  F.kakeLater(s);
  const l = s.yearLogs.find(x => x.pre === "後日");
  if (!l || l.k !== (side === "j" ? "good" : "bad")) bad("賭けの選択", "二つの皇統の後日談（1287年・" + side + "）：" + (l ? l.k : "なし"));
}
// くぐり抜けたもの：一生の中で記され、出来事の名がそろっていること
if (feel.kgLine < 100) bad("くぐり抜けたもの", "生き延びた一行が少なすぎる（" + feel.kgLine + "）");
if (feel.kgRec < 100) bad("くぐり抜けたもの", "過去帳に残る記録が少なすぎる（" + feel.kgRec + "）");
{ // 寛喜の飢饉を越えた人には「寛喜の飢饉」が残る
  let n = 0, got = 0;
  for (let i = 0; i < 300; i++) { const s = H.autoLife({ status: "kugyo", year: 1215 }); if (s.year >= 1233) { n++; if ((s.kuguri || []).some(x => x.t === "寛喜の飢饉")) got++; } }
  if (n > 20 && got / n < 0.95) bad("くぐり抜けたもの", "寛喜の飢饉を越えた人に記録がない（" + got + "/" + n + "）");
}
// 小さな喜び：財を増やさない
for (const j of F.JOYS) {
  for (const st of ["nomin", "kizoku", "gokenin", "so", "kyomin", "hinin"]) {
    const s = H.newLife({ status: st === "so" ? "nomin" : st, year: 1250 }); s.age = 40; s.year = 1290; s.region = st === "kizoku" ? "kyo" : s.region;
    if (st === "so") s.st = "so";
    s.children.push({ y: 1287, sex: "m", alive: true, nm: s.nm, kids: [{ y: 1286, sex: "f", alive: true, nm: s.nm }] });
    let ok = false; try { ok = j.when(s); } catch (e) { bad("小さな喜び", j.id + "：" + e.message); }
    if (!ok) continue;
    const w = s.wealth, r = j.fx(s);
    if (s.wealth !== w) bad("小さな喜び", "財が動く：" + j.id);
    checkText(r[0], "小さな喜びの文（" + j.id + "）");
  }
}
if (feel.joy < 50) bad("小さな喜び", "ほとんど出ない（" + feel.joy + "）");
// 時代の小さな出来事：絞り込みの規則にかかった数（0件なら規則が効いていない）
// 出る年・土地が狭い出来事は、でたらめな一生では出ないこともあるので、足りなければ合った生まれで確かめる
const ERA_SETUP = { "東大寺の勧進は1185〜1203年の畿内・京・西国だけ": { status: "kyomin", year: 1165 }, "板碑は東国・鎌倉だけ": { status: "gokenin" }, "犬追物は1200年以後の武家の男だけ": { status: "gokenin", sex: "m", year: 1220 }, "宋の青磁は京・鎌倉・九州・畿内だけ": { status: "kyomin" } };
for (const why in ERA_SETUP) for (let i = 0; i < 400 && !feel.era[why]; i++) live(Object.assign({}, ERA_SETUP[why]));
for (const why of ["東大寺の勧進は1185〜1203年の畿内・京・西国だけ", "板碑は東国・鎌倉だけ", "犬追物は1200年以後の武家の男だけ", "宋の青磁は京・鎌倉・九州・畿内だけ"]) if (!feel.era[why]) bad("時代の出来事の絞り込み", "一度も出ない：" + why);
// 汎用の出来事は、時代の出来事より出にくい
for (const id of ["kanbyo", "tabiso", "kitsune", "heike", "chanomi", "suzumushi"]) { const e = F.SMALL.find(x => x.id === id); if (!e || !(e.w < 1)) bad("汎用の出来事", "頻度が下がっていない：" + id); }
// 時代のめあて：綴りの記録から決まる
{
  const G = H.eraGoals([{ by: 1220, dy: 1290, ky: 71, kg: ["寛喜の飢饉", "文永の役", "正嘉地震"], top: true, mago: 2, kw: 1 }]);
  if (G.length < 4 || G.length > 8) bad("めあて", "時代のめあての数：" + G.length);
  const off = G.filter(g => !g.done && g.id !== "bakumetsu").map(g => g.id);
  if (off.length) bad("めあて", "満たした記録なのに済まない：" + off.join(","));
  if (G.find(g => g.id === "bakumetsu").done) bad("めあて", "1290年に亡くなった人が幕府の終わりを見届けた");
  if (H.eraGoals([]).some(g => g.done)) bad("めあて", "空の綴りで済んだものがある");
  for (const g of G) checkText(g.label, "めあての文");
}
// 次の時代までの年数：common/ie.js の Ie.nextEra（表示は index.html）
{ const nx = Ie.nextEra(1300, H.ERA_ID); if (!nx || nx.name !== "室町" || nx.left !== 36) bad("次の時代まで", JSON.stringify(nx)); }
// 段の積もりの表示：次の段があれば、数の積もりか、要るものの短い一文が出る
{
  const miss = {};
  for (const st of BIRTHS) for (let i = 0; i < 25; i++) {
    const s = H.newLife({ status: st, sex: i % 2 ? "f" : "m" }); s.noAlbum = true; let g = 0;
    while (s.alive && g++ < 2000) {
      const r = H.advance(s); if (r.choice) { const ok = r.choice.options.map((o, j) => o.disabled ? -1 : j).filter(j => j >= 0); H.choose(s, ok[Math.floor(Math.random() * ok.length)]); }
      const ri = H.riseInfo(s); if (!ri || !ri.next) continue;
      const t = H.riseShort(ri);
      if (!t) miss[s.st + ":" + ri.name + "→" + ri.next] = 1;
      else if (t.length > 16 || /undefined|NaN/.test(t)) bad("段の積もり", "表示が長すぎるか崩れている：" + t);
    }
  }
  if (Object.keys(miss).length) bad("段の積もり", "次の段があるのに何も出ない：" + Object.keys(miss).slice(0, 5).join("、"));
}
// 初めての一生の守り：数え15まで死なない。指定がなければ今までどおり（上の平均寿命・5歳未満の検査）
{
  let young = 0, line = 0;
  for (let i = 0; i < 1500; i++) {
    const s = H.autoLife({ guardChild: true });
    if (s.age < 14) young++;
    if (s.logs.some(l => /初めての一生なので/.test(l.t))) line++;
  }
  if (young) bad("初めての一生の守り", "数え15より前に死んだ（" + young + "人）");
  if (line < 1500) bad("初めての一生の守り", "正直な一行が出ていない");
  let u5 = 0; for (let i = 0; i < 1500; i++) if (H.autoLife({}).age < 5) u5++;
  if (u5 / 1500 < 0.27) bad("初めての一生の守り", "指定がないのに幼い死が減った（" + (u5 / 15).toFixed(0) + "%）");
}
// 公家の昇進：一度でも上がった割合（成人のうち）。でたらめと、出世をめざす過ごし方を選び続けた場合
const PROMO = ["n_in", "n_work", "k_kagyo", "nf_nyobo", "nf_gyoji"];
function riseShare(st, promo, n) {
  let adults = 0, any = 0;
  for (let i = 0; i < n; i++) {
    const s = H.newLife({ status: st, sex: i % 2 ? "f" : "m" }); s.noAlbum = true; let g = 0, rose = 0;
    while (s.alive && g++ < 2000) {
      if (s.age >= 15 && H.isMilestone(s.age) && s.flags._ap !== s.age) { s.flags._ap = s.age; const o = H.planOptions(s); let pk = o[Math.floor(Math.random() * o.length)]; if (promo) pk = o.find(x => PROMO.includes(x.id)) || pk; if (pk) H.setPlan(s, pk.id); if (Math.random() < 0.5) { const so = H.spendOptions(s).filter(x => !x.disabled); if (so.length) H.spend(s, so[Math.floor(Math.random() * so.length)].label); } }
      const r = H.advance(s);
      if (r.choice) { const ok = r.choice.options.map((o, j) => o.disabled ? -1 : j).filter(j => j >= 0); H.choose(s, ok[Math.floor(Math.random() * ok.length)]); }
      if (r.logs && r.logs.some(l => l.k === "rise")) rose = 1;
    }
    if (s.age >= 15) { adults++; any += rose; }
  }
  return any / Math.max(1, adults);
}
const riseTxt = [];
for (const st of ["kouzoku", "kugyo", "kizoku", "kanjin"]) {
  const a = riseShare(st, false, 500), p = riseShare(st, true, 500);
  riseTxt.push(st + " " + Math.round(a * 100) + "%（出世狙い " + Math.round(p * 100) + "%）");
  if (a < 0.5 || a > 0.7) bad("公家の昇進", st + "：一度でも上がった割合 " + Math.round(a * 100) + "%（目安55〜65%、ぶれを見て50〜70%で検査）");
  if (p <= a) bad("公家の昇進", st + "：出世をめざす過ごし方のほうが上がりにくい（" + Math.round(p * 100) + "% ≤ " + Math.round(a * 100) + "%）");
}
console.log("手触り：賭け " + JSON.stringify(feel.kake) + "　後日談 " + feel.later + "　生き延びた一行 " + feel.kgLine + "　くぐり抜けたもの " + feel.kgRec + "　小さな喜び " + feel.joy + "　時代の出来事 " + JSON.stringify(feel.era) + "　公家の昇進 " + riseTxt.join("・") + "（" + ((Date.now() - t2) / 1000).toFixed(1) + "秒）");
// 一生を流した中で、吸い込み口と下がる出来事が実際に起きていること
if (balStat.sink < 20) bad("財の吸い込み口", "体面の出費の記録が少なすぎる（" + balStat.sink + "）");
if (Object.values(balStat.falls).reduce((a, b) => a + b, 0) < 20) bad("下がる出来事", "下がる出来事が少なすぎる（" + JSON.stringify(balStat.falls) + "）");
if (balStat.oryo < 3) bad("時代の出来事", "地頭の押領の選択がほとんど出ない（" + balStat.oryo + "）");
// 家の綴り：代々が順にそろっていること
const hs = Ie.houses().filter(x => !/^test_/.test(x.id));
if (!hs.length) bad("家の綴り", "記録がない");
for (const x of hs.slice(0, 50)) {
  const l = Ie.houseLineage(x.id);
  l.forEach((r, k) => { if (r.gen !== k + 1) bad("家の綴り", x.id + "：第" + r.gen + "代の並び"); for (const f of (r.played === false ? ["name", "label", "hn"] : ["name", "label", "cause", "ep", "hn"])) checkText(r[f], "家の綴りの" + f); });
  l.forEach((r, k) => { if (k < l.length - 1 && r.played !== false && !r.heir) bad("家系図", x.id + "：第" + r.gen + "代に誰が継いだかがない"); if (r.heir && r.kids && r.kids.length && !r.kids[r.heir.ci]) bad("家系図", "継いだ子の番号が子の一覧にない"); if (r.heir && r.heir.gi != null && r.kids && r.kids[r.heir.ci] && !r.kids[r.heir.ci].kids[r.heir.gi]) bad("家系図", "継いだ孫の番号が孫の一覧にない"); });
}
if (ieStat.lives < 60) bad("家を継ぐ", "跡取りの一生が少なすぎる（" + ieStat.lives + "）");
if (H.ERA_ID !== "muromachi" && ieStat.moved < 10) bad("家を継ぐ", "次の時代へ移った跡取りが少なすぎる（" + ieStat.moved + "）");
if (H.ERA_ID === "muromachi" && ieStat.moved) bad("家を継ぐ", "江戸の版はまだないのに、ほかの版へ移った");
if (ieStat.gen3 < 5) bad("家を継ぐ", "孫の代まで続いた家が少なすぎる（" + ieStat.gen3 + "）");
if (ieStat.mago < 10) bad("孫の受け渡し", "孫を跡取りにした受け渡しが少なすぎる（" + ieStat.mago + "）");
if (ieStat.magoLive < 5) bad("孫の受け渡し", "孫として生きた一生が少なすぎる（" + ieStat.magoLive + "）");
console.log("家を継ぐ：跡取りの一生 " + ieStat.lives + " 回（同じ版 " + ieStat.here + "・次の版 " + ieStat.moved + "・孫の代 " + ieStat.gen3 + "・家が絶えた " + ieStat.none + "・孫を跡取りに " + ieStat.mago + "（この版で孫として生きた " + ieStat.magoLive + "））行き先 " + JSON.stringify(ieStat.to) + "　家の綴り " + Ie.loadLineage().length + " 件（" + ((Date.now() - t1) / 1000).toFixed(1) + "秒）");

console.log("一人前の道：" + Object.entries(CAR).map(([k, a]) => k + " " + a.got + "/" + a.reached + "（ほかの道 " + (a.minOther === 99 ? "-" : a.minOther) + "〜" + Object.keys(a.labels).length + "種）").join("　") + "　平安から孫として " + ieStat.heian + "　家督のあとの選択 " + ieStat.heirCarQ + "/" + ieStat.heirCar);
console.log("釣り合い：体面の出費 " + balStat.sink + " 件　下がる出来事 " + JSON.stringify(balStat.falls) + "　地頭の押領の選択 " + balStat.oryo + "　豊かな家の損 " + balStat.lossRich + "/貧しい家 " + balStat.lossPoor + "　時代の出来事 " + JSON.stringify(balStat.ev));
console.log("人生 " + (BIRTHS.length * N_EACH + N_RANDOM) + " 回（" + ((Date.now() - t0) / 1000).toFixed(1) + "秒）　平均寿命 " + mean.toFixed(1) + "歳　5歳未満 " + (under5 * 100).toFixed(0) + "%　恵まれた生まれ +70:" + (up * 100).toFixed(1) + "% 0:" + (base * 100).toFixed(1) + "% -60:" + (down * 100).toFixed(1) + "%");
if (problems.length) {
  console.log("問題 " + problems.length + " 件");
  for (const p of problems) console.log("・[" + p.kind + "] " + p.msg + (p.ctx ? "　（" + p.ctx.st + "、" + p.ctx.year + "年生まれ）" : ""));
  process.exit(1);
}
console.log("問題なし");
