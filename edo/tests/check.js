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
   - 子の結婚と孫・孫を跡取りにする受け渡し（江戸の中と、室町の世から）・家系図の記録（docs/ie.md 8・9）
   - 家業と、ほかの職への道：一人前の分岐・家督のあとの分岐・途中の転職で、段と過ごし方がつじつまの合うこと（docs/ie.md 10）
   - 釣り合い：職を変えるときの出費としくじり、失脚、財の吸い込み口、時代の出来事が年・地域・身分で絞られていること
   - 手触り：賭けどころ（賭けるものの書き方・後日談）、くぐり抜けたものの記録、江戸らしい出来事の絞り込みと汎用の話の重み、
     成人後の選択の数、めあての判定と次の時代（江戸は最後の版なので出ない）、段の積もりの表示、初めての一生の守り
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
const TITLES = new Map();
function checkChoice(c, ctx) {
  TITLES.set(c.title, (TITLES.get(c.title) || 0) + 1);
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
      // 身分や職が変わっても、段（立身）と今の立場の名がつじつまの合うこと
      if (E === H && s.alive && s.age >= 15 && !s.queue.length) {
        const ri = E.riseInfo(s);
        if (!ri || !ri.name) bad("段がない", s.st + "/" + (s.flags.job || "-") + "/" + s.sex, ctx);
        else if (ri.next && ri.need != null && !(ri.need > 0)) bad("段の条件", s.st + "/" + ri.name, ctx);
        checkText(E.curLabel(s), "今の立場", ctx);
      }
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
  if (!s.noAlbum) checkAlbum(r, ctx, E);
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

// ---------------- 家業と、ほかの職への道（docs/ie.md 10） ----------------
// 生まれ×男女ごとに、一人前の分岐に家業のほかの道が2つ以上あること。道を一つずつ選んで一生を流し、段と過ごし方が崩れないこと
const career = {};
for (const st of BIRTHS) for (const sex of ["m", "f"]) {
  const key = st + "/" + sex, rec = career[key] = { min: 99, ids: new Set(), tried: new Set() };
  for (let t = 0; t < 12; t++) {
    const a = H.careerAudit(st, sex, 1640 + Math.floor(Math.random() * 200));
    rec.min = Math.min(rec.min, a.others.length);
    for (const o of a.others) rec.ids.add((o.match(/〔(.+)〕$/) || [, o])[1]);
  }
  if (rec.min < 2) bad("一人前の道", key + "：家業のほかの道が" + rec.min + "つしかないことがある");
  for (const id of rec.ids) {
    for (let t = 0; t < 10 && !rec.tried.has(id); t++) {
      const s = H.newLife({ status: st, sex, year: 1640 + Math.floor(Math.random() * 200) });
      const age = st === "kuge" || (st === "bushi" && sex === "f") ? 12 : st === "bushi" ? 14 : 15;
      s.age = age; s.year = s.birthYear + age; s.queue = []; s.noAlbum = true; // 年を飛ばしたので、振り返りは調べない
      const o = H.careerList(s, "coming").find(x => x.id === id);
      if (!o) continue;
      rec.tried.add(id);
      const lines = o.apply(s);
      for (const l of lines || []) checkText(l, "道を選んだ文（" + id + "）", { st: key, year: s.birthYear });
      live({ _pre: s }, H, { st: "道:" + key + ":" + id, year: s.birthYear });
    }
  }
}
// 家督のあとの道（跡取り）・一生の途中の転職
for (let i = 0; i < 400; i++) {
  const st = BIRTHS[i % BIRTHS.length];
  const s = H.newLife({ status: st, year: 1650 + Math.floor(Math.random() * 180) });
  s.age = 20 + Math.floor(Math.random() * 20); s.year = s.birthYear + s.age; s.flags.coming = 1; s.flags.genpuku = 1;
  for (const mode of ["heir", "mid"]) for (const o of H.careerList(s, mode)) { checkText(o.label, "道の見出し（" + mode + "）", { st, year: s.birthYear }); if (o.src !== undefined) checkText(o.src, "道の出典（" + o.id + "）", { st, year: s.birthYear }); }
}

// ---------------- 釣り合い：職を変えるときの出費としくじり・失脚・財の吸い込み口・時代の出来事 ----------------
const balStat = {};
function freshAt(st, sex, year, age, flags) {
  const s = H.newLife({ status: st, sex, year: year - age });
  s.age = age; s.year = year; s.queue = []; s.noAlbum = true; s.flags.coming = 1; s.flags.genpuku = 1;
  Object.assign(s.flags, flags || {});
  return s;
}
function runYears(s, n, logs) {
  for (let i = 0; i < n && s.alive; i++) {
    const r = H.advance(s);
    if (r.choice) { const ok = r.choice.options.map((o, j) => o.disabled ? -1 : j).filter(j => j >= 0); H.choose(s, ok[Math.floor(Math.random() * ok.length)]); i--; continue; }
    if (logs) for (const l of r.logs || []) logs.push({ t: l.t, year: l.year, st: s.st, region: s.region, k: l.k });
  }
}
// 1) 職を変える道：一人前の分岐で当たり前の道（職人への弟子入り）はそのまま。ほかの道には出費か危うさが書いてあり、選ぶと財が減るか、しくじることがある
{
  const s0 = freshAt("hyakusho", "m", 1750, 15);
  const co = H.careerList(s0, "coming"), mi = H.careerList(freshAt("hyakusho", "m", 1750, 30), "mid");
  const sh = co.find(o => o.id === "shokunin");
  if (sh && /財 |しくじる/.test(sh.desc)) bad("職を変える道", "一人前の分岐の弟子入りに出費が付いている");
  const shMid = mi.find(o => o.id === "shokunin");
  if (shMid && !/財 /.test(shMid.desc)) bad("職を変える道", "途中の転機の弟子入りに出費が書いていない");
  for (const o of co.concat(mi)) if (["edo", "chugen", "yoshi", "tenarai", "isha", "shukke"].includes(o.id) && !/（財 [0-9.]+〈/.test(o.desc)) bad("職を変える道", o.id + "：出費が選択肢の文に書いていない（" + o.desc + "）");
  // 江戸へ出る：選ぶと路銀がかかり、ときどき無宿になる
  let ng = 0, paid = 0, n = 0;
  for (let i = 0; i < 300; i++) {
    const s = freshAt("hyakusho", "m", 1750, 20); s.wealth = 5; s.region = s.birthRegion = "kanto"; s.flags.joka = 0;
    const o = H.careerList(s, "coming").find(x => x.id === "edo"); if (!o) continue;
    n++; o.apply(s);
    if (s.st === "mushuku") ng++;
    if (s.wealth < 5) paid++;
  }
  if (n < 100 || ng === 0 || ng > n * 0.35) bad("職を変える道", "江戸へ出てしくじる割合がおかしい（" + ng + "/" + n + "）");
  if (paid < n * 0.95) bad("職を変える道", "江戸へ出る路銀がかからない（" + paid + "/" + n + "）");
  // 一生の途中の転機は、一人前の分岐より重い
  const cIsha = (mode, age) => { const s = freshAt("chonin", "m", 1750, age); s.wealth = 30; const o = H.careerList(s, mode).find(x => x.id === "isha"); return o ? +(o.desc.match(/財 ([0-9.]+)/) || [, 0])[1] : null; };
  const c1 = cIsha("coming", 15), c2 = cIsha("mid", 30);
  if (!(c1 > 0 && c2 > c1)) bad("職を変える道", "途中の転機の出費が一人前の分岐より重くない（" + c1 + " / " + c2 + "）");
  // 大きな出費（持参金）は、財が足りなければ選べない
  const sp = freshAt("chonin", "m", 1800, 18, {}); sp.wealth = 25;
  const js = H.careerList(sp, "coming").find(x => x.id === "jisankin");
  if (!js || !js.disabled || !/財が足りない/.test(js.reason || "")) bad("職を変える道", "持参金の道が、財が足りなくても選べる");
  // 道を選んで、しくじった人がいること（一人前の分岐を流す）
  let tries = 0, fails = 0;
  for (let i = 0; i < 400; i++) {
    const st = ["hyakusho", "chonin", "shokunin", "ronin", "bushi"][i % 5];
    const s = freshAt(st, "m", 1700 + (i % 150), st === "bushi" ? 14 : 15); s.wealth = Math.max(s.wealth, 10);
    const list = H.careerList(s, "mid").filter(o => !o.disabled && /しくじる/.test(o.desc));
    if (!list.length) continue;
    const o = list[i % list.length]; tries++;
    const before = s.flags.careerNg || 0; const lines = o.apply(s); for (const l of lines || []) checkText(l, "道を選んだ文（" + o.id + "）", { st, year: s.birthYear });
    if ((s.flags.careerNg || 0) > before) fails++;
  }
  if (!tries || fails === 0 || fails > tries * 0.6) bad("職を変える道", "しくじる割合がおかしい（" + fails + "/" + tries + "）");
  balStat.career = fails + "/" + tries;
}
// 2) 失脚：高い段にいる者は、ときどき下がる。家を継いだ当主より下には落ちない
{
  let down = 0, below = 0, n = 0;
  for (let i = 0; i < 200; i++) {
    const s = freshAt("bushi", "m", 1700 + (i % 120), 40);
    s.flags.L_hanshi = 3; s.flags.katoku = 1; s.flags.lastRiseY = -99;
    const ld0 = H._ladder(s); if (!ld0 || ld0.key !== "hanshi") continue;
    n++; runYears(s, 15);
    const ld = H._ladder(s);
    if (s.flags.fallN) down++;
    if (ld && ld.key === "hanshi" && ld.lv < 1) below++;
  }
  if (n < 100 || down < n * 0.1 || down > n * 0.8) bad("失脚", "重役の家臣が15年で下がる割合がおかしい（" + down + "/" + n + "）");
  if (below) bad("失脚", "家督を継いだ当主が部屋住みに落ちた（" + below + "）");
  balStat.fall = down + "/" + n;
}
// 3) 財の吸い込み口：財の多い家ほど、財が減っていく。少ない家は、分限の出費を受けない
{
  const rich = [], poor = [];
  let shocks = 0;
  for (let i = 0; i < 160; i++) {
    const s = freshAt("chonin", "m", 1700 + (i % 100), 35); s.flags.hoko = 0;
    s.wealth = 60; const logs = []; runYears(s, 10, logs);
    if (s.alive) rich.push(s.wealth);
    shocks += logs.filter(l => /（財 −/.test(l.t)).length;
    const q = freshAt("chonin", "m", 1700 + (i % 100), 35); q.flags.hoko = 0; q.wealth = 3; const ql = []; runYears(q, 3, ql);
    if (ql.some(l => /付き合いと扶けに消えました/.test(l.t)) && q.wealth < 5) bad("財の吸い込み口", "財の少ない家に分限の出費が出た");
    if (q.alive) poor.push(q.wealth);
  }
  const med = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
  if (!(med(rich) < 45)) bad("財の吸い込み口", "財60の町人が10年で減らない（中央値 " + (med(rich) || 0).toFixed(1) + "）");
  if (shocks < 20) bad("財の吸い込み口", "財の多い家に大きな損が起きない（" + shocks + "）");
  balStat.sink = "財60→" + (med(rich) || 0).toFixed(1) + "（10年）・大きな損 " + shocks + " 回";
}
// 4) 時代の出来事：年・地域・身分で絞られていること
{
  const logs = [];
  const plan = [["chonin", "kamigata", 1735, { }], ["chonin", "edo", 1760, {}], ["chonin", "edo", 1820, {}], ["chonin", "kamigata", 1810, {}], ["bushi", "tohoku", 1610, {}], ["hyakusho", "saigoku", 1715, {}], ["chonin", "edo", 1690, {}]];
  for (let i = 0; i < 700; i++) {
    const [st, reg, y0, fl] = plan[i % plan.length];
    const s = freshAt(st, "m", y0 + (i % 20), 20, fl);
    s.region = reg; if (reg === "edo" || reg === "kamigata") s.flags.joka = 0;
    if (st === "chonin") { s.flags.hoko = 0; s.wealth = 40 + (i % 5) * 20; s.tier = H.tierById("chonin", "oodana", s.year); s.loans = 5; }
    if (st === "bushi") s.tier = H.tierById("bushi", "hanshi", s.year);
    if (st === "hyakusho") s.tier = H.tierById("hyakusho", "hon", s.year);
    runYears(s, 40, logs);
  }
  const rule = [
    [/御用金を差し出す|御用金が割り当て/, (l) => l.year >= 1680 && ["chonin", "hyakusho"].includes(l.st), "御用金"],
    [/棄捐令を出しました|無利子の年賦で返させる/, (l) => [1789, 1843].includes(l.year) && l.st === "chonin" && l.region === "edo", "棄捐令（札差）"],
    [/相対済し令/, (l) => [1661, 1685, 1702, 1719].includes(l.year), "相対済し令"],
    [/の大火で、/, (l) => [1682, 1772, 1788, 1806, 1829].includes(l.year), "大火"],
    [/あなたの店に押し寄せ|大塩の一党が船場|「世直し」を叫んで/, (l) => [1733, 1787, 1837, 1866].includes(l.year), "打ちこわし（狙われる側）"],
    [/主家は改易になりました/, (l) => l.st === "ronin", "主家の改易"],
    [/神尾春央さま/, (l) => l.year === 1744 && l.region === "saigoku" && l.st === "hyakusho", "年貢の増徴"],
    [/（お断り）/, (l) => l.st === "chonin", "大名貸のお断り"]
  ];
  const seenRule = {};
  for (const l of logs) for (const [re, okf, name] of rule) if (re.test(l.t)) { seenRule[name] = (seenRule[name] || 0) + 1; if (!okf(l)) bad("時代の出来事", name + "が年・地域・身分の外で起きた（" + l.year + "年・" + l.st + "・" + l.region + "）"); }
  for (const name of ["御用金", "棄捐令（札差）", "相対済し令", "大火", "打ちこわし（狙われる側）", "主家の改易"]) if (!seenRule[name]) bad("時代の出来事", name + "が一度も起きない");
  balStat.hist = JSON.stringify(seenRule);
}
console.log("釣り合い：しくじり " + balStat.career + "・重役の失脚（15年）" + balStat.fall + "・" + balStat.sink + "・時代の出来事 " + balStat.hist);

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
function ieRec(r, house, gen) { return { house: house.id, hn: house.name, gen, era: r.era, name: r.name, sex: r.sex, by: r.birthYear, dy: r.deathYear, ky: r.kyonen, label: r.finalLabel, cause: r.cause, ep: r.epithet, kids: r.lineKids }; }
ieStat.grand = 0; ieStat.grandLives = 0;
// 家系図の記録（docs/ie.md 9）：子と孫がそろっていること
function checkKids(r, s, ctx) {
  const k = r.lineKids;
  if (!Array.isArray(k) || k.length !== s.children.length) { bad("家系図の子", "子の数が合わない", ctx); return; }
  k.forEach((x, i) => {
    checkText(x.name, "家系図の子の名", ctx);
    if (x.by !== s.children[i].y || x.alive !== !!s.children[i].alive) bad("家系図の子", "生年・生死が合わない", ctx);
    if ((x.kids || []).length !== (s.children[i].kids || []).length) bad("家系図の孫", "孫の数が合わない", ctx);
    for (const g of x.kids || []) checkText(g.name, "家系図の孫の名", ctx);
    if (x.married) checkText(x.spouse, "家系図の子の連れ合い", ctx);
  });
}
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
  const liveN = s.children.filter(k => k.alive && k.y <= s.year).length + s.children.reduce((a, k) => a + (k.kids || []).filter(g => g.alive && g.y <= s.year).length, 0);
  if (E === H && liveN !== c.length) bad("跡取りの候補", "生きている子・孫と候補の数が合わない", ctx);
  for (const x of c) if (x.rel === "孫") { checkText(x.via, "孫の親の名", ctx); if (!(x.gi >= 0)) bad("跡取りの候補", "孫の番号がない", ctx); }
  if (!c.length) { ieStat.none++; return null; }
  const r = E.summary(s);
  if (E === H) checkKids(r, s, ctx);
  const gs = c.filter(x => x.gi != null);
  const k = gs.length && Math.random() < 0.45 ? gs[Math.floor(Math.random() * gs.length)] : c[Math.floor(Math.random() * c.length)];
  const h = E.makeHandoff(s, k.i, Ie);
  if (!h || h.v !== 1) { bad("受け渡し", "受け渡しデータが作れない", ctx); return null; }
  if (h.year !== s.year || h.from !== E.ERA_ID || h.to !== k.to || h.heir.age !== k.age || h.heir.birthYear !== s.year - k.age) bad("受け渡し", JSON.stringify({ y: h.year, from: h.from, to: h.to, age: h.heir.age }), ctx);
  const step = k.gi != null ? 2 : 1;
  if (h.house.gen !== (s.house ? s.house.gen : 1) + step || (s.house && h.house.id !== s.house.id)) bad("家の代", h.house.gen + "", ctx);
  if ((k.gi != null) !== !!h.heir.via) bad("孫の受け渡し", "孫なのに間の子がない（または逆）", ctx);
  if (h.heir.via) { ieStat.grand++; checkText(h.heir.via.name, "間の子の名", ctx); checkText(h.heir.rule, "孫が継ぐときの相続の文", ctx); if (h.heir.age !== s.year - s.children[k.ci].kids[k.gi].y) bad("孫の受け渡し", "年齢が合わない", ctx); }
  for (const t of [h.heir.nameText, h.parent.name, h.parent.cause, h.parent.epithet, h.house.name, h.heir.statusLabel]) checkText(t, "受け渡しの文", ctx);
  if (!isFinite(h.heir.wealth)) bad("受け渡しの財", String(h.heir.wealth), ctx);
  if (!s.house) Ie.addLineage(ieRec(r, h.house, 1));
  // 誰が継いだかを残し、孫なら間の子を「継がなかった代」として残す（docs/ie.md 8・9）
  if (h.heir.who && !Ie.setHeir(h.house.id, h.house.gen - step, h.heir.who)) bad("家系図", "跡取りの印が付けられない", ctx);
  if (h.heir.via) Ie.addLineage(E.viaLineage(h, E.ERA_ID));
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
  const prel = h.heir.via ? (h.parent.sex === "f" ? "祖母" : "祖父") : (h.parent.sex === "f" ? "母" : "父");
  if (!z.kin.some(k => k.rel === "父") || !z.kin.some(k => k.rel === "母") || !z.kin.find(k => k.rel === prel) || z.kin.find(k => k.rel === prel).alive) bad("跡取りの親族", z.kin.map(k => k.rel).join(","), ctx);
  if (h.heir.via) { const v = z.kin.find(k => k.rel === (h.heir.via.sex === "f" ? "母" : "父")); if (!v || v.alive !== !!h.heir.via.alive) bad("跡取りの親族", "間の子の生死が合わない", ctx); ieStat.grandLives++; if (!/孫|祖/.test(z.logs[0].t)) bad("孫の家督の文", z.logs[0].t.slice(0, 60), ctx); }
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
    if (h3) { if (h3.house.gen < 3 || h3.house.id !== h.house.id) bad("家の代", "孫の代が3代目以後にならない", g.ctx); if (ieLive(h3, g.ctx)) ieStat.gen3++; }
  }
}
// 家の綴り：代々が順にそろっていること
const hs = Ie.houses();
if (!hs.length) bad("家の綴り", "記録がない");
for (const x of hs.slice(0, 50)) {
  const l = Ie.houseLineage(x.id);
  l.forEach((r, k) => {
    if (r.gen !== k + 1) bad("家の綴り", x.id + "：第" + r.gen + "代の並び");
    for (const f of r.played === false ? ["name", "label", "hn"] : ["name", "label", "cause", "ep", "hn"]) checkText(r[f], "家の綴りの" + f);
    if (k < l.length - 1 && !r.heir) bad("家の綴り", "第" + r.gen + "代に跡取りの印がない");
    if (r.heir && r.kids && !(r.heir.gi == null ? r.kids[r.heir.ci] : (r.kids[r.heir.ci] && (r.kids[r.heir.ci].kids || [])[r.heir.gi]))) bad("家の綴り", "跡取りの印が子・孫を指していない（第" + r.gen + "代）");
    if (r.played === false && !(l[k + 1] && r.heir && r.heir.ci != null)) bad("家の綴り", "継がなかった代のあとに孫の代がない");
  });
}
if (ieStat.lives < 60) bad("家を継ぐ", "跡取りの一生が少なすぎる（" + ieStat.lives + "）");
if (ieStat.grandLives < 15) bad("孫が継ぐ", "孫として続きを生きた一生が少なすぎる（" + ieStat.grandLives + "）");
if (ieStat.moved) bad("家を継ぐ", "江戸の次の版はないのに、ほかの版へ移った");
// 室町の世から江戸の世へ：室町版の一生から受け渡しデータを作り（江戸版はまだ公開前なので、行き先と年を江戸に置きかえて）、江戸版で続きを生きる
const M = require(path.join(__dirname, ENG.muromachi));
const muroStat = { lives: 0, st: {} };
muroStat.via = 0; muroStat.viaReal = 0; muroStat.err = 0;
// 室町版が孫の跡取りをまだ出さないときは、子の受け渡しデータを孫のものに置きかえて試す（間の子 heir.via・代は親の代＋2）
function asGrandHandoff(h) {
  const x = JSON.parse(JSON.stringify(h));
  const pa = x.heir.age, ga = Math.max(0, pa - 22 - Math.floor(Math.random() * 8));
  x.heir.via = { name: x.heir.nameText, sex: x.heir.sex, alive: Math.random() < 0.4, by: x.heir.birthYear, dy: null, dieAge: null, cause: "", married: true, spouse: "", ci: 0, gi: 0, label: "家を継がなかった", kids: [] };
  if (!x.heir.via.alive) { x.heir.via.dieAge = Math.max(15, pa - 1); x.heir.via.dy = x.heir.birthYear + x.heir.via.dieAge; }
  x.heir.age = ga; x.heir.birthYear = x.year - ga; x.heir.nameText = "孫";
  x.house.gen += 1;
  x.kin = (x.kin || []).filter(k => !/^(父|母)$/.test(k.rel));
  return x;
}
for (let i = 0; i < 900 && (muroStat.lives < 80 || muroStat.via < 12); i++) {
  const st = M.BIRTH_KEYS[i % M.BIRTH_KEYS.length];
  const ctx = { st: "muromachi:" + st, year: 0 };
  let s, c, h, k;
  try {
    s = M.autoLife({ status: st, year: 1530 + Math.floor(Math.random() * 21) }); ctx.year = s.birthYear;
    c = M.heirCandidates(s, Ie);
    if (!c.length) continue;
    const gs = c.filter(x => x.gi != null);
    k = gs.length && Math.random() < 0.5 ? gs[Math.floor(Math.random() * gs.length)] : c[Math.floor(Math.random() * c.length)];
    h = M.makeHandoff(s, k.i, Ie);
  } catch (e) { muroStat.err++; continue; } // 室町版の中の例外は室町版の点検で扱う（江戸版では数えるだけ）
  if (!h) { bad("室町からの受け渡し", "受け渡しデータが作れない", ctx); continue; }
  if (h.year < 1603) { const y = 1603 + Math.floor(Math.random() * 20); h.heir.birthYear += y - h.year; h.year = y; }
  h.to = "edo";
  if (!h.heir.via && Math.random() < 0.3) h = asGrandHandoff(h); else if (h.heir.via) muroStat.viaReal++;
  const g = ieLive(h, { st: "室町→江戸:" + st + (h.heir.via ? "（孫）" : ""), year: h.heir.birthYear });
  if (g) { muroStat.lives++; if (h.heir.via) muroStat.via++; muroStat.st[g.s.birthStatus] = (muroStat.st[g.s.birthStatus] || 0) + 1; if (h.heir.via && g.s.ie.prel !== (h.parent.sex === "f" ? "祖母" : "祖父")) bad("室町からの孫", "祖父母の続柄にならない", g.ctx); }
}
if (muroStat.lives < 40) bad("室町からの跡取り", "江戸で続きを生きた跡取りが少なすぎる（" + muroStat.lives + "、室町版の例外 " + muroStat.err + "）");
if (muroStat.via < 8) bad("室町からの孫", "江戸で続きを生きた孫が少なすぎる（" + muroStat.via + "）");
console.log("室町→江戸の跡取り " + muroStat.lives + " 人（うち孫 " + muroStat.via + "、室町版が出した孫 " + muroStat.viaReal + "、室町版の例外 " + muroStat.err + "）（江戸での生まれ " + JSON.stringify(muroStat.st) + "）");
// ---------------- 手触り：賭けどころ・くぐり抜けたもの・時代の出来事・めあて・段の積もり・初回の守り ----------------
const feelStat = {};
{
  const F = H._feel;
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const pickOk = (c) => { const ok = c.options.map((o, j) => o.disabled ? -1 : j).filter(j => j >= 0); return ok[Math.floor(Math.random() * ok.length)]; };
  // 1) 賭けどころ：どの賭けも、その時代・身分・年齢・地域に合った人に出る。選択肢には賭けるもの（「賭け：」）か「賭けない」を書く。選べば、その場の結果か、何年か後の後日談が返ってくる
  const kid = (s, age, sex) => { const nm = H.makeName(s.st, sex, s.year - age, s.region, {}); s.children.push({ y: s.year - age, sex, alive: true, nm }); };
  const par = (s, age) => { const k = s.kin.find(k => k.rel === "父") || s.kin[0]; k.alive = true; k.age = age; k.cared = 0; k.ninjin = 0; };
  const CRAFT = {
    hoko: () => { const s = freshAt("hyakusho", "m", 1750, 35); kid(s, 10, "m"); return s; },
    ninjin: () => { const s = freshAt("chonin", "m", 1750, 35); par(s, 62); return s; },
    iseko: () => freshAt("chonin", "m", 1750, 30),
    yake: () => { const s = freshAt("chonin", "m", 1750, 30); s.region = "edo"; s.flags.joka = 0; s.flags.yakeY = 1749; return s; },
    kura: () => { const s = freshAt("hyakusho", "m", 1784, 40); s.region = "tohoku"; s.birthRegion = "tohoku"; s.tier = H.tierById("hyakusho", "shoya", 1740); s.wealth = 60; return s; },
    shinden: () => { const s = freshAt("hyakusho", "m", 1690, 30); s.region = "kanto"; s.birthRegion = "kanto"; s.ytags = new Set(); return s; },
    wata: () => { const s = freshAt("hyakusho", "m", 1750, 30); s.region = "kinai"; s.birthRegion = "kinai"; F.setLv(s, "hyakusho", 1); return s; },
    oie: () => { const s = freshAt("bushi", "m", 1700, 30); s.tier = H.tierById("bushi", "hanshi", 1670); s.region = "tohoku"; s.flags.joka = 1; F.setLv(s, "hanshi", 1); return s; },
    kaikaku: () => { const s = freshAt("bushi", "m", 1780, 40); s.tier = H.tierById("bushi", "hanshi", 1740); s.region = "tohoku"; s.flags.joka = 1; F.setLv(s, "hanshi", 2); return s; },
    yugaku: () => { const s = freshAt("bushi", "m", 1840, 45); kid(s, 16, "m"); return s; },
    kaicho: () => { const s = freshAt("hyakusho", "m", 1760, 40); s.st = "so"; s.flags.sect = "jodo"; s.region = "kanto"; F.setLv(s, "so_m", 2); return s; },
    shichi: () => { const s = freshAt("hyakusho", "m", 1750, 35); F.setLv(s, "hyakusho", 1); s.wealth = -3; return s; },
    oki: () => freshAt("gyomin", "m", 1750, 30),
    kashi: () => { const s = freshAt("chonin", "m", 1750, 35); s.wealth = 30; return s; },
    dozo: () => { const s = freshAt("chonin", "m", 1750, 35); s.region = "edo"; s.flags.joka = 0; s.wealth = 40; return s; },
    ukenin: () => freshAt("hyakusho", "m", 1750, 35),
    terako: () => { const s = freshAt("chonin", "m", 1750, 32); kid(s, 7, "m"); return s; },
    yomeiri: () => { const s = freshAt("chonin", "m", 1750, 45); kid(s, 17, "f"); return s; },
    tanomoshi: () => { const s = freshAt("chonin", "m", 1750, 30); s.wealth = 5; return s; },
    kabu: () => { const s = freshAt("chonin", "m", 1750, 35); s.tier = H.tierById("chonin", "oodana", 1715); s.wealth = 40; return s; }
  };
  const later = {};
  for (const id of F.KAKE()) {
    if (!CRAFT[id]) { bad("賭けどころ", id + " の点検の場がない"); continue; }
    const k = F.kakeById(id);
    let s0 = null; for (let t = 0; t < 40 && !s0; t++) { const s = CRAFT[id](); try { if (k.when(s)) s0 = s; } catch (e) { bad("賭けどころ", id + "：" + e.message); break; } }
    if (!s0) { bad("賭けどころ", id + " が、合うはずの人に出ない"); continue; }
    const b0 = k.build(clone(s0));
    for (let j = 0; j < b0.options.length; j++) {
      for (let t = 0; t < 12; t++) {
        const s = CRAFT[id](); if (!k.when(s)) continue;
        const b = Object.assign({ kind: "kake", evId: k.ev || "kk_" + id }, k.build(s));
        checkChoice(b, { st: s.st, year: s.year });
        if (!b.src && !["kashi"].includes(id) && !(id === "yomeiri")) bad("賭けどころ", id + " に出典がない");
        const o = b.options[j];
        if (!o || !/^賭け(：|ない)/.test(o.desc || "")) { bad("賭けどころ", b.title + "：" + (o && o.label) + " の説明に、賭けるものが書いていない"); break; }
        s.queue = [b];
        try { const lines = H.choose(s, j); (lines || []).forEach(t2 => checkText(t2, "賭けの結果（" + b.title + "）", { st: s.st, year: s.year })); } catch (e) { bad("例外", "賭け " + id + "：" + e.message); break; }
        const q0 = (s.kq || []).length; const logs = [];
        try { runYears(s, 12, logs); } catch (e) { bad("例外", "賭けの後日談 " + id + "：" + e.message); break; }
        logs.forEach(l => checkText(l.t, "後日談", { st: s.st, year: s.year }));
        if (q0 && (s.kq || []).filter(e => e.ev === b.evId).length < q0) later[b.evId + ":" + j] = (later[b.evId + ":" + j] || 0) + 1;
      }
    }
  }
  // 後日談が返ってくる賭け（KAKE_LATER のあるもの）は、少なくとも一度は返ってくる
  for (const lid of F.KAKE_LATER()) { const ev = lid.replace(/_(r|g|a|b|n)$/, ""); if (!Object.keys(later).some(x => x.startsWith(ev + ":"))) bad("賭けどころ", "後日談 " + lid + " が一度も返ってこない"); }
  feelStat.kake = F.KAKE().length + "種・後日談の返った選択肢 " + Object.keys(later).length;

  // 2) 一生の中で：成人後の選択が増えたこと、時代の出来事の絞り込み、汎用の出来事の重みが下がったこと
  let adultY = 0, adultC = 0, kakeN = 0, evN = 0, genN = 0; const eraSeen = {};
  const ERA_RULE = {
    e_hanami: (x) => x.region === "edo" && x.year >= 1721,
    e_asagao: (x) => x.city && ((x.year >= 1804 && x.year <= 1830) || (x.year >= 1848 && x.year <= 1860)),
    e_oyama: (x) => ["edo", "kanto"].includes(x.region) && x.year >= 1751 && x.sex === "m",
    e_sumo: (x) => x.city && x.year >= 1744 && x.sex === "m",
    e_kaicho: (x) => x.city && x.year >= 1650,
    e_kenmi: (x) => x.st === "hyakusho" && x.year >= 1610 && x.year <= 1840,
    e_sukego: (x) => x.year >= 1640 && ["tokai", "kanto", "tohoku", "kinai"].includes(x.region) && x.sex === "m",
    e_tomi: (x) => x.city && x.year >= 1700 && x.year <= 1841,
    e_kawaraban: (x) => x.city
  };
  for (let i = 0; i < 1600; i++) {
    const opt = i % 3 === 0 ? { status: "chonin", year: 1700 + (i % 140) } : i % 3 === 1 ? { status: "hyakusho" } : {};
    const s = H.newLife(Object.assign({ sex: i % 2 ? "f" : "m" }, opt)); s.noAlbum = true; let g = 0;
    while (s.alive && g++ < 3000) {
      const r = H.advance(s);
      if (r.choice) {
        if (s.age >= 15) adultC++;
        if (r.choice.kind === "kake") kakeN++;
        if (r.choice.kind === "event") { evN++; if (F.GENERIC_EV.includes(r.choice.evId)) genN++; }
        const rule = ERA_RULE[r.choice.evId];
        if (rule) { eraSeen[r.choice.evId] = (eraSeen[r.choice.evId] || 0) + 1; const x = { region: s.region, year: s.year, st: s.st, sex: s.sex, city: H.isCity(s) }; if (!rule(x)) bad("時代の出来事", r.choice.evId + " が年・地域・身分の外で出た（" + s.year + "年・" + s.st + "・" + s.region + "）"); }
        H.choose(s, pickOk(r.choice));
      } else if (s.age >= 16) adultY++;
      if (r.logs) for (const l of r.logs) if (l.k === "surv") checkText(l.t, "くぐり抜けた行", null);
    }
  }
  for (const id of F.ERA_SMALL) if (!eraSeen[id]) bad("時代の出来事", id + " が一度も出ない");
  if (genN / Math.max(1, evN) > 0.3) bad("汎用の出来事", "出来事のうち汎用の話が多すぎる（" + Math.round(genN / evN * 100) + "%。手触りの調整の前は50%）");
  const rate = adultC / Math.max(1, adultY);
  if (rate < 0.55 || rate > 0.9) bad("選択の数", "成人後の選択が1年あたり " + rate.toFixed(2) + "（想定0.55〜0.9）");
  feelStat.rate = rate.toFixed(2) + "/年（賭けどころ " + (kakeN / Math.max(1, adultY)).toFixed(2) + "）・汎用の出来事 " + Math.round(genN / Math.max(1, evN) * 100) + "%・時代の出来事 " + JSON.stringify(eraSeen);

  // 3) くぐり抜けたもの：名のある出来事のあとまで生きた人だけに記録され、短い一行が出て、過去帳（summary）に残る
  let survOk = 0, survDead = 0;
  for (let i = 0; i < 300; i++) {
    const s = freshAt("hyakusho", i % 2 ? "f" : "m", 1782, 30); s.region = "tohoku"; s.birthRegion = "tohoku";
    const logs = []; let moved = false;
    for (let y = 0; y < 8 && s.alive; y++) { runYears(s, 1, logs); if (s.region !== "tohoku") moved = true; }
    if (moved) continue; // 飢饉の国を離れた人は数えない
    const r = H.summary(s), has = (r.survived || []).some(x => x.n === "天明の大飢饉");
    if (s.alive || s.year >= 1788) { if (s.year > 1787 && !has && (s.alive || s.year > 1788)) bad("くぐり抜けたもの", "天明の大飢饉のあとまで生きたのに記録がない（" + s.year + "年）"); if (has) { survOk++; if (!logs.some(l => l.k === "surv" && /天明の大飢饉を、生き延びました/.test(l.t))) bad("くぐり抜けたもの", "生き延びた一行が出ない"); if (!r.eraGoals.includes("kikin")) bad("めあて", "大飢饉を生き延びたのに、めあてが済まない"); } }
    else if (s.year <= 1786) { survDead++; if (has) bad("くぐり抜けたもの", "飢饉のさなかに死んだのに、くぐり抜けたことになっている"); }
  }
  if (!survOk) bad("くぐり抜けたもの", "天明の大飢饉を生き延びた人がいない");
  for (let i = 0; i < 40; i++) { // 自分の家を焼いた火事
    const s = freshAt("chonin", "m", 1750, 30); s.region = "edo"; s.flags.joka = 0; s.flags.yakeY = 1749;
    const logs = []; runYears(s, 1, logs);
    if (s.alive && !(s.survived || []).some(x => x.k === "fire")) bad("くぐり抜けたもの", "焼け出された翌年に、火事の記録がない");
  }
  for (let i = 0; i < F.HIST_N(); i++) { const m = F.survMeta(i); if (m && (!m.n || /[（）]/.test(m.n.replace(/（コレラ）|（はしか）/, "")))) bad("くぐり抜けたもの", "名が崩れている：" + m.n); }
  feelStat.surv = "天明の大飢饉を生き延びた " + survOk + "・さなかに死んだ " + survDead;

  // 4) めあて：その時代のめあては4〜8個。綴りの記録の項目から判定できる。江戸は最後の版なので、次の時代はない
  const G = H.ERA_GOALS;
  if (G.length < 4 || G.length > 8) bad("めあて", "江戸の世のめあての数 " + G.length);
  if (new Set(G.map(g => g.id)).size !== G.length) bad("めあて", "id が重なっている");
  const eg = (r) => H.eraGoalsOf(r);
  if (!eg({ surv: ["天明の大飢饉"] }).includes("kikin") || !eg({ surv: ["明和の大火"] }).includes("taika") || !eg({ surv: ["安政江戸地震"] }).includes("jishin") || !eg({ surv: ["安政のコロリ（コレラ）"] }).includes("ekibyo") || !eg({ top: true }).includes("top") || !eg({ ky: 61 }).includes("kanreki") || !eg({ by: 1840, dy: 1869 }).includes("meiji")) bad("めあて", "判定が合わない");
  if (eg({ ky: 30, by: 1700, dy: 1729, surv: [] }).length) bad("めあて", "何もしていないのに済んでいる");
  if (Ie.nextEra(1800, H.ERA_ID) !== null) bad("次の時代", "江戸の次の時代が出る");
  if (Ie.houseGoals().length < 1) bad("めあて", "家のめあてがない");

  // 5) 段の積もり：立場のある人には、次の段までの積もり具合が短く出る（数でないときは要るもの）
  let shortN = 0;
  for (let i = 0; i < 400; i++) {
    const s = H.newLife({ status: H.BIRTH_KEYS[i % H.BIRTH_KEYS.length], sex: i % 2 ? "f" : "m" }); s.noAlbum = true; let g = 0;
    while (s.alive && s.age < 15 + (i % 40) && g++ < 2000) { const r = H.advance(s); if (r.choice) H.choose(s, pickOk(r.choice)); }
    if (!s.alive || s.queue.length) continue;
    const ri = H.riseInfo(s); if (!ri) continue;
    if (typeof ri.short !== "string") bad("段の積もり", "short がない：" + ri.name);
    else if (ri.next && !ri.short) bad("段の積もり", "次の段があるのに、積もり具合が出ない：" + ri.name + "→" + ri.next);
    else if (ri.short.length > 18) bad("段の積もり", "長すぎる：" + ri.short);
    else if (ri.short) shortN++;
  }
  feelStat.short = shortN;

  // 6) 初めての一生の守り：guardChild のときだけ、数え十五までは死なない。指定がなければ、今までどおり
  let gDeadEarly = 0, gDeadLater = 0, gN = 0, plain = 0;
  for (let i = 0; i < 2500; i++) {
    const s = H.newLife({ guardChild: true }); s.noAlbum = true; let g = 0;
    if (!s.logs.some(l => l.t === H.GUARD_TEXT)) bad("初回の守り", "生まれの記録に、守りの一行がない");
    while (s.alive && s.age < 40 && g++ < 2000) { const r = H.advance(s); if (r.choice) H.choose(s, pickOk(r.choice)); }
    gN++; if (!s.alive && s.age <= H.GUARD_AGE) gDeadEarly++; if (!s.alive && s.age > H.GUARD_AGE) gDeadLater++;
    const p = H.newLife({}); if (p.guardChild || p.logs.some(l => l.t === H.GUARD_TEXT)) plain++;
  }
  if (gDeadEarly) bad("初回の守り", "守りがあるのに数え十五までに死んだ（" + gDeadEarly + "人）");
  if (!gDeadLater) bad("初回の守り", "数え十五を過ぎても誰も死なない");
  if (plain) bad("初回の守り", "指定がないのに守りがついた");
  feelStat.guard = "守りあり " + gN + "人：数え十五までの死 " + gDeadEarly + "・その後の死（数え40まで）" + gDeadLater;
}
console.log("手触り：賭けどころ " + feelStat.kake + "　成人後の選択 " + feelStat.rate + "　" + feelStat.surv + "　段の積もり " + feelStat.short + " 人　" + feelStat.guard);

if (ieStat.gen3 < 5) bad("家を継ぐ", "孫の代まで続いた家が少なすぎる（" + ieStat.gen3 + "）");
for (const t of ["人生の分岐点", "人生の分岐点 ― 武家の子", "家督のあとで ― 家業と、ほかの道", "人生の分岐点 ― 別の道"]) if (!TITLES.get(t)) bad("道の分岐", "「" + t + "」が一度も出ない");
console.log("一人前の道（生まれ/男女：家業のほかの道の数の最小・出うる道）" + Object.entries(career).map(([k, v]) => k + ":" + v.min + "・" + v.ids.size).join(" ") + "　家督のあとの分岐 " + (TITLES.get("家督のあとで ― 家業と、ほかの道") || 0) + " 回・途中の転職 " + (TITLES.get("人生の分岐点 ― 別の道") || 0) + " 回");
console.log("家を継ぐ：跡取りの一生 " + ieStat.lives + " 回（孫として " + ieStat.grandLives + "・同じ版 " + ieStat.here + "・次の版 " + ieStat.moved + "・孫の代 " + ieStat.gen3 + "・家が絶えた " + ieStat.none + "）行き先 " + JSON.stringify(ieStat.to) + "　家の綴り " + Ie.loadLineage().length + " 件（" + ((Date.now() - t1) / 1000).toFixed(1) + "秒）");

console.log("人生 " + (BIRTHS.length * N_EACH + N_RANDOM) + " 回（" + ((Date.now() - t0) / 1000).toFixed(1) + "秒）　平均寿命 " + mean.toFixed(1) + "歳　5歳未満 " + (under5 * 100).toFixed(0) + "%　恵まれた生まれ +70:" + (up * 100).toFixed(1) + "% 0:" + (base * 100).toFixed(1) + "% -60:" + (down * 100).toFixed(1) + "%");
if (problems.length) {
  console.log("問題 " + problems.length + " 件");
  for (const p of problems) console.log("・[" + p.kind + "] " + p.msg + (p.ctx ? "　（" + p.ctx.st + "、" + p.ctx.year + "年生まれ）" : ""));
  process.exit(1);
}
console.log("問題なし");
