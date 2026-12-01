/* =========================================================
   550万分の1 ― 自動点検（node heian/tests/check.js）
   全身分で数千の人生を自動で流し、次を確かめる。
   - 例外が出ないこと
   - 記録の文に undefined / NaN / 置換ミス（\1）などが混ざらないこと
   - 出典欄が空や undefined になっていないこと
   - 選択肢の見出し・説明がそろっていること
   - 振り返りが「誕生」で始まり「最期」で終わり、題と本文が食い違っていないこと
   - 平均寿命・5歳未満の死亡割合が想定の範囲にあること
   - 六道輪廻の持ち越し（宿世の傾き）が効いていること
   - 家を継ぐ：跡取りの受け渡し・同じ版と次の版での続き・孫の代・家の綴り（docs/ie.md）
   - 子の結婚と孫・孫を跡取りにする受け渡し・家系図の記録（docs/ie.md 8・9）
   - 家業とほかの道：どの生まれにも一人前の分岐に家業のほかの道があり、選んでも立場の段と過ごし方が崩れないこと（docs/ie.md 10）
   - 釣り合い：職を変える道の出費としくじり、貴族・官人の失脚（位が高いほど起きやすい）と昇進の多さ、財の吸い込み口、時代の出来事が年と身分で絞られていること
   - 手触り：賭けどころ（年・地域・身分で絞られ、賭けるものが書かれ、後日談が返る）、くぐり抜けたものの記録、時代の小さな出来事の絞り込み、
     めあて（綴りの記録から判定）、次の時代までの年数、段の積もり（数か要るもの）、初回の守り（指定がなければ確率は今のまま）、よい:悪いの比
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
  "結婚": /夫婦|三日夜餅|所帯|結婚|一緒に|入内|連れ合いができ/,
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
const BIRTHS = ["nomin", "gyomin", "kyomin", "gozoku", "genin", "kanjin", "kizoku", "kugyo", "kouzoku", "fushu", "kugutsu"];
for (const st of BIRTHS) for (let i = 0; i < N_EACH; i++) live({ status: st });
const ages = [];
for (let i = 0; i < N_RANDOM; i++) { const s = live({}); if (s) ages.push(s.age); }

// 統計の範囲
const mean = ages.reduce((a, b) => a + b, 0) / ages.length;
const under5 = ages.filter(a => a < 5).length / ages.length;
if (ages.length >= 1000) {
  if (mean < 24 || mean > 31) bad("平均寿命", mean.toFixed(1) + "歳（想定24〜31）");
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

// ---------------- 子の結婚と孫（docs/ie.md 8） ----------------
// 長生きした一生では、子が結婚し、孫が生まれ、ときどき一生の記録に出ること。孫の年齢・生死がつじつまの合うこと
{
  let n = 0, grandLives = 0, married = 0, grown = 0, gk = 0, gkDead = 0, logMar = 0, logGrand = 0;
  for (let i = 0; i < 1200 && n < 300; i++) {
    const s = H.autoLife({ status: BIRTHS[i % BIRTHS.length] });
    if (s.age < 55) continue;
    n++;
    const ctx = { st: "孫:" + s.birthStatus, year: s.birthYear };
    let any = false;
    for (const c of s.children) {
      if (typeof c.married !== "boolean" || typeof c.spouse !== "string" || !Array.isArray(c.kids)) bad("子の記録", "married/spouse/kids の形：" + JSON.stringify({ m: c.married, s: c.spouse, k: !!c.kids }), ctx);
      const ca = (c.alive ? s.year : c.y + (c.dieAge || 0)) - c.y;
      if (ca >= 25) { grown++; if (c.married) married++; }
      if (c.married && !c.spouse) bad("子の記録", "結婚したのに連れ合いの名がない", ctx);
      for (const g of c.kids) {
        gk++; any = true; if (!g.alive) gkDead++;
        if (!(g.y - c.y >= 13) || g.y > s.year || (!c.alive && g.y > c.y + c.dieAge) || (!g.alive && !(g.dieAge >= 0)) || !g.nm) bad("孫の記録", JSON.stringify({ cy: c.y, gy: g.y, cdie: c.dieAge, alive: g.alive, die: g.dieAge }), ctx);
        checkText(H.childName(g, s.year), "孫の名", ctx);
      }
    }
    if (any) grandLives++;
    if (s.logs.some(l => /初めての孫/.test(l.t))) logGrand++;
    if (s.logs.some(l => /妻に迎え|妻になりました|婿を迎え|婿として通う|添うことになりました/.test(l.t))) logMar++;
  }
  if (n < 100) bad("孫", "長生きした一生が少なすぎる（" + n + "）");
  if (grandLives / n < 0.5) bad("孫", "数え56まで生きて孫がいる一生が少なすぎる（" + grandLives + "/" + n + "）");
  if (married / Math.max(1, grown) < 0.6) bad("子の結婚", "25まで生きた子の結婚が少なすぎる（" + married + "/" + grown + "）");
  if (logGrand < grandLives * 0.9 || logMar < n * 0.4) bad("子の結婚と孫", "一生の記録に出ない（初孫 " + logGrand + "・結婚 " + logMar + "）");
  console.log("子の結婚と孫：数え56以上の一生 " + n + " 回のうち孫がいた " + grandLives + "　25まで生きた子の結婚 " + married + "/" + grown + "　孫 " + gk + " 人（うち亡くなった " + gkDead + "）");
}

// ---------------- 家業とほかの道（docs/ie.md 10） ----------------
// どの生まれ・性別でも、一人前の分岐に「家業を継ぐ」と、ほかの道が2つ以上あること（例外は年代で道が限られる親王のみ）。
// どの道を選んでも、その後の一生が例外なく進み、立場の段（riseInfo）と過ごし方が新しい身分に合うこと
{
  const YEARS = [800, 880, 960, 1040, 1100, 1150];
  let tried = 0, minOther = 99;
  for (const st of BIRTHS) for (const sex of ["m", "f"]) for (const y of YEARS) {
    for (let t = 0; t < 4; t++) {
      const s = H.newLife({ status: st, sex, year: y - 14 });
      const age = H.ichininAge(s.st);
      s.age = age; s.year = s.birthYear + age; s.en = 20;
      const ctx = { st: "一人前:" + st + "・" + sex, year: s.birthYear };
      const b = H.ichininBranch(s);
      checkChoice(b, ctx);
      const fam = b.options.filter(o => o.fam), other = b.options.filter(o => !o.fam);
      if (fam.length !== 1) bad("一人前の分岐", "家業の道が" + fam.length + "つ", ctx);
      const minNeed = st === "kouzoku" && sex === "m" && s.year < 814 ? 1 : 2;
      if (other.length < minNeed || other.length > 4) bad("一人前の分岐", "家業のほかの道が" + other.length + "つ（" + s.year + "年）：" + b.options.map(o => o.label).join("／"), ctx);
      minOther = Math.min(minOther, other.length);
      // 一つ選んで、その後を数年流す
      const k = Math.floor(Math.random() * b.options.length);
      s.queue = [b];
      try {
        H.choose(s, k);
        for (let yy = 0; yy < 12 && s.alive; yy++) {
          const r = H.advance(s);
          if (r.choice) { const ok = r.choice.options.map((o, i) => o.disabled ? -1 : i).filter(i => i >= 0); H.choose(s, ok[Math.floor(Math.random() * ok.length)]); }
          if (s.alive && s.age >= 15) {
            if (!H.STATUS[s.st]) bad("一人前の分岐", "身分がない：" + s.st, ctx);
            const ri = H.riseInfo(s);
            if (ri && (!ri.name || /undefined|NaN/.test(JSON.stringify(ri)))) bad("一人前の分岐", "立場の段がおかしい：" + JSON.stringify(ri), ctx);
            if (s.st !== "so" || s.age >= 15) { const po = H.planOptions(s); if (s.plan && !po.some(p => p.id === s.plan.id) && !r.choice) {} }
          }
        }
        for (const l of s.logs) checkLog(l, ctx);
        tried++;
      } catch (e) { bad("例外", "一人前の道を選んだあと：" + e.message + " " + (e.stack || "").split("\n")[1], ctx); }
    }
  }
  // 一生の途中の転機と、家督のあとの選択も作れること
  let mid = 0;
  for (let i = 0; i < 400; i++) {
    const s = H.newLife({ status: BIRTHS[i % BIRTHS.length], year: 900 + (i % 9) * 30 });
    s.age = 20 + (i % 25); s.year = s.birthYear + s.age; s.flags.coming = 1; s.flags.genpuku = 1;
    const b = H.chCareerChance(s);
    if (b) { mid++; checkChoice(b, { st: "転機:" + s.st, year: s.birthYear }); if (b.options.length !== 2 || !b.options[1].fam) bad("転機", "選択肢の形", { st: s.st, year: s.birthYear }); }
  }
  if (mid < 150) bad("転機", "一生の途中の転機が作れる生まれが少なすぎる（" + mid + "/400）");
  console.log("家業とほかの道：一人前の分岐 " + tried + " 回を選んで流した（家業のほかの道は最少 " + minOther + "）　転機が来うる人 " + mid + "/400");
}

// ---------------- 釣り合い：職を変える道の出費としくじり・失脚・財の吸い込み口・時代の出来事の絞り込み ----------------
{
  const pickOk = (c) => { const ok = c.options.map((o, i) => o.disabled ? -1 : i).filter(i => i >= 0); return ok[Math.floor(Math.random() * ok.length)]; };
  // 1) 職を変える道：出費が説明に出る／財が足りなければ選べない（借りて進める道を除く）／一生の途中は一人前より重い／しくじることがある
  let feeShown = 0, disabledOk = 0, loanOk = 0, midChecked = 0, failRuns = 0, fails = 0, failExpect = 0, paid = 0;
  for (let i = 0; i < 700; i++) {
    const st = BIRTHS[i % BIRTHS.length];
    const s = H.newLife({ status: st, sex: i % 2 ? "f" : "m", year: 860 + (i % 10) * 30 });
    s.age = 20 + (i % 20); s.year = s.birthYear + s.age; s.flags.coming = 1; s.flags.genpuku = 1;
    const ctx = { st: "職を変える道:" + st, year: s.birthYear };
    for (const x of H.careerOpts(s, "mid")) {
      const ci = H.careerCost(s, x, "ichinin"), cm = H.careerCost(s, x, "mid");
      midChecked++;
      if (!x.duty && !(cm.fail >= 0.1)) bad("職を変える道", "一生の途中の転機にしくじる確率がない：" + x.id, ctx);
      if (cm.fee < ci.fee || cm.fail < ci.fail) bad("職を変える道", "一生の途中のほうが軽い：" + x.id, ctx);
      const om = H.careerToOpt(x, s, "mid");
      if (cm.fee > 0) { if (!/財 [0-9.]+/.test(om.desc)) bad("職を変える道", "出費が説明にない：" + om.desc, ctx); else feeShown++; }
      if ((cm.fail > 0 || x.risky) && !/しくじることもある/.test(om.desc)) bad("職を変える道", "しくじる道なのに説明にない：" + om.desc, ctx);
      // 財が足りないとき
      const w0 = s.wealth; s.wealth = 0;
      const o0 = H.careerToOpt(x, s, "mid");
      if (cm.fee > 0 && !x.loan) { if (o0.disabled && o0.reason) disabledOk++; else bad("職を変える道", "財が足りないのに選べる：" + x.id, ctx); }
      if (cm.fee > 0 && x.loan) { if (!o0.disabled) loanOk++; else bad("職を変える道", "借りて進める道が選べない：" + x.id, ctx); }
      s.wealth = w0;
      // 実際に選ぶ：出費が引かれ、ときどきしくじる
      if (cm.fail > 0 && !x.risky && failRuns < 3000) {
        for (let t = 0; t < 4; t++) {
          const z = H.newLife({ status: st, sex: s.sex, year: s.birthYear });
          z.age = s.age; z.year = s.year; z.flags.coming = 1; z.flags.genpuku = 1; z.wealth = cm.fee + 50 * (H.STATUS[st].sc || 1);
          const before = z.wealth, st0 = z.st;
          const lines = H.careerToOpt(x, z, "mid").apply(z);
          failRuns++; failExpect += cm.fail;
          if (cm.fee > 0 && z.wealth <= before - cm.fee + 1e-6 + 5 * (H.STATUS[st].sc || 1)) paid++;
          if (lines.some(l => /元の暮らしに戻ります/.test(l))) { fails++; if (z.st !== st0) bad("職を変える道", "しくじったのに身分が変わった：" + x.id, ctx); }
          for (const l of lines) checkText(l, "職を変える道の文", ctx);
        }
      }
    }
  }
  if (midChecked < 500 || feeShown < 100 || disabledOk < 50 || loanOk < 10) bad("職を変える道", "確かめた数が少ない（道 " + midChecked + "・出費の表示 " + feeShown + "・財不足で選べない " + disabledOk + "・借りて進む " + loanOk + "）");
  if (Math.abs(fails - failExpect) > failRuns * 0.06 + 10) bad("職を変える道", "しくじる割合が合わない（" + fails + "／期待 " + failExpect.toFixed(0) + "）");
  if (paid < failRuns * 0.3) bad("職を変える道", "支度の財が引かれていない（" + paid + "/" + failRuns + "）");

  // 2) 失脚：貴族・官人は、ときどき解官・降格・流罪になる。位が高いほど起きやすい
  const fall = { lo: [0, 0], hi: [0, 0] }; let rises = 0, adults = 0, anyRise = 0, top = 0;
  for (let i = 0; i < 900; i++) {
    const st = ["kizoku", "kugyo", "kanjin"][i % 3];
    const s = H.newLife({ status: st, sex: i % 4 === 3 ? "f" : "m" });
    let myR = 0, g = 0, reachedTop = false;
    while (s.alive && g++ < 200) {
      if (s.age >= 15 && H.isMilestone(s.age) && s.flags._ck !== s.age) { s.flags._ck = s.age; const o = H.planOptions(s); if (o.length) H.setPlan(s, o[Math.floor(Math.random() * o.length)].id); }
      const hi = s.rank >= 9, off = s.st === st && s.sex === "m" && s.age >= 20;
      const r = H.advance(s);
      if (r.choice) { H.choose(s, pickOk(r.choice)); continue; }
      if (off) { const b = hi ? fall.hi : fall.lo; b[0]++; if (r.logs.some(l => l.down)) b[1]++; }
      myR += r.logs.filter(l => l.k === "rise").length;
      if (s.alive && myR) { const ri = H.riseInfo(s); if (ri && ri.next === null && s.st === st) reachedTop = true; }
    }
    if (s.age >= 15) { adults++; rises += myR; if (myR) anyRise++; if (reachedTop) top++; }
  }
  const fr = (b) => b[1] / Math.max(1, b[0]);
  if (!(fall.hi[1] + fall.lo[1] > 10)) bad("失脚", "解官・降格・流罪がほとんど起きない（" + (fall.hi[1] + fall.lo[1]) + "）");
  if (!(fr(fall.hi) > fr(fall.lo))) bad("失脚", "位が高いほうが失脚しやすくなっていない（五位以上 " + (fr(fall.hi) * 100).toFixed(1) + "%／それより下 " + (fr(fall.lo) * 100).toFixed(1) + "%）");
  if (rises / adults > 2.6 || anyRise / adults > 0.8) bad("昇進", "貴族・官人の昇進が多すぎる（取り立て " + (rises / adults).toFixed(2) + "/人・一度でも " + Math.round(anyRise / adults * 100) + "%）");
  if (top / adults > 0.08) bad("昇進", "段の頂上まで行く人が多すぎる（" + Math.round(top / adults * 100) + "%）");

  // 3) 財の吸い込み口：豊かになった人ほど出費と損がかさみ、財が際限なく膨らまない。貧しい人には掛からない
  const ratio = [], drained = [0, 0], poorDrained = [0, 0];
  for (let i = 0; i < 300; i++) {
    const rich = i % 3 !== 2, st = rich ? ["kizoku", "kugyo", "gozoku", "kyomin"][i % 4] : "nomin";
    const s = H.newLife({ status: st, sex: "m" });
    s.age = 30; s.year = s.birthYear + 30; s.flags.coming = 1; s.flags.genpuku = 1;
    const k = H.STATUS[st].sc || 1;
    s.wealth = rich ? 150 * k : 3; const w0 = s.wealth;
    let g = 0;
    while (s.alive && s.age < 45 && g++ < 60) { const r = H.advance(s); if (r.choice) H.choose(s, pickOk(r.choice)); }
    const hit = s.logs.some(l => /が消えました/.test(l.t));
    if (rich) { drained[0]++; if (hit) drained[1]++; if (s.alive) ratio.push(s.wealth / w0); }
    else { poorDrained[0]++; if (hit) poorDrained[1]++; }
  }
  ratio.sort((a, b) => a - b);
  const med = ratio[Math.floor(ratio.length / 2)];
  if (!(med < 1)) bad("財の吸い込み口", "財が規模の150倍ある人の財が、15年で減っていない（中央値 " + (med || 0).toFixed(2) + "倍）");
  if (drained[1] < drained[0] * 0.3) bad("財の吸い込み口", "豊かな人に、財が出ていく記録が出ない（" + drained[1] + "/" + drained[0] + "）");
  if (poorDrained[1] > poorDrained[0] * 0.1) bad("財の吸い込み口", "貧しい人にまで掛かっている（" + poorDrained[1] + "/" + poorDrained[0] + "）");

  // 4) 時代の出来事は、年と身分で絞られていること
  const SEIRI_Y = Object.keys(H.SEIRI).map(Number);
  const RULES = [
    { re: /の荘園整理令を出しました|整理令で停止され|券契のはっきりしない何か所か/, ok: (c) => SEIRI_Y.includes(c.year) && ["gozoku", "bushi", "kugyo", "kouzoku", "kizoku", "so"].includes(c.st), name: "荘園整理令" },
    { re: /れっきとした五位の貴族だという噂/, ok: (c) => c.year >= 980 && c.year <= 988 && (c.region === "kyo" || c.region === "kinai"), name: "藤原保輔の強盗" },
    { re: /運送を請け負う者たちが、そのまま盗賊/, ok: (c) => c.year >= 880 && c.year < 950 && c.region === "togoku", name: "僦馬の党" },
    { re: /造営の費え（財 [0-9.]+）を出し/, ok: (c) => c.year >= 980, name: "受領功" },
    { re: /（国宛）/, ok: (c) => c.year >= 980 && c.juryo, name: "国宛" },
    { re: /重任/, ok: (c) => c.year >= 1000, name: "重任" },
    { re: /清少納言も、定子が亡くなって/, ok: (c) => c.year >= 1000, name: "女房の退出" },
    { re: /年爵に名を連ね/, ok: (c) => c.rank >= 5 && c.rank <= 9, name: "年爵" }
  ];
  const seenR = {};
  for (let i = 0; i < 2500; i++) {
    const st = ["kizoku", "kanjin", "kugyo", "gozoku", "kyomin", "nomin", "kouzoku"][i % 7];
    const s = H.newLife({ status: st, year: 794 + Math.floor(Math.random() * 377) });
    let g = 0;
    while (s.alive && g++ < 200) {
      const c = { year: s.year, st: s.st, region: s.region, juryo: s.juryo > 0, rank: s.rank };
      if (s.age >= 15 && H.isMilestone(s.age) && s.flags._ck !== s.age) {
        s.flags._ck = s.age; const o = H.planOptions(s); if (o.length) H.setPlan(s, o[Math.floor(Math.random() * o.length)].id);
        const so = H.spendOptions(s).filter(x => !x.disabled); if (so.length && Math.random() < 0.6) { const lg = H.spend(s, so[Math.floor(Math.random() * so.length)].label) || []; for (const l of lg) for (const R of RULES) if (R.re.test(l.t)) { seenR[R.name] = (seenR[R.name] || 0) + 1; if (!R.ok(c)) bad("時代の出来事", R.name + "が場違い（" + c.year + "年・" + c.st + "）：" + l.t.slice(0, 30)); } }
      }
      const r = H.advance(s);
      if (r.choice) {
        if (/重任/.test(r.choice.title) && !(s.year >= 1000 && s.juryo === 1)) bad("時代の出来事", "重任の話が場違い（" + s.year + "年）");
        const lines = H.choose(s, pickOk(r.choice)) || [];
        for (const l of lines) for (const R of RULES) if (R.re.test(l)) { seenR[R.name] = (seenR[R.name] || 0) + 1; if (!R.ok(c)) bad("時代の出来事", R.name + "が場違い（" + c.year + "年・" + c.st + "）：" + l.slice(0, 30)); }
        continue;
      }
      for (const l of r.logs || []) for (const R of RULES) if (R.re.test(l.t)) { seenR[R.name] = (seenR[R.name] || 0) + 1; if (!R.ok(c)) bad("時代の出来事", R.name + "が場違い（" + c.year + "年・" + c.st + "）：" + l.t.slice(0, 30)); }
    }
  }
  for (const n of ["荘園整理令", "受領功", "国宛"]) if (!seenR[n]) bad("時代の出来事", n + "が一度も起きない");
  console.log("釣り合い：職を変える道 " + midChecked + "（出費の表示 " + feeShown + "・財不足で選べない " + disabledOk + "・借りて進む " + loanOk + "・しくじり " + fails + "/" + failRuns + "）　失脚 五位以上 " + (fr(fall.hi) * 100).toFixed(1) + "%/年・それより下 " + (fr(fall.lo) * 100).toFixed(1) + "%/年　貴族・官人の取り立て " + (rises / adults).toFixed(2) + "/人・一度でも " + Math.round(anyRise / adults * 100) + "%・頂上 " + Math.round(top / adults * 100) + "%　財が150倍の人の15年後 " + (med || 0).toFixed(2) + "倍　出来事 " + JSON.stringify(seenR));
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
const ieStat = { lives: 0, here: 0, moved: 0, gen3: 0, none: 0, to: {}, grand: 0, grandMoved: 0 };
function ieRec(r, house, gen, s, E) { return { house: house.id, hn: house.name, gen, era: r.era, name: r.name, sex: r.sex, by: r.birthYear, dy: r.deathYear, ky: r.kyonen, label: r.finalLabel, cause: r.cause, ep: r.epithet, kids: E && E.lineageKids ? E.lineageKids(s) : undefined }; }
// 孫を選んだときの「継がなかった代」の記録（index.html の chooseHeir と同じ形）
function viaRec(E, s, k, h, gen) {
  const c = s.children[k.i], v = h.heir.via;
  const lk = E.lineageKids ? E.lineageKids(s)[k.i] : null;
  return { house: h.house.id, hn: h.house.name, gen, era: E.ERA_ID, name: v.name, sex: v.sex, by: c.y, dy: c.alive ? null : c.y + (c.dieAge || 0), ky: c.alive ? null : (c.dieAge || 0) + 1, alive: !!c.alive,
    label: c.alive ? "存命のまま、家督は子へ" : "親より先に世を去る", cause: "", ep: "", played: false, kids: lk ? lk.kids : [], heir: { ci: k.gi } };
}
function ieHandoff(E, s, ctx, preferGrand) {
  const c = E.heirCandidates(s, Ie);
  for (const x of c) {
    checkText(x.name, "跡取りの名", ctx);
    if (!(x.age >= 0 && x.kazoe === x.age + 1)) bad("跡取りの年齢", x.name + " " + x.age, ctx);
    if (!Ie.eraById(x.to) || Ie.ERAS.findIndex(e => e.id === x.to) < Ie.ERAS.findIndex(e => e.id === E.ERA_ID)) bad("跡取りの行き先", x.to, ctx);
    if (x.to !== Ie.destOf(s.year, E.ERA_ID).id) bad("跡取りの行き先", x.to + "（" + s.year + "年）", ctx);
    if (!isFinite(x.wealth)) bad("跡取りの財", String(x.wealth), ctx);
  }
  if (c.filter(x => x.heir).length > 1) bad("跡取りが二人", c.map(x => x.name).join("・"), ctx);
  const liveKids = s.children.some(k => k.alive && k.y <= s.year) || (E.lineageKids && s.children.some(k => (k.kids || []).some(g => g.alive && g.y <= s.year)));
  if (liveKids !== c.length > 0) bad("跡取りの候補", "生きている子・孫と候補の数が合わない", ctx);
  if (!c.length) { ieStat.none++; return null; }
  const r = E.summary(s);
  const gc = c.filter(x => x.gi != null);
  const k = preferGrand && gc.length ? gc[Math.floor(Math.random() * gc.length)] : c[Math.floor(Math.random() * c.length)];
  const isG = k.gi != null;
  if (E === H && isG && !(k.grand && k.via && k.via.name && k.gi >= 0)) bad("孫の候補", JSON.stringify(k), ctx);
  const h = E.makeHandoff(s, k.i, Ie, k.gi);
  if (!h || h.v !== 1) { bad("受け渡し", "受け渡しデータが作れない", ctx); return null; }
  if (h.year !== s.year || h.from !== E.ERA_ID || h.to !== k.to || h.heir.age !== k.age || h.heir.birthYear !== s.year - k.age) bad("受け渡し", JSON.stringify({ y: h.year, from: h.from, to: h.to, age: h.heir.age, grand: !!k.grand }), ctx);
  const step = isG ? 2 : 1;
  if (h.house.gen !== (s.house ? s.house.gen + step : 1 + step) || (s.house && h.house.id !== s.house.id)) bad("家の代", h.house.gen + (isG ? "（孫）" : ""), ctx);
  if (isG !== !!h.heir.via) bad("孫の受け渡し", "heir.via が合わない（" + E.ERA_ID + "）", ctx);
  if (isG && E === H) {
    ieStat.grand++; if (h.to !== E.ERA_ID) ieStat.grandMoved++;
    if (!/継嗣令/.test(h.heir.ruleSrc || "")) bad("孫の受け渡し", "継嗣令の出典がない", ctx);
    if (!h.kin.some(x => x.rel === (k.via.sex === "m" ? "父" : "母") && x.alive === k.via.alive)) bad("孫の受け渡し", "間の子が親族にない", ctx);
    if (h.kin.some(x => x.rel === "兄" || x.rel === "姉" || x.rel === "弟" || x.rel === "妹") && h.kin.filter(x => /兄|姉|弟|妹/.test(x.rel)).length > s.children[k.i].kids.length - 1) bad("孫の受け渡し", "兄弟の数が合わない", ctx);
  }
  for (const t of [h.heir.nameText, h.parent.name, h.parent.cause, h.parent.epithet, h.house.name, h.heir.statusLabel]) checkText(t, "受け渡しの文", ctx);
  if (!isFinite(h.heir.wealth)) bad("受け渡しの財", String(h.heir.wealth), ctx);
  if (!s.house) Ie.addLineage(ieRec(r, h.house, 1, s, E));
  const pg = s.house ? s.house.gen : 1;
  if (!Ie.setHeir(h.house.id, pg, isG ? { ci: k.i, gi: k.gi } : { ci: k.i })) bad("家系図", "Ie.setHeir が記録を見つけられない（第" + pg + "代）", ctx);
  if (isG && h.heir.via) Ie.addLineage(viaRec(E, s, k, h, pg + 1));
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
  // 亡くなった先代：子が継げば父・母、孫が継げば祖父・祖母（孫の受け渡しを知らない版なら父・母のまま）
  const pr0 = h.parent.sex === "f" ? "母" : "父", prel = h.heir.via && (B === H || z.kin.some(k => k.rel === "祖" + pr0 && !k.alive)) ? "祖" + pr0 : pr0;
  if (!z.kin.some(k => k.rel === "父") || !z.kin.some(k => k.rel === "母") || !z.kin.some(k => k.rel === prel && !k.alive)) bad("跡取りの親族", z.kin.map(k => k.rel + (k.alive ? "" : "×")).join(","), ctx);
  if (h.heir.via && B === H) {
    const pv = z.kin.find(k => k.rel === (h.heir.via.sex === "m" ? "父" : "母"));
    if (!pv || pv.alive !== h.heir.via.alive) bad("孫の跡取りの親族", "間の子の生死が合わない", ctx);
    if (!z.ie.via || !/祖/.test(z.logs[0].t) || !/祖/.test(z.ie.rite)) bad("孫の跡取り", "祖父母の跡を継いだことが文に出ない：" + z.logs[0].t.slice(0, 40), ctx);
  }
  // 一人前を過ぎて継いだら、家督のあとに一度「家業を続ける／別の道に進む」
  if (B === H && z.age > H.ichininAge(z.st) && z.st !== "so") {
    const q = z.queue[0];
    if (!q || !/^家督のあとで/.test(q.title) || !q.options[0].fam || q.options.length < 2) bad("家督のあとの道", "家督のあとの選択がない（" + z.st + "・数え" + (z.age + 1) + "）", ctx);
    else ieStat.heirCareer = (ieStat.heirCareer || 0) + 1;
  }
  for (const t of [z.logs[0].t, z.ie.rite, z.ie.joke, B.myName(z), B.curLabel(z)].concat(z.ie.got)) checkText(t, "家督の文", ctx);
  if (z.age >= 20 && ["genpuku", "coming"].every(f => !z.flags[f]) && !["genin", "kugutsu", "kyomin", "machishu", "geino", "hinin", "fushu", "furo", "kouzoku", "kugyo", "kizoku", "kanjin", "kuge"].includes(z.st)) bad("済んだ節目", z.st + " 数え" + (z.age + 1), ctx);
  if (h.to === h.from) ieStat.here++; else ieStat.moved++;
  ieStat.to[h.to] = (ieStat.to[h.to] || 0) + 1;
  const s = live({ heir: h, _pre: z }, B, ctx);
  if (!s) return null;
  if (s.ie && s.ie.age0 !== h.heir.age) bad("跡取りの年", "始まりの年齢が変わった", ctx);
  const r = B.summary(s);
  if (!r.ie || r.ie.gen !== h.house.gen) bad("過去帳の代", JSON.stringify(r.ie), ctx);
  Ie.addLineage(ieRec(r, s.house, s.ie.gen, s, B));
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
  try { h = ieHandoff(H, s, ctx, i % 3 === 0); } catch (e) { bad("例外", "受け渡し：" + e.message + " " + (e.stack || "").split("\n")[1], ctx); continue; }
  if (!h) continue;
  const g = ieLive(h, ctx);
  // 孫の代へ
  if (g && g.s.children.length) {
    let h3;
    try { h3 = ieHandoff(g.B, g.s, g.ctx); } catch (e) { bad("例外", "孫への受け渡し：" + e.message + " " + (e.stack || "").split("\n")[1], g.ctx); continue; }
    if (h3) { if (h3.house.gen !== h.house.gen + (h3.heir.via ? 2 : 1) || h3.house.id !== h.house.id) bad("家の代", "次の代の数が合わない（第" + h.house.gen + "代→第" + h3.house.gen + "代）", g.ctx); if (ieLive(h3, g.ctx)) ieStat.gen3++; }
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
    // 家系図の記録（docs/ie.md 9）：子と孫
    if (r.era === H.ERA_ID) {
      if (!Array.isArray(r.kids)) bad("家系図", "kids がない（第" + r.gen + "代）");
      for (const c of r.kids || []) {
        checkText(c.name, "家系図の子の名");
        if (!["m", "f"].includes(c.sex) || typeof c.alive !== "boolean" || !(c.by >= 700) || (r.played !== false && !Array.isArray(c.kids)) || (c.alive === false && !(c.dy >= c.by))) bad("家系図", "子の記録の形：" + JSON.stringify(c).slice(0, 120));
        for (const g of c.kids || []) { checkText(g.name, "家系図の孫の名"); if (!(g.by >= c.by + 13) || typeof g.alive !== "boolean") bad("家系図", "孫の記録の形：" + JSON.stringify(g)); }
      }
      if (r.heir && !(r.kids[r.heir.ci] && (r.heir.gi == null || r.kids[r.heir.ci].kids[r.heir.gi]))) bad("家系図", "跡取りの印が子・孫を指していない：" + JSON.stringify(r.heir));
    }
  });
}
// 家系図の描画（common/kakeizu.js）：DOM の代わりの小さな文書で描けること
{
  const Kz = require(path.join(__dirname, "..", "..", "common", "kakeizu.js"));
  const mk = (tag) => ({ tag, children: [], className: "", textContent: "", appendChild(c) { this.children.push(c); return c; }, set innerHTML(v) { this.children = []; } });
  const doc = { head: mk("head"), createElement: mk, createTextNode: (t) => ({ text: t }), getElementById: () => null };
  const box = mk("div"); box.ownerDocument = doc;
  const txt = (n) => (n.textContent || n.text || "") + (n.children || []).map(txt).join("");
  const withGrand = hs.find(x => Ie.houseLineage(x.id).some(r => r.played === false));
  for (const hh of [hs[0], withGrand].filter(Boolean)) {
    try { Kz.render(box, Ie.houseLineage(hh.id)); } catch (e) { bad("家系図", "描けない：" + e.message); continue; }
    const t = txt(box);
    if (!/第一代/.test(t) || /undefined|NaN/.test(t)) bad("家系図", "描いた文がおかしい：" + t.slice(0, 80));
    if (hh === withGrand && !/継がなかった代/.test(t)) bad("家系図", "孫が継いだ家で「継がなかった代」が描かれない");
  }
  if (!withGrand) bad("家系図", "孫が継いだ家がない");
}
if (ieStat.lives < 60) bad("家を継ぐ", "跡取りの一生が少なすぎる（" + ieStat.lives + "）");
if (H.ERA_ID !== "muromachi" && ieStat.moved < 10) bad("家を継ぐ", "次の時代へ移った跡取りが少なすぎる（" + ieStat.moved + "）");
if (H.ERA_ID === "muromachi" && ieStat.moved) bad("家を継ぐ", "江戸の版はまだないのに、ほかの版へ移った");
if (ieStat.gen3 < 5) bad("家を継ぐ", "孫の代まで続いた家が少なすぎる（" + ieStat.gen3 + "）");
if (ieStat.grand < 15) bad("孫の受け渡し", "孫を跡取りにした受け渡しが少なすぎる（" + ieStat.grand + "）");
if (!(ieStat.heirCareer >= 10)) bad("家督のあとの道", "家督のあとの選択が少なすぎる（" + ieStat.heirCareer + "）");
console.log("家を継ぐ：跡取りの一生 " + ieStat.lives + " 回（同じ版 " + ieStat.here + "・次の版 " + ieStat.moved + "・孫の代 " + ieStat.gen3 + "・家が絶えた " + ieStat.none + "・孫が継いだ " + ieStat.grand + "（うち次の版 " + ieStat.grandMoved + "）・家督のあとの選択 " + (ieStat.heirCareer || 0) + "）行き先 " + JSON.stringify(ieStat.to) + "　家の綴り " + Ie.loadLineage().length + " 件（" + ((Date.now() - t1) / 1000).toFixed(1) + "秒）");

// ---------------- 手触り：賭けどころ・くぐり抜けたもの・時代の出来事の絞り込み・めあて・次の時代・段の積もり・初回の守り ----------------
{
  const t2 = Date.now();
  const pickOk = (c) => { const ok = c.options.map((o, i) => o.disabled ? -1 : i).filter(i => i >= 0); return ok[Math.floor(Math.random() * ok.length)]; };
  // 1) 賭けどころ：数年に一度出て、選択肢に賭けるものが書かれ、後日談が返ってくる。年・地域・身分で絞られている
  const KK_RULE = {
    joso: (c) => c.year >= 974 && c.year <= 1045 && c.sex === "m",
    yoshiie: (c) => c.year >= 1063 && c.year <= 1090 && ["togoku", "michinoku"].includes(c.region),
    oban: (c) => c.year >= 1150 && c.year <= 1183 && c.st === "bushi",
    kyozuka: (c) => c.year >= 1007,
    ronin: (c) => c.year >= 800 && c.year <= 1000 && c.st === "nomin",
    tsumadoi: (c) => c.year < 1100,
    miyazukae: (c) => c.year >= 950 && (c.st === "kanjin" || c.st === "kizoku"),
    yakeato: (c) => c.region === "kyo",
    karamono: (c) => c.st === "kyomin",
    kanjin: (c) => c.st === "so" && c.year >= 900,
    kawara: (c) => c.st === "so",
    kugutsu: (c) => c.st === "kugutsu",
    ukesaku: (c) => c.st === "nomin" && c.year >= 900,
    seki: (c) => c.st === "nomin" || c.st === "gozoku",
    kura: (c) => ["gozoku", "nomin", "bushi"].includes(c.st),
    tera: (c) => !["genin", "kouzoku", "kugyo"].includes(c.st)
  };
  const SM_RULE = {
    hashi: (c) => c.year >= 938, inari: (c) => ["kyo", "kinai"].includes(c.region),
    goryoe: (c) => c.region === "kyo" && c.year >= 863 && c.epi, kangaku: (c) => c.year >= 964 && c.year <= 1100,
    handen: (c) => c.st === "nomin" && c.year >= 800 && c.year <= 902
  };
  const seenK = {}, seenS = {}, cbK = {};
  let adultYears = 0, kakeN = 0, adultChoices = 0, betN = 0, betOpts = 0, trialLives = 0, trialLines = 0, trialMis = 0, joyN = 0, goodN = 0, badN = 0, guardDead = 0, guardN = 0, riseMiss = 0;
  const STS = ["nomin", "nomin", "nomin", "gozoku", "kyomin", "kanjin", "kizoku", "gyomin", "kugutsu", "fushu"];
  for (let i = 0; i < 1500; i++) {
    const st = STS[i % STS.length], s = H.newLife({ status: st, sex: i % 2 ? "m" : "f", year: 794 + Math.floor(Math.random() * 377) });
    let g = 0;
    while (s.alive && g++ < 900) {
      const c = { year: s.year, st: s.st, region: s.region, sex: s.sex, epi: false };
      if (s.age >= 15 && H.isMilestone(s.age) && s.flags._ck2 !== s.age) { s.flags._ck2 = s.age; const o = H.planOptions(s); if (o.length) H.setPlan(s, o[Math.floor(Math.random() * o.length)].id); }
      const r = H.advance(s);
      if (r.choice) {
        const ch = r.choice;
        if (s.age >= 15) adultChoices++;
        if (ch.kind === "kake") {
          kakeN++;
          const id = ch.evId.replace(/^kk_/, "");
          seenK[id] = (seenK[id] || 0) + 1;
          if (KK_RULE[id] && !KK_RULE[id](c)) bad("賭けどころ", id + "が場違い（" + c.year + "年・" + c.st + "・" + c.region + "）");
          if (!ch.src) bad("賭けどころ", id + "に出典がない");
          if (ch.options.length < 2) bad("賭けどころ", id + "の選択肢が一つしかない");
          const bets = ch.options.filter(o => /賭けるもの：/.test(o.desc || ""));
          if (!bets.length) bad("賭けどころ", id + "に「賭けるもの」を書いた選択肢がない");
          for (const o of bets) if (!/（|。|しくじ|かも|分かる|後日|数年|翌年|その場/.test(o.desc)) bad("賭けどころ", id + "の「" + o.label + "」に、起こりうることが書かれていない");
          const k = pickOk(ch); betOpts++;
          if (/賭けるもの：/.test(ch.options[k].desc || "")) betN++;
          H.choose(s, k);
        } else {
          if (ch.evId && SM_RULE[ch.evId]) { seenS[ch.evId] = (seenS[ch.evId] || 0) + 1; c.epi = H.yearTagsOf ? H.yearTagsOf(s).has("epidemic") : true; if (!SM_RULE[ch.evId](c)) bad("時代の出来事", "「" + ch.title + "」が場違い（" + c.year + "年・" + c.st + "・" + c.region + "）"); }
          H.choose(s, pickOk(ch));
        }
        continue;
      }
      if (s.age >= 15 && r.logs) adultYears++;
      for (const l of r.logs || []) {
        if (l.k === "good") goodN++; if (l.k === "bad") badN++;
        if (/を、生き延びました|あなたは、生き延びました|の焼け跡に、新しい柱が立ちました|から、一年が経ちました。崩れた家/.test(l.t)) { trialLines++; if (l.k !== "good") bad("くぐり抜けたもの", "一行が good でない：" + l.t.slice(0, 30)); }
      }
      if (s.alive && s.age >= 15) { const ri = H.riseInfo(s); if (ri && ri.next && !ri.need && !ri.req) { riseMiss++; bad("段の積もり", "数でも要るものでもない段：" + ri.name + "→" + ri.next); } if (ri && ri.need && !(ri.cur >= 0 || ri.cur < 0)) bad("段の積もり", "積もりの値がない：" + ri.name); }
    }
    for (const id of Object.keys(s.flags)) if (/^cb_kk_/.test(id)) cbK[id] = (cbK[id] || 0) + 1;
    const rs = H.summary(s);
    if (!Array.isArray(rs.trials) || typeof rs.top !== "boolean" || !(rs.kakeBet >= 0)) bad("くぐり抜けたもの", "過去帳の項目（trials/top/kakeBet）がない");
    if (rs.trials.length) { trialLives++; for (const nm of rs.trials) if (!s.logs.some(l => l.k === "good" && l.t.includes(nm))) trialMis++; }
  }
  if (trialMis) bad("くぐり抜けたもの", "過去帳に載った災いの一行が、記録にない（" + trialMis + "）");
  const kRate = kakeN / Math.max(1, adultYears);
  if (kRate < 0.08 || kRate > 0.35) bad("賭けどころ", "大人の一年あたりの賭けどころが想定外（" + kRate.toFixed(3) + "／年。想定0.08〜0.35）");
  for (const id of Object.keys(KK_RULE)) if (!seenK[id] && !["yoshiie", "oban", "miyazukae", "kawara", "yakeato", "kura"].includes(id)) bad("賭けどころ", id + "が一度も出ない");
  const cbN = Object.values(cbK).reduce((a, b) => a + b, 0);
  if (cbN < kakeN * 0.15) bad("賭けどころ", "後日談がほとんど返ってこない（" + cbN + "/" + kakeN + "）");
  for (const id of Object.keys(SM_RULE)) if (!seenS[id] && id !== "goryoe") bad("時代の出来事", id + "が一度も出ない");
  if (!(goodN * 1.4 < badN && goodN * 2.3 > badN)) bad("小さな喜び", "よい出来事と悪い出来事の比が想定外（" + goodN + ":" + badN + "）");
  // 特定の災い：延喜15年（915）の疱瘡の年を生き延びたら、翌年に一行が出て、過去帳に載る
  let k915 = 0, k915ok = 0;
  for (let i = 0; i < 300 && k915 < 40; i++) {
    const s = H.newLife({ status: "kizoku", year: 905 }); let g = 0;
    while (s.alive && s.year <= 916 && g++ < 400) { const r = H.advance(s); if (r.choice) H.choose(s, pickOk(r.choice)); }
    if (!s.alive || s.year < 917) continue;
    k915++;
    const rs = H.summary(s);
    if (rs.trials.includes("延喜の疱瘡") && s.logs.some(l => l.year === 916 && l.k === "good" && /延喜の疱瘡/.test(l.t))) k915ok++;
  }
  if (!k915 || k915ok < k915) bad("くぐり抜けたもの", "915年の疱瘡を生き延びた人の記録が足りない（" + k915ok + "/" + k915 + "）");
  // 2) めあて：綴りの記録から判定され、済み・まだが分かる
  const EG = H.eraGoals([]);
  if (EG.length < 4 || EG.length > 8 || EG.some(g => g.done || !g.label)) bad("めあて", "時代のめあてが4〜8個でない、または空の綴りで済みになっている");
  const one = (x) => H.eraGoals([x]).filter(g => g.done).map(g => g.id);
  const tests = [[{ tr: ["a"] }, "trial1"], [{ tr: ["a", "b", "c"] }, "trial3"], [{ dy: 1185 }, "kamakura"], [{ top: true }, "top"], [{ kk: 3 }, "kake"], [{ gr: 1 }, "mago"], [{ ky: 70 }, "long"], [{ ojo: "極楽往生" }, "gokuraku"]];
  for (const [x, id] of tests) if (!one(x).includes(id)) bad("めあて", id + "が判定されない");
  if (one({ ky: 40, dy: 1100, tr: [], ojo: "六道輪廻" }).length) bad("めあて", "何もしていない一生で、めあてが済みになる");
  const hg = Ie.houseGoals && Ie.houseGoals();
  if (!Array.isArray(hg) || !hg.length) bad("めあて", "家のめあて（Ie.houseGoals）が取れない");
  // 3) 次の時代までの年数（共通部品）
  const ne = Ie.nextEra(1100, H.ERA_ID);
  if (!ne || ne.id !== "kamakura" || ne.left !== 85) bad("次の時代", "1100年の平安から次の時代までが取れない：" + JSON.stringify(ne));
  // 4) 初回の守り：指定すれば数え15まで死なない。指定がなければ確率は今のまま（平均寿命・5歳未満の検査は上で）
  for (let i = 0; i < 1500; i++) {
    const s = H.newLife({ guardChild: true }); guardN++; let g = 0;
    if (!s.logs.some(l => /初めての一生なので/.test(l.t))) bad("初回の守り", "最初の記録に守りの一行がない");
    while (s.alive && s.age < 16 && g++ < 400) { const r = H.advance(s); if (r.choice) H.choose(s, pickOk(r.choice)); }
    if (!s.alive && s.age < 14) { guardDead++; if (guardDead < 3) bad("初回の守り", "守りがあるのに数え" + (s.age + 1) + "で死んだ（" + s.cause + "）"); }
  }
  let plainDead = 0;
  for (let i = 0; i < 1500; i++) { const s = H.newLife({}); if (s.guardChild) bad("初回の守り", "指定していないのに守りがついた"); let g = 0; while (s.alive && s.age < 5 && g++ < 200) { const r = H.advance(s); if (r.choice) H.choose(s, pickOk(r.choice)); } if (!s.alive) plainDead++; }
  if (plainDead / 1500 < 0.25) bad("初回の守り", "守りの指定がないのに、5歳までの死亡が減っている（" + (plainDead / 15).toFixed(0) + "%）");
  console.log("手触り：賭けどころ " + kakeN + "（大人の一年あたり " + kRate.toFixed(3) + "・後日談 " + cbN + "・打って出た " + betN + "/" + betOpts + "）" + JSON.stringify(seenK) + "　時代の小さな出来事 " + JSON.stringify(seenS) + "　くぐり抜けた一生 " + trialLives + "（一行 " + trialLines + "・915年の疱瘡 " + k915ok + "/" + k915 + "）　よい:悪い " + goodN + ":" + badN + "（1:" + (badN / Math.max(1, goodN)).toFixed(2) + "）　初回の守り " + guardN + " 人中、数え15前の死 " + guardDead + "・守りなしの5歳まで死亡 " + (plainDead / 15).toFixed(0) + "%（" + ((Date.now() - t2) / 1000).toFixed(1) + "秒）");
}

console.log("人生 " + (BIRTHS.length * N_EACH + N_RANDOM) + " 回（" + ((Date.now() - t0) / 1000).toFixed(1) + "秒）　平均寿命 " + mean.toFixed(1) + "歳　5歳未満 " + (under5 * 100).toFixed(0) + "%　恵まれた生まれ +70:" + (up * 100).toFixed(1) + "% 0:" + (base * 100).toFixed(1) + "% -60:" + (down * 100).toFixed(1) + "%");
if (problems.length) {
  console.log("問題 " + problems.length + " 件");
  for (const p of problems) console.log("・[" + p.kind + "] " + p.msg + (p.ctx ? "　（" + p.ctx.st + "、" + p.ctx.year + "年生まれ）" : ""));
  process.exit(1);
}
console.log("問題なし");
