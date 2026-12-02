/* =========================================================
   570万分の1 ― ブラウザでの通し点検（node kamakura/tests/browser.js）
   Playwright が必要。画面を一通り操作して、エラーと表示崩れを確かめる。
   - 表紙 → 生まれ → 一生（早送り）→ 振り返り → 過去帳 → 次の生まれ
   - 前の世（輪廻・地獄・極楽）の表示と、功徳による生まれ直し
   - 過去帳の綴り・図鑑、出典の画面
   - 幅320pxで横にはみ出さないこと
   - 家を継ぐ：過去帳の「家を継ぐ」→家督の画面→跡取りの一生、家の綴り、表紙の案内、次の時代のページへの受け渡し
   - 孫を跡取りにする（過去帳の「孫を跡取りにする」→家督の画面に祖父母と間の子）、家系図（common/kakeizu.js）の表示と幅320px
   - 一人前を過ぎた跡取りの「家業を続ける／家は守りつつ、別の道に進む」
   - 手触り：初めての一生の守り（最初の一生だけ）、次の時代までの年数、立場の行の積もり、賭けどころの画面、
     過去帳の「くぐり抜けたもの」と綴りの記録、図鑑の「めあて」
========================================================= */
"use strict";
const path = require("path");
const { chromium } = require("playwright");
const URL = "file://" + path.resolve(__dirname, "..", "index.html");
const problems = [];
const ok = (cond, msg) => { if (!cond) problems.push(msg); };

// cont: すでに一生の途中なら、「生きる」を押し直さない
async function liveToDeath(p, cont) {
  if (!cont) {
    await p.evaluate(() => document.getElementById("btnLive").click());
    await p.click('.speed [data-sp="fast"]');
  }
  await p.evaluate(() => { SPEED.fast = 5; QUIET.fast = 5; speed = "fast"; });
  for (let i = 0; i < 4000; i++) {
    if (await p.isVisible("#endAsk.show") || await p.isVisible("#screen-death.active")) return true;
    if (await p.isVisible("#choiceBg.show")) {
      const o = await p.$$("#cOpts .opt:not([disabled])");
      if (o.length) await o[Math.floor(Math.random() * o.length)].click();
    }
    await p.waitForTimeout(25);
  }
  return false;
}
const wide = (p) => p.evaluate(() => document.documentElement.scrollWidth);

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 320, height: 640 } });
  const errs = [];
  p.on("pageerror", (e) => errs.push(e.message));
  p.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
  await p.goto(URL);
  await p.evaluate(() => { try { localStorage.clear(); } catch (e) {} });
  await p.reload();
  await p.waitForTimeout(400);
  ok(await wide(p) <= 320, "表紙が横にはみ出す");

  // 長生きしやすい生まれで一生を通す
  let nLife = 0;
  for (const [st, ans] of [["kizoku", "#eaYes"], ["nomin", "#eaNo"], ["genin", "#eaYes"], ["gokenin", "#eaYes"], ["hinin", "#eaYes"], ["kugutsu", "#eaNo"]]) {
    await p.evaluate((x) => { if (!window._origNew) window._origNew = Kamakura.newLife; Kamakura.newLife = (o) => window._origNew(Object.assign({}, o, { status: x })); }, st);
    if (await p.isVisible("#btnAgain")) await p.click("#btnAgain"); else await p.click("#btnBorn");
    await p.waitForTimeout(6500);
    // 初めての一生の守り：綴りが空の最初の一生だけ。正直な一行が最初の記録に出る
    const gd = await p.evaluate(() => ({ g: S.guard || 0, line: S.logs.some(l => /初めての一生なので/.test(l.t)) }));
    if (nLife === 0) ok(gd.g === 1 && gd.line, "初めての一生なのに守りの指定か一行がない");
    else ok(!gd.g && !gd.line, st + "：二度目の一生なのに守りがついている");
    nLife++;
    ok(await wide(p) <= 320, st + "：生まれの画面が横にはみ出す");
    ok(await liveToDeath(p), st + "：一生が終わらない");
    ok(await wide(p) <= 320, st + "：一生の画面が横にはみ出す");
    if (await p.isVisible("#endAsk.show")) {
      await p.click(ans);
      for (let k = 0; k < 14 && await p.isVisible("#screen-ending.active"); k++) {
        ok(((await p.textContent("#endTitle")) || "").trim().length > 0, st + "：振り返りの題が空");
        await p.waitForTimeout(350);
        await p.click("#btnEndNext");
      }
    }
    await p.waitForTimeout(800);
    ok(await p.isVisible("#screen-death.active"), st + "：過去帳が出ない");
    ok(((await p.textContent("#kOjoBox")) || "").includes("次の生へ"), st + "：持ち越しの表示がない");
    ok(await wide(p) <= 320, st + "：過去帳が横にはみ出す");
    ok(((await p.textContent("#kKuguri")) || "").trim().length > 0, st + "：過去帳の「くぐり抜けたもの」が空");
    const rec = await p.evaluate(() => { const b = loadBook(); return b[b.length - 1]; });
    ok(rec && Array.isArray(rec.kg) && "top" in rec && "mago" in rec && "kw" in rec, st + "：綴りの記録に、めあての項目がない");
  }
  await p.evaluate(() => { Kamakura.newLife = window._origNew; });

  // 前の世の表示（輪廻・地獄・極楽）と生まれ直し
  for (const from of ["rinne", "jigoku", "gokuraku"]) {
    await p.evaluate((f) => { localStorage.setItem("heian550_karma", JSON.stringify({ shuku: f === "jigoku" ? -60 : f === "rinne" ? 40 : 0, kudoku: 90, from: f })); KARMA = loadKarma(); }, from);
    await p.click("#btnAgain").catch(async () => { await p.click("#btnBorn"); });
    await p.waitForTimeout(6500);
    ok(await p.isVisible("#bl0"), from + "：前の世の欄が出ない");
    ok(((await p.textContent("#bPrevD")) || "").length > 10, from + "：前の世の説明が空");
    ok(await p.isVisible("#btnRebirth"), from + "：生まれ直しのボタンが出ない");
    await p.click("#btnRebirth");
    await p.waitForTimeout(6500);
    const k = await p.evaluate(() => KARMA.kudoku);
    ok(k === 50, from + "：生まれ直しで功徳が減らない（" + k + "）");
    // 過去帳の画面へ戻るため一生を通す
    ok(await liveToDeath(p), from + "：一生が終わらない");
    if (await p.isVisible("#endAsk.show")) await p.click("#eaNo");
    await p.waitForTimeout(800);
  }

  // 財を使う（いつでも）
  await p.evaluate(() => { const o = window._origNew || Kamakura.newLife; Kamakura.newLife = (x) => o(Object.assign({}, x, { status: "gozoku" })); });
  await p.click("#btnAgain"); await p.waitForTimeout(6500);
  await p.evaluate(() => document.getElementById("btnLive").click());
  await p.click('.speed [data-sp="fast"]');
  await p.evaluate(() => { SPEED.fast = 5; QUIET.fast = 5; });
  for (let i = 0; i < 2000; i++) {
    if (await p.evaluate(() => S.age >= 16 || !S.alive)) break;
    if (await p.isVisible("#choiceBg.show")) { const o = await p.$$("#cOpts .opt:not([disabled])"); if (o.length) await o[0].click(); }
    await p.waitForTimeout(25);
  }
  // 次の時代までの年数（年の表示の近く）と、立場の行の積もり
  if (await p.evaluate(() => S.alive && !document.getElementById("choiceBg").classList.contains("show"))) {
    const hd = await p.evaluate(() => { hud(); const n = document.getElementById("hNext"); const ri = Kamakura.riseInfo(S); return { year: S.year, hidden: n.hidden, t: n.textContent, num: document.getElementById("hRiseNum").textContent, next: ri && ri.next, short: ri ? Kamakura.riseShort(ri) : "" }; });
    if (hd.year < 1336) ok(!hd.hidden && hd.t === "室町の世まで あと" + (1336 - hd.year) + "年", "次の時代までの表示：" + hd.year + "年「" + hd.t + "」");
    else ok(hd.hidden, "室町の世になったのに、次の時代までの表示が残る");
    if (hd.next) ok(hd.num && hd.num === hd.short, "立場の行に次の段までの積もりが出ない（" + hd.num + "）");
    ok(await wide(p) <= 320, "次の時代までの表示で、一生の画面が横にはみ出す");
    await p.evaluate(() => { window._yy = S.year; S.year = 1340; hud(); });
    ok(await p.evaluate(() => document.getElementById("hNext").hidden), "1340年なのに、次の時代までの表示が出る");
    await p.evaluate(() => { S.year = window._yy; hud(); });
    // 賭けどころの画面：選択肢に賭けるものが書かれ、選ぶと後日談の種が積まれる
    await p.evaluate(() => { paused = true; clearTimeout(timer); setPauseIcon(); const k = Kamakura._feel.KAKE.find(x => x.id === "tanomoshi"); const c = Object.assign({ kind: "kake", kakeId: k.id }, k.build(S)); S.queue.unshift(c); openChoice(c); });
    await p.waitForTimeout(300);
    ok(((await p.textContent("#cKind")) || "") === "賭けどころ", "賭けどころの見出しが出ない");
    ok(((await p.textContent("#cOpts")) || "").includes("財"), "賭けの選択肢に賭けるものが書かれていない");
    ok(await wide(p) <= 320, "賭けの選択が横にはみ出す");
    await p.click("#cOpts .opt");
    ok(await p.evaluate(() => (S.flags.kkL || []).some(x => x.id === "tanomoshi")), "賭けを選んでも、後日談の種が積まれない");
    await p.evaluate(() => { if (paused) togglePause(); });
  }
  if (await p.evaluate(() => S.alive)) {
    // 一時停止して、開いている選択を片づけてから試す
    await p.evaluate(() => { paused = true; clearTimeout(timer); setPauseIcon(); });
    for (let k = 0; k < 5 && await p.isVisible("#choiceBg.show"); k++) { const o = await p.$$("#cOpts .opt:not([disabled])"); if (o.length) await o[0].click(); await p.waitForTimeout(200); }
    await p.evaluate(() => { S.wealth = 500; hud(); });
    ok(await p.isVisible("#btnSpend"), "財を使うボタンが出ない");
    await p.click("#btnSpend"); await p.waitForTimeout(300);
    ok(await p.isVisible("#spendBg.show"), "財の使い道の画面が出ない");
    const before = await p.evaluate(() => S.wealth);
    const b1 = await p.$("#spOpts .opt:not([disabled])");
    if (b1) await b1.click();
    await p.waitForTimeout(200);
    ok(await p.evaluate(() => S.wealth) < before, "財を使っても財が減らない");
    ok(await wide(p) <= 320, "財の使い道の画面が横にはみ出す");
    await p.click("#btnSpendClose"); await p.waitForTimeout(300);
    ok(!(await p.isVisible("#spendBg.show")), "財の使い道の画面が閉じない");
    await p.evaluate(() => { if (paused) togglePause(); });
    // 選択が出たら答えながら、時間が進むのを待つ
    const a0 = await p.evaluate(() => S.age);
    let moved = false;
    for (let k = 0; k < 80 && !moved; k++) {
      if (await p.isVisible("#choiceBg.show")) { const o = await p.$$("#cOpts .opt:not([disabled])"); if (o.length) await o[0].click(); }
      moved = await p.evaluate((x) => S.age > x || !S.alive, a0);
      if (!moved) await p.waitForTimeout(100);
    }
    ok(moved, "財を使ったあと、時間が進まない");
    ok(await liveToDeath(p, true), "財を使ったあとの一生が終わらない");
    if (await p.isVisible("#endAsk.show")) await p.click("#eaNo");
    await p.waitForTimeout(800);
  }

  // 途中で亡くなっていても、過去帳まで進める
  if (await p.isVisible("#endAsk.show")) await p.click("#eaNo");
  for (let k = 0; k < 40 && !(await p.isVisible("#screen-death.active")); k++) {
    if (await p.isVisible("#endAsk.show")) await p.click("#eaNo");
    await p.waitForTimeout(250);
  }

  // 寄進の画面と、結縁（合言葉のハッシュが node 側と一致するか、金泥の過去帳になるか）
  ok(await p.evaluate(() => passHash("テスト")) === "82a38dd8", "合言葉のハッシュが tools/passhash.js と一致しない");
  await p.click("#btnKishin2"); await p.waitForTimeout(300);
  ok(await p.isVisible("#screen-kishin.active"), "寄進の画面が出ない");
  ok(await wide(p) <= 320, "寄進の画面が横にはみ出す");
  await p.click("#btnKishinBack"); await p.waitForTimeout(300);
  await p.evaluate(() => localStorage.setItem("heian550_kechien", "1"));
  await p.evaluate(() => { const o = window._origNew || Kamakura.newLife; Kamakura.newLife = (x) => o(Object.assign({}, x, { status: "kizoku" })); });
  await p.click("#btnAgain"); await p.waitForTimeout(6500);
  ok(await liveToDeath(p), "結縁後の一生が終わらない");
  if (await p.isVisible("#endAsk.show")) await p.click("#eaNo");
  await p.waitForTimeout(800);
  ok(await p.evaluate(() => document.querySelector("#screen-death .sheet").classList.contains("gold")), "結縁しても金泥の過去帳にならない");
  await p.evaluate(() => { drawCard(RES); });

  // 綴り・図鑑・出典
  await p.click("#btnBook2"); await p.waitForTimeout(300);
  ok(await p.isVisible("#screen-book.active"), "綴りの画面が出ない");
  await p.click("#tabDex"); await p.waitForTimeout(200);
  ok(await wide(p) <= 320, "図鑑が横にはみ出す");
  // 図鑑の「めあて」：家のめあてと、この時代のめあて。済んだものと、まだのもの
  const goal = await p.evaluate(() => ({ t: document.getElementById("paneDex").textContent, done: document.querySelectorAll("#paneDex ul.goals li.done").length, all: document.querySelectorAll("#paneDex ul.goals li").length }));
  ok(goal.t.includes("めあて") && goal.t.includes("家のめあて") && goal.t.includes("鎌倉の世のめあて"), "図鑑に「めあて」の節がない");
  ok(goal.all >= 9 && goal.all <= 13, "めあての数がおかしい（" + goal.all + "）");
  ok(goal.done >= 1, "一生を何度も終えたのに、済んだめあてが一つもない");
  await p.click("#btnBookBack"); await p.waitForTimeout(300);
  await p.click("#btnSrc2"); await p.waitForTimeout(300);
  ok(await p.isVisible("#screen-src.active"), "出典の画面が出ない");
  ok(!((await p.textContent("#screen-src")) || "").includes("\\1"), "出典に置換ミスが残っている");
  ok(await wide(p) <= 320, "出典の画面が横にはみ出す");

  // 過去帳から表紙に戻り、そこからまた生まれられる
  await p.click("#btnSrcBack"); await p.waitForTimeout(300);
  ok(await p.isVisible("#screen-death.active"), "出典から過去帳に戻れない");
  await p.click("#btnTitle2"); await p.waitForTimeout(300);
  ok(await p.isVisible("#screen-title.active"), "過去帳から表紙に戻れない");
  await p.click("#btnBorn"); await p.waitForTimeout(800);
  ok(await p.isVisible("#screen-birth.active"), "表紙に戻ったあと生まれられない");

  // 家を継ぐ（docs/ie.md）：過去帳の「家を継ぐ」→ 家督の画面 → 跡取りの一生 → 過去帳。家の綴り・表紙の案内・試しモード・家が絶えたとき・次の時代へ
  const G = "Kamakura", NEXT = "muromachi";
  // 条件に合う一生を作って、過去帳を出す（want: 跡取りの行き先。"none" は生きている子がいない一生）
  const deathWith = (want, year, test) => p.evaluate(([G, want, year, test]) => {
    const E = window[G];
    for (let i = 0; i < 4000; i++) {
      const o = { status: E.BIRTH_KEYS[i % (E.BIRTH_KEYS.length - 1)] };
      if (year) o.year = year + (i % 15);
      const s = E.autoLife(o), c = E.heirCandidates(s, Ie);
      if (want === "none" ? c.length : !(c.length && c[0].to === want && !(c[0].grand || c[0].mago || c[0].gi != null))) continue; // 先頭が孫だと代が二つ進むので、子が先頭の一生を使う
      S = s; if (test) S.test = true; RES = null; finish(); return true;
    }
    return false;
  }, [G, want, year, test]);
  await p.evaluate(() => { Ie.clearLineage(); Ie.clearHandoff(); });
  ok(await deathWith(await p.evaluate(() => ERA), 0, false), "家を継ぐ：子のいる一生が作れない");
  await p.waitForTimeout(500);
  ok(await p.isVisible("#kIe"), "家を継ぐ：過去帳に「家を継ぐ」の欄が出ない");
  ok(((await p.textContent("#kIeList")) || "").includes("として生きる"), "家を継ぐ：跡取りのボタンが出ない");
  ok(await wide(p) <= 320, "家を継ぐ：過去帳の「家を継ぐ」の欄が横にはみ出す");
  await p.click("#kIeList .btn");
  await p.waitForTimeout(3600);
  ok(await p.isVisible("#screen-heir.active"), "家を継ぐ：家督の画面が出ない");
  ok(((await p.textContent("#ihHouse")) || "").includes("第二代"), "家を継ぐ：家督の画面に代が出ない");
  for (const id of ["#ihPrev", "#ihRite", "#ihGot", "#ihWho", "#ihJoke"]) ok(((await p.textContent(id)) || "").trim().length > 1, "家を継ぐ：家督の画面の " + id + " が空");
  ok(!/undefined|NaN/.test((await p.textContent("#screen-heir")) || ""), "家を継ぐ：家督の画面に undefined が混ざる");
  ok(await wide(p) <= 320, "家を継ぐ：家督の画面が横にはみ出す");
  ok(await p.evaluate(() => !Ie.loadHandoff()), "家を継ぐ：受け渡しデータが消えない");
  await p.click("#btnHeirLive");
  ok(await liveToDeath(p, true), "家を継ぐ：跡取りの一生が終わらない");
  for (let k = 0; k < 20 && await p.isVisible("#endAsk.show"); k++) { await p.click("#eaNo"); await p.waitForTimeout(300); }
  for (let k = 0; k < 40 && !(await p.isVisible("#screen-death.active")); k++) { if (await p.isVisible("#endAsk.show")) await p.click("#eaNo"); await p.waitForTimeout(250); }
  ok(await p.isVisible("#screen-death.active"), "家を継ぐ：跡取りの過去帳が出ない");
  ok(((await p.textContent("#kBirth")) || "").includes("家を継ぐ"), "家を継ぐ：過去帳に家を継いだことが出ない");
  const lin = await p.evaluate(() => Ie.loadLineage().map(r => r.gen + ":" + r.house));
  ok(lin.length === 2 && lin[0].startsWith("1:") && lin[1].startsWith("2:") && lin[0].slice(2) === lin[1].slice(2), "家を継ぐ：家の綴りに代々が残らない（" + lin.join(",") + "）");
  // 綴りの「家」の欄
  await p.click("#btnBook2"); await p.waitForTimeout(300);
  await p.click("#tabIe"); await p.waitForTimeout(200);
  ok(await p.isVisible("#paneIe .ie-tree"), "家を継ぐ：綴りの「家」の欄が出ない");
  ok(((await p.textContent("#paneIe")) || "").includes("第二代"), "家を継ぐ：家の綴りに第二代が出ない");
  ok(await p.isVisible("#paneIe .kz .kz-gen"), "家系図：代の枠が描かれない");
  ok(((await p.textContent("#paneIe")) || "").includes("跡取り"), "家系図：誰が継いだかの印がない");
  ok(await wide(p) <= 320, "家を継ぐ：家の綴りが横にはみ出す");
  await p.click("#tabLives"); await p.click("#btnBookBack"); await p.waitForTimeout(300);
  // 孫を跡取りにする：子と孫のいる一生 → 過去帳の「孫を跡取りにする」→ 家督の画面 → 家系図に「継がなかった代」
  await p.evaluate(() => { Ie.clearLineage(); Ie.clearHandoff(); });
  const magoOk = await p.evaluate(() => {
    for (let i = 0; i < 6000; i++) {
      const s = Kamakura.autoLife({ status: ["gokenin", "kizoku", "nomin", "gozoku", "kyomin"][i % 5], year: 1185 + (i % 40) });
      const c = Kamakura.heirCandidates(s, Ie);
      const g = c.filter(x => x.gi != null && x.to === ERA && x.age >= 15);
      if (!g.length || !c.some(x => x.gi == null)) continue;
      S = s; RES = null; finish(); return true;
    }
    return false;
  });
  ok(magoOk, "孫を跡取りに：孫のいる一生が作れない");
  if (magoOk) {
    await p.waitForTimeout(500);
    ok(await p.isVisible("#kIeList details"), "孫を跡取りに：過去帳に孫の欄が出ない");
    await p.click("#kIeList details summary"); await p.waitForTimeout(200);
    ok(await wide(p) <= 320, "孫を跡取りに：過去帳の孫の欄が横にはみ出す");
    const mb = await p.$$("#kIeList details .btn");
    // 一人前を過ぎた孫を選ぶ（数え16以上）
    let pickB = null;
    for (const b of mb) { const t = (await b.textContent()) || ""; const m = t.match(/数え(\d+)の孫/); if (m && +m[1] >= 16) { pickB = b; break; } }
    ok(!!pickB, "孫を跡取りに：数え16以上の孫のボタンがない");
    if (pickB) {
      await pickB.click(); await p.waitForTimeout(3600);
      ok(await p.isVisible("#screen-heir.active"), "孫を跡取りに：家督の画面が出ない");
      ok(/祖父|祖母/.test((await p.textContent("#ihPrev")) || ""), "孫を跡取りに：家督の画面に祖父母が出ない");
      ok(/父|母/.test((await p.textContent("#ihPrevD")) || ""), "孫を跡取りに：家督の画面に間の子が出ない");
      ok(!/undefined|NaN/.test((await p.textContent("#screen-heir")) || ""), "孫を跡取りに：家督の画面に undefined が混ざる");
      ok(await wide(p) <= 320, "孫を跡取りに：家督の画面が横にはみ出す");
      const lin = await p.evaluate(() => Ie.loadLineage().map(r => ({ gen: r.gen, played: r.played, heir: r.heir, kids: (r.kids || []).length })));
      ok(lin.length === 2 && lin[1].played === false && lin[0].heir && lin[0].heir.gi != null && lin[1].heir && lin[1].gen === lin[0].gen + 1, "孫を跡取りに：家の綴りに継がなかった代と継いだ孫が残らない（" + JSON.stringify(lin) + "）");
      // 家督のあと：家業を続ける／家は守りつつ、別の道に進む
      await p.click("#btnHeirLive");
      let seenCar = false;
      for (let k = 0; k < 60 && !seenCar; k++) { if (await p.isVisible("#choiceBg.show")) { seenCar = /家督のあと/.test((await p.textContent("#cTitle")) || ""); break; } await p.waitForTimeout(100); }
      ok(seenCar, "家督のあと：「家業を続ける／家は守りつつ、別の道に進む」が出ない");
      if (seenCar) {
        const opts = await p.$$eval("#cOpts .opt", (a) => a.map(x => x.textContent));
        ok(opts.some(t => /家業を続ける/.test(t)) && opts.some(t => /家は守りつつ/.test(t)), "家督のあと：選択肢がそろわない（" + opts.join("／") + "）");
        ok(await wide(p) <= 320, "家督のあと：選択の画面が横にはみ出す");
        const ob = await p.$$("#cOpts .opt:not([disabled])"); await ob[ob.length - 1].click();
      }
      ok(await liveToDeath(p, true), "孫を跡取りに：孫の一生が終わらない");
      for (let k = 0; k < 20 && await p.isVisible("#endAsk.show"); k++) { await p.click("#eaNo"); await p.waitForTimeout(300); }
      for (let k = 0; k < 40 && !(await p.isVisible("#screen-death.active")); k++) { if (await p.isVisible("#endAsk.show")) await p.click("#eaNo"); await p.waitForTimeout(250); }
      await p.click("#btnBook2"); await p.waitForTimeout(300);
      await p.click("#tabIe"); await p.waitForTimeout(300);
      ok(await p.isVisible("#paneIe .kz-gen.unplayed"), "家系図：継がなかった代が描かれない");
      ok(((await p.textContent("#paneIe")) || "").includes("＝跡取り"), "家系図：継いだ孫の印がない");
      ok(await wide(p) <= 320, "家系図：孫の代のある家系図が横にはみ出す");
      if (process.env.KZ_SHOT) await p.screenshot({ path: process.env.KZ_SHOT, fullPage: true });
      await p.click("#tabLives"); await p.click("#btnBookBack"); await p.waitForTimeout(300);
    }
  }
  // 家が絶えたとき・試しモード
  ok(await deathWith("none", 0, false), "家を継ぐ：子のいない一生が作れない");
  await p.waitForTimeout(300);
  ok(((await p.textContent("#kIe")) || "").includes("家は、ここで絶えました"), "家を継ぐ：「家は、ここで絶えました」が出ない");
  ok(await deathWith(await p.evaluate(() => ERA), 0, true), "家を継ぐ：試しモードの一生が作れない");
  await p.waitForTimeout(300);
  ok(((await p.textContent("#kIe")) || "").includes("試しモード") && !(await p.$("#kIeList .btn")), "家を継ぐ：試しモードでも家を継げてしまう");
  // 表紙の案内：受け渡し中の跡取りがいれば「家を継いで、◯◯として生きる」
  await p.evaluate((G) => { const E = window[G]; for (let i = 0; i < 4000; i++) { const s = E.autoLife({ status: E.BIRTH_KEYS[i % 3] }); const c = E.heirCandidates(s, Ie); if (c.length && c[0].to === ERA) { E.summary(s); Ie.saveHandoff(E.makeHandoff(s, c[0].i, Ie)); break; } } renderIeWait(); show("title"); }, G);
  await p.waitForTimeout(300);
  ok(await p.isVisible("#ieWait"), "家を継ぐ：表紙に跡取りの案内が出ない");
  ok(((await p.textContent("#btnIeGo")) || "").includes("家を継いで、"), "家を継ぐ：表紙のボタンの文が違う");
  ok(await wide(p) <= 320, "家を継ぐ：表紙の案内が横にはみ出す");
  await p.click("#btnIeGo"); await p.waitForTimeout(3600);
  ok(await p.isVisible("#screen-heir.active"), "家を継ぐ：表紙から家督の画面に進めない");
  // 次の時代へ（その版のページへ移り、そこで家督の画面が出る）
  if (NEXT) {
    ok(await deathWith(NEXT, NEXT === "kamakura" ? 1150 : 1290, false), "家を継ぐ：次の時代へ移る跡取りが作れない");
    await p.waitForTimeout(300);
    ok(((await p.textContent("#kIeList")) || "").includes("の世へ）"), "家を継ぐ：次の時代へ移ることがボタンに出ない");
    await Promise.all([p.waitForNavigation({ timeout: 10000 }).catch(() => null), p.click("#kIeList .btn")]);
    await p.waitForTimeout(3800);
    ok(p.url().includes("/" + NEXT + "/"), "家を継ぐ：次の時代のページへ移らない（" + p.url() + "）");
    ok(await p.isVisible("#screen-heir.active"), "家を継ぐ：次の時代のページで家督の画面が出ない");
    ok(((await p.textContent("#ihMove")) || "").includes("移りました"), "家を継ぐ：時代が移ったことが出ない");
    ok(!/undefined|NaN/.test((await p.textContent("#screen-heir")) || ""), "家を継ぐ：次の時代の家督の画面に undefined が混ざる");
    ok(await wide(p) <= 320, "家を継ぐ：次の時代の家督の画面が横にはみ出す");
    ok(await p.evaluate(() => !Ie.loadHandoff()), "家を継ぐ：次の時代で受け渡しデータが消えない");
  }

  for (const e of errs) problems.push("ページのエラー：" + e);
  await b.close();
  if (problems.length) { console.log("問題 " + problems.length + " 件"); problems.forEach((x) => console.log("・" + x)); process.exit(1); }
  console.log("問題なし");
})();
